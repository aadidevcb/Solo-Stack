import { scrapeReddit } from "./reddit";
import { scrapeProductHunt } from "./producthunt";
import { scrapeGoogleReviews } from "./google-reviews";
import { callLLM } from "../ai/llm";
import type { ScrapedSignal, EnrichedSignal } from "./types";

async function withConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R | null>
): Promise<R[]> {
  const results: R[] = [];
  const executing: Promise<void>[] = [];
  for (const item of items) {
    const p = fn(item).then((r) => {
      if (r !== null) results.push(r);
    });
    executing.push(p);
    if (executing.length >= limit) {
      await Promise.race(executing);
      executing.splice(0, 1);
    }
  }
  await Promise.all(executing);
  return results;
}

const keywordMap: Record<string, string> = {
  engineering: "software development",
  design: "ux ui design",
  marketing: "digital marketing",
  devops: "devops infrastructure",
  data: "data analytics",
  sales: "sales crm",
  operations: "business operations",
  writing: "content writing",
  product: "product management",
  other: "business tools",
};

async function classifySignal(
  signal: ScrapedSignal
): Promise<EnrichedSignal | null> {
  try {
    const systemPrompt =
      "You are a pain point classifier.\nReturn only valid JSON, no markdown, no backticks.";

    const userPrompt = `Classify this complaint and return JSON:
Text: ${signal.raw_text}
Source: ${signal.company_name} on ${signal.platform}

Return exactly:
{
  "pain_category": "one of: performance, ux, support, missing_feature, reliability, other",
  "severity": "number 1 to 5 where 5 is most severe",
  "skill_needed": "string describing what skill fixes this",
  "is_actionable": "boolean true if a freelancer or employee could realistically fix this",
  "summary": "string one clean sentence describing the problem"
}`;

    const response = await callLLM(systemPrompt, userPrompt);
    const parsed = JSON.parse(response);

    if (!parsed.is_actionable) {
      return null;
    }

    return { ...signal, ...parsed } as EnrichedSignal;
  } catch {
    return null;
  }
}

export async function scrapeRealPainPoints(
  category: string
): Promise<EnrichedSignal[]> {
  try {
    const keyword = keywordMap[category] ?? category;

    const [googleReviews, reddit, producthunt] = await Promise.all([
      scrapeGoogleReviews(keyword),
      scrapeReddit(keyword),
      scrapeProductHunt(keyword),
    ]);

    const all: ScrapedSignal[] = [
      ...googleReviews,
      ...reddit,
      ...producthunt,
    ];

    if (all.length === 0) return [];

    const enriched = await withConcurrency(all, 3, classifySignal);
    return enriched;
  } catch (error) {
    console.error("[scrapeRealPainPoints] Error:", error);
    return [];
  }
}
