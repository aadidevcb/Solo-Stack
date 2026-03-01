import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { callLLM } from "@/lib/ai/llm";
import type {
  Match,
  JobListing,
  WeakSignal,
  IndividualIssue,
  CustomerProject,
} from "@/lib/supabase/types";

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const { match_id } = body as { match_id: unknown };

  if (!match_id || typeof match_id !== "string") {
    return NextResponse.json({ error: "match_id is required" }, { status: 400 });
  }

  const supabase = createClient();

  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("*")
    .eq("id", match_id)
    .single();

  if (matchError || !match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const [customerResult, projectsResult, opportunityResult] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .eq("id", match.customer_id)
      .single(),
    supabase
      .from("customer_projects")
      .select("*")
      .eq("customer_id", match.customer_id),
    match.job_listing_id
      ? supabase.from("job_listings").select("*").eq("id", match.job_listing_id).single()
      : match.weak_signal_id
      ? supabase.from("weak_signals").select("*").eq("id", match.weak_signal_id).single()
      : supabase.from("individual_issues").select("*").eq("id", match.individual_issue_id).single(),
  ]);

  if (customerResult.error || !customerResult.data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const customer = customerResult.data;
  const projects: CustomerProject[] = projectsResult.data ?? [];
  const opportunity = opportunityResult.data;

  if (!opportunity) {
    return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
  }

  const firstProject = projects[0];
  const projectLine = firstProject
    ? `${firstProject.title} — ${firstProject.description}${firstProject.outcome ? ` — ${firstProject.outcome}` : ""}`
    : "Various projects";

  let opportunityBlock = "";
  if (match.job_listing_id) {
    const job = opportunity as JobListing;
    opportunityBlock = `Target company: ${job.company_name}
Role: ${job.job_title}
Their context: ${job.description}`;
  } else if (match.weak_signal_id) {
    const signal = opportunity as WeakSignal;
    opportunityBlock = `Target company: ${signal.company_name}
Their specific problem: ${signal.review_text}`;
  } else {
    const issue = opportunity as IndividualIssue;
    opportunityBlock = `Target person: ${issue.username}
Their exact problem: ${issue.post_text}`;
  }

  const systemPrompt =
    "You are a B2B outreach specialist who writes cold pitches that get replies. Write pitches that are specific, confident, and short. Never generic. Return only the pitch text, no subject lines, no labels, no formatting.";

  const userPrompt = `Write a 3-paragraph cold pitch under 150 words.

Candidate: ${customer.name}
Their strongest work: ${projectLine}
Why they match: ${match.reasoning}
Best angle: ${match.pitch_angle}
Gaps to never mention: ${(match.gaps ?? []).join(", ")}

${opportunityBlock}

${
  match.weak_signal_id && (opportunity as WeakSignal).is_real && (opportunity as WeakSignal).source_url
    ? `Real evidence: This complaint was found at ${(opportunity as WeakSignal).source_url}
Original complaint: ${(opportunity as WeakSignal).raw_text}`
    : ''
}

Paragraph 1: If real evidence is provided above, open by 
referencing the specific platform it came from. 
Examples: 
'On ProductHunt, users are saying...'
'On Trustpilot, customers have complained that...'
'On Reddit, a founder mentioned...'
If no real evidence, reference the problem directly.
Keep to 1-2 sentences. Never make up quotes.
Paragraph 2: Connect candidate's past work to solving that exact problem (2-3 sentences)
Paragraph 3: Confident call to action (1-2 sentences)

Do not start with 'I'. Keep it under 150 words.`;

  let pitchText: string;
  try {
    pitchText = await callLLM(systemPrompt, userPrompt);
  } catch (err) {
    console.error("pitches/generate callLLM error:", err);
    return NextResponse.json({ error: "AI service unavailable" }, { status: 500 });
  }

  const { data: pitch, error: pitchError } = await supabase
    .from("pitches")
    .insert({
      customer_id: match.customer_id,
      match_id: match.id,
      pitch_text: pitchText,
      opportunity_type: match.opportunity_type,
      status: "draft",
    })
    .select("id")
    .single();

  if (pitchError || !pitch) {
    console.error("pitches insert error:", pitchError);
    return NextResponse.json({ error: "Failed to save pitch" }, { status: 500 });
  }

  const { error: appError } = await supabase.from("applications").insert({
    pitch_id: pitch.id,
    customer_id: match.customer_id,
    opportunity_type: match.opportunity_type,
    status: match.opportunity_type === "job" ? "applied" : "pitched",
  });
  if (appError) {
    console.error("applications insert error:", appError);
    return NextResponse.json({ error: "Failed to save application" }, { status: 500 });
  }

  return NextResponse.json({ pitch_id: pitch.id, pitch_text: pitchText });
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const customer_id = searchParams.get("customer_id");

  if (!customer_id) {
    return NextResponse.json({ error: "customer_id is required" }, { status: 400 });
  }

  const supabase = createClient();

  const { data: matches, error } = await supabase
    .from("matches")
    .select("*")
    .eq("customer_id", customer_id)
    .order("match_score", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to fetch matches" }, { status: 500 });
  }

  const matchesWithOpportunity = await Promise.all(
    (matches ?? []).map(async (match: Match) => {
      let opportunity: JobListing | WeakSignal | IndividualIssue | null = null;

      if (match.job_listing_id) {
        const { data } = await supabase
          .from("job_listings")
          .select("*")
          .eq("id", match.job_listing_id)
          .single();
        opportunity = data;
      } else if (match.weak_signal_id) {
        const { data } = await supabase
          .from("weak_signals")
          .select("*")
          .eq("id", match.weak_signal_id)
          .single();
        opportunity = data;
      } else if (match.individual_issue_id) {
        const { data } = await supabase
          .from("individual_issues")
          .select("*")
          .eq("id", match.individual_issue_id)
          .single();
        opportunity = data;
      }

      return { ...match, opportunity };
    })
  );

  return NextResponse.json({ matches: matchesWithOpportunity });
}
