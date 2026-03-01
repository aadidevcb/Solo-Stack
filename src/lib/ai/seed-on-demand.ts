import { callLLM } from "@/lib/ai/llm";
import { createClient } from "@/lib/supabase/server";
import type {
  JobListing,
  WeakSignal,
  IndividualIssue,
} from "@/lib/supabase/types";

const SYSTEM_PROMPT =
  "You are a realistic data generator. Return only valid JSON arrays, no other text, no markdown, no backticks.";

export async function generateJobs(category: string): Promise<void> {
  const supabase = createClient();

  const { data: existing } = await supabase
    .from("job_listings")
    .select("id")
    .eq("trigger_category", category)
    .eq("source", "ai_generated")
    .limit(1);

  if (existing && existing.length > 0) {
    console.log(`AI jobs already exist for ${category}, skipping`);
    return;
  }

  console.log(`Generating AI jobs for ${category}`);

  const userPrompt = `Generate 10 realistic job listings for companies that would hire someone skilled in ${category}.
Return a JSON array:
[{
  "company_name": string,
  "job_title": string,
  "description": string (3-4 sentences about the role),
  "required_skills": string[] (4-6 skills),
  "location": string,
  "salary_range": string,
  "apply_url": string (realistic e.g. https://jobs.ashbyhq.com/company/role),
  "trigger_category": string (must be "${category}")
}]`;

  let raw: string;
  try {
    raw = await callLLM(SYSTEM_PROMPT, userPrompt);
  } catch (err) {
    console.error("generateJobs: AI service unavailable:", err);
    return;
  }

  let rows: Record<string, unknown>[];
  try {
    rows = JSON.parse(raw);
  } catch (err) {
    console.error("generateJobs: JSON.parse failed. Raw response:", raw);
    console.error("generateJobs parse error:", err);
    return;
  }

  const rowsWithSource = rows.map((r) => ({ ...r, source: "ai_generated" }));

  const { error } = await supabase.from("job_listings").insert(rowsWithSource as any);
  if (error) {
    console.error("generateJobs: Supabase insert error:", error);
  }
}

export async function generateWeakSignals(category: string): Promise<void> {
  try {
    const { scrapeRealPainPoints } = await import("../scrapers/index");
    const supabase = createClient();
    const realResults = await scrapeRealPainPoints(category);

    if (realResults.length > 0) {
      const { error } = await supabase.from("weak_signals").insert(
        realResults.map((r) => ({
          company_name: r.company_name,
          platform: r.platform,
          review_text: r.summary,
          raw_text: r.raw_text,
          star_rating: r.star_rating,
          pain_category: r.pain_category,
          trigger_category: category,
          source_url: r.source_url,
          author: r.author,
          severity: r.severity,
          is_real: true,
        })) as any
      );
      if (error) console.error("Supabase insert error:", error);
      return;
    }

    console.log(`Scraper returned 0 for ${category}, falling back to AI`);

    // EXISTING AI GENERATION CODE STAYS HERE UNCHANGED
    const userPrompt = `Generate 8 realistic negative customer reviews for companies that have problems a ${category} professional could fix.
Return a JSON array:
[{
  "company_name": string,
  "platform": string (one of: trustpilot, google_reviews, producthunt),
  "review_text": string (2-3 sentences, specific complaint),
  "star_rating": number (1 or 2),
  "pain_category": string (one of: performance, ux, support, missing_feature, reliability),
  "trigger_category": string (must be "${category}")
}]`;

    let raw: string;
    try {
      raw = await callLLM(SYSTEM_PROMPT, userPrompt);
    } catch (err) {
      console.error("generateWeakSignals: AI service unavailable:", err);
      return;
    }

    let rows: Omit<WeakSignal, "id" | "created_at">[];
    try {
      rows = JSON.parse(raw);
    } catch (err) {
      console.error("generateWeakSignals: JSON.parse failed. Raw response:", raw);
      console.error("generateWeakSignals parse error:", err);
      return;
    }

    const { error } = await supabase.from("weak_signals").insert(rows);
    if (error) {
      console.error("generateWeakSignals: Supabase insert error:", error);
    }
  } catch (err) {
    console.error("generateWeakSignals failed:", err);
  }
}

export async function generateIndividualIssues(category: string): Promise<void> {
  const supabase = createClient();

  const userPrompt = `Generate 6 realistic Reddit posts from individuals or small business owners describing a problem that someone skilled in ${category} could solve as a freelance contract.
Return a JSON array:
[{
  "platform": string (reddit or x),
  "username": string (realistic handle no spaces),
  "post_text": string (2-4 sentences, specific problem, mentions budget or urgency),
  "problem_category": string,
  "source_url": string (e.g. https://reddit.com/r/entrepreneur/comments/abc123),
  "trigger_category": string (must be "${category}")
}]`;

  let raw: string;
  try {
    raw = await callLLM(SYSTEM_PROMPT, userPrompt);
  } catch (err) {
    console.error("generateIndividualIssues: AI service unavailable:", err);
    return;
  }

  let rows: Omit<IndividualIssue, "id" | "created_at">[];
  try {
    rows = JSON.parse(raw);
  } catch (err) {
    console.error(
      "generateIndividualIssues: JSON.parse failed. Raw response:",
      raw
    );
    console.error("generateIndividualIssues parse error:", err);
    return;
  }

  const { error } = await supabase.from("individual_issues").insert(rows);
  if (error) {
    console.error("generateIndividualIssues: Supabase insert error:", error);
  }
}

export async function seedCategoryIfEmpty(category: string): Promise<void> {
  const supabase = createClient();

  const [jobsResult, signalsResult, issuesResult] = await Promise.all([
    supabase
      .from("job_listings")
      .select("id")
      .eq("trigger_category", category)
      .eq("source", "ai_generated")
      .limit(1),
    supabase
      .from("weak_signals")
      .select("id")
      .eq("trigger_category", category)
      .limit(1),
    supabase
      .from("individual_issues")
      .select("id")
      .eq("trigger_category", category)
      .limit(1),
  ]);

  if (!jobsResult.data || jobsResult.data.length === 0) {
    await generateJobs(category);
  }
  if (!signalsResult.data || signalsResult.data.length === 0) {
    await generateWeakSignals(category);
  }
  if (!issuesResult.data || issuesResult.data.length === 0) {
    await generateIndividualIssues(category);
  }
}
