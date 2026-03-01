import { NextRequest, NextResponse } from "next/server";
import { scrapeRealPainPoints } from "@/lib/scrapers/index";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { categories: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { categories } = body;

  if (!categories || !Array.isArray(categories) || categories.length === 0) {
    return NextResponse.json(
      { error: "categories must be a non-empty array" },
      { status: 400 }
    );
  }

  const supabase = createClient();
  const counts: Record<string, number> = {};

  await Promise.all(
    categories.map(async (category) => {
      try {
        const results = await scrapeRealPainPoints(category);
        console.log(`Scraped ${results.length} signals for ${category}`);

        if (results.length === 0) {
          console.log(`No real results for ${category}, skipping insert`);
          counts[category] = 0;
          return;
        }

        const rows = results.map((r) => ({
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
        }));

        const { error } = await supabase.from("weak_signals").insert(rows as any);
        if (error) {
          console.error(`Supabase insert error for ${category}:`, error);
        }

        counts[category] = results.length;
      } catch (err) {
        console.error(`Scrape failed for ${category}:`, err);
        counts[category] = 0;
      }
    })
  );

  return NextResponse.json({
    scraped: true,
    categories,
    counts,
  });
}
