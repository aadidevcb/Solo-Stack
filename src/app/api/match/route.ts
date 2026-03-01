import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { callLLM } from "@/lib/ai/llm";
import type {
  JobListing,
  WeakSignal,
  IndividualIssue,
  Match,
  MatchCapabilityVerdict,
} from "@/lib/supabase/types";

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number
): Promise<T[]> {
  const results: T[] = [];
  const executing = new Set<Promise<void>>();

  for (const task of tasks) {
    const p: Promise<void> = task().then((r) => {
      results.push(r);
      executing.delete(p);
    });
    executing.add(p);
    if (executing.size >= limit) {
      await Promise.race(executing);
    }
  }
  await Promise.all(executing);
  return results;
}

type AIScoreResult = {
  match_score: number;
  capability_verdict: MatchCapabilityVerdict;
  reasoning: string;
  gaps: string[];
  pitch_angle: string;
};

type MatchInsert = Omit<Match, "id" | "created_at">;

type MatchWithOpportunity = Match & {
  opportunity: JobListing | WeakSignal | IndividualIssue;
};

const SYSTEM_PROMPT = `You are a senior technical recruiter and capability assessor.
Determine if a candidate can genuinely solve a specific problem based on their actual project history — not just their job title.
Be critical. A weak match wastes everyone's time.
Return only valid JSON, no other text, no markdown, no backticks.`;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const { customer_id } = body as { customer_id: unknown };

  if (!customer_id || typeof customer_id !== "string") {
    return NextResponse.json(
      { error: "customer_id is required" },
      { status: 400 }
    );
  }

  const supabase = createClient();

  // Step 1 — Fetch customer data in parallel
  const [customerResult, projectsResult, skillsResult] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customer_id).single(),
    supabase
      .from("customer_projects")
      .select("*")
      .eq("customer_id", customer_id),
    supabase
      .from("customer_skills")
      .select("*")
      .eq("customer_id", customer_id),
  ]);

  if (customerResult.error || !customerResult.data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const customer = customerResult.data;
  const projects = projectsResult.data ?? [];
  const skills = skillsResult.data ?? [];

  // Step 2 — Get unique categories
  const categories = [...new Set(skills.map((s) => s.category))];

  if (categories.length === 0) {
    return NextResponse.json({ matches: [] });
  }

  // Step 3 — Fetch all opportunities in parallel
  const [jobsResult, signalsResult, issuesResult] = await Promise.all([
    supabase
      .from("job_listings")
      .select("*")
      .in("trigger_category", categories)
      .limit(20),
    supabase
      .from("weak_signals")
      .select("*")
      .in("trigger_category", categories)
      .limit(15),
    supabase
      .from("individual_issues")
      .select("*")
      .in("trigger_category", categories)
      .limit(15),
  ]);

  const jobs: JobListing[] = jobsResult.data ?? [];
  const signals: WeakSignal[] = signalsResult.data ?? [];
  const issues: IndividualIssue[] = issuesResult.data ?? [];

  // Step 4 — Score each opportunity with AI
  const candidateEvidence = `CANDIDATE EVIDENCE:
Name: ${customer.name}
Bio: ${customer.bio ?? ""}
Projects: ${JSON.stringify(projects)}
Classified Skills: ${skills.map((s) => s.skill).join(", ")}`;

  const returnSchema = `Return this exact JSON:
{
  "match_score": number between 0 and 100,
  "capability_verdict": "strong" | "partial" | "weak" | "no_match",
  "reasoning": string (1-2 sentences referencing their actual work),
  "gaps": string[] (empty array if strong match),
  "pitch_angle": string (1 sentence: strongest honest framing)
}`;

  type ScoredJob = { type: "job"; item: JobListing; score: AIScoreResult };
  type ScoredSignal = {
    type: "weak_signal";
    item: WeakSignal;
    score: AIScoreResult;
  };
  type ScoredIssue = {
    type: "individual_issue";
    item: IndividualIssue;
    score: AIScoreResult;
  };
  type ScoredOpportunity = ScoredJob | ScoredSignal | ScoredIssue | null;

  const jobTasks = jobs.map(
    (job) => (): Promise<ScoredOpportunity> => {
      const userPrompt = `${candidateEvidence}

OPPORTUNITY:
Type: job
Company: ${job.company_name}
Role: ${job.job_title}
Description: ${job.description}

${returnSchema}`;
      return callLLM(SYSTEM_PROMPT, userPrompt)
        .then((raw) => {
          const score = JSON.parse(raw) as AIScoreResult;
          return { type: "job" as const, item: job, score };
        })
        .catch(() => null);
    }
  );

  const signalTasks = signals.map(
    (signal) => (): Promise<ScoredOpportunity> => {
      const userPrompt = `${candidateEvidence}

OPPORTUNITY:
Type: weak_signal
Company: ${signal.company_name}
Problem: ${signal.review_text}
Pain type: ${signal.pain_category ?? ""}

${returnSchema}`;
      return callLLM(SYSTEM_PROMPT, userPrompt)
        .then((raw) => {
          const score = JSON.parse(raw) as AIScoreResult;
          return { type: "weak_signal" as const, item: signal, score };
        })
        .catch(() => null);
    }
  );

  const issueTasks = issues.map(
    (issue) => (): Promise<ScoredOpportunity> => {
      const userPrompt = `${candidateEvidence}

OPPORTUNITY:
Type: individual_issue
Person: ${issue.username}
Problem: ${issue.post_text}

${returnSchema}`;
      return callLLM(SYSTEM_PROMPT, userPrompt)
        .then((raw) => {
          const score = JSON.parse(raw) as AIScoreResult;
          return { type: "individual_issue" as const, item: issue, score };
        })
        .catch(() => null);
    }
  );

  const allTasks = [...jobTasks, ...signalTasks, ...issueTasks];
  const rawResults = await runWithConcurrency(allTasks, 2);

  // Step 5 — Filter and save
  const qualified = rawResults.filter(
    (r): r is NonNullable<ScoredOpportunity> =>
      r !== null &&
      r.score.match_score >= 50 &&
      r.score.capability_verdict !== "no_match"
  );

  const inserts: MatchInsert[] = qualified.map((r) => ({
    customer_id,
    opportunity_type: r.type === "job" ? "job" : "contract",
    job_listing_id: r.type === "job" ? r.item.id : null,
    weak_signal_id: r.type === "weak_signal" ? r.item.id : null,
    individual_issue_id: r.type === "individual_issue" ? r.item.id : null,
    match_score: r.score.match_score,
    capability_verdict: r.score.capability_verdict,
    reasoning: r.score.reasoning,
    gaps: r.score.gaps,
    pitch_angle: r.score.pitch_angle,
  }));

  let insertedMatches: Match[] = [];
  if (inserts.length > 0) {
    const { data, error } = await supabase
      .from("matches")
      .insert(inserts)
      .select("*");
    if (error) {
      console.error("matches insert error:", error);
      return NextResponse.json({ error: "Failed to save matches" }, { status: 500 });
    }
    insertedMatches = data ?? [];
  }

  // Step 6 — Return top 10 with opportunity data attached
  const opportunityMap = new Map<
    string,
    JobListing | WeakSignal | IndividualIssue
  >();
  [...jobs, ...signals, ...issues].forEach((opp) =>
    opportunityMap.set(opp.id, opp)
  );

  const matchesWithOpportunity: MatchWithOpportunity[] = insertedMatches
    .map((match) => {
      const oppId =
        match.job_listing_id ??
        match.weak_signal_id ??
        match.individual_issue_id;
      const opportunity = oppId ? opportunityMap.get(oppId) : undefined;
      if (!opportunity) return null;
      return { ...match, opportunity };
    })
    .filter((m): m is MatchWithOpportunity => m !== null)
    .sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0))
    .slice(0, 10);

  return NextResponse.json({ matches: matchesWithOpportunity });
}
