import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { CustomerSkill } from "@/lib/supabase/types";
import { callLLM } from "@/lib/ai/llm";

type IncomingProject = {
  title: string;
  description: string;
  outcome: string | null;
};

type ClassifiedSkill = Pick<CustomerSkill, "skill" | "category" | "confidence_score">;

export async function POST(req: NextRequest): Promise<NextResponse> {

  let body: { customer_id: string; projects: IncomingProject[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { customer_id, projects } = body;
  if (!customer_id || !Array.isArray(projects) || projects.length === 0) {
    return NextResponse.json(
      { error: "customer_id and projects are required" },
      { status: 400 }
    );
  }

  const systemPrompt =
    "You are a talent classifier. Analyze project descriptions and classify the person's demonstrated skills into categories. Be specific and critical — only classify skills that are clearly evidenced by the work described, not just mentioned. Return only valid JSON, no other text.";
  const userPrompt = `Analyze these project contributions and return a JSON array of skills.
Projects: ${JSON.stringify(projects)}

Return this exact format:
[
  {
    "skill": "string (specific skill name e.g. 'React', 'System Design', 'SEO')",
    "category": "string (one of: 'engineering', 'design', 'marketing', 'data', 'product', 'devops', 'sales', 'operations', 'writing', 'other')",
    "confidence_score": "number between 0 and 1"
  }
]
Return maximum 12 skills. Only include skills with confidence_score above 0.5.`;

  let rawText: string;
  try {
    rawText = await callLLM(systemPrompt, userPrompt);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 502 }
    );
  }

  let classified: Array<{ skill: string; category: string; confidence_score: number }>;
  try {
    // Strip markdown code fences if Claude wraps with them
    const jsonText = rawText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
    classified = JSON.parse(jsonText) as typeof classified;
    if (!Array.isArray(classified)) throw new Error("Response is not an array");
  } catch {
    return NextResponse.json(
      { error: "Failed to parse Claude response as JSON", raw: rawText },
      { status: 502 }
    );
  }

  // Filter confidence > 0.5 and cap at 12 (Claude should already do this, but enforce here)
  const filtered = classified
    .filter((s) => typeof s.confidence_score === "number" && s.confidence_score > 0.5)
    .slice(0, 12);

  // Insert into customer_skills
  const supabase = createClient();
  const rows = filtered.map((s) => ({
    customer_id,
    skill: s.skill,
    category: s.category,
    confidence_score: s.confidence_score,
  }));

  const { error: insertError } = await supabase.from("customer_skills").insert(rows);
  if (insertError) {
    return NextResponse.json(
      { error: `Failed to insert skills: ${insertError.message}` },
      { status: 500 }
    );
  }

  const skills: ClassifiedSkill[] = filtered.map((s) => ({
    skill: s.skill,
    category: s.category,
    confidence_score: s.confidence_score,
  }));

  return NextResponse.json({ skills });
}
