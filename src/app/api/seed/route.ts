import { NextRequest, NextResponse } from "next/server";
import { seedCategoryIfEmpty } from "@/lib/ai/seed-on-demand";

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const { categories } = body as { categories: unknown };

  if (
    !Array.isArray(categories) ||
    categories.length === 0 ||
    !categories.every((c) => typeof c === "string")
  ) {
    return NextResponse.json(
      { error: "categories must be a non-empty array of strings" },
      { status: 400 }
    );
  }

  try {
    await Promise.all(categories.map((category) => seedCategoryIfEmpty(category)));
  } catch (err) {
    console.error("seed route error:", err);
    return NextResponse.json({ error: "AI service unavailable" }, { status: 500 });
  }

  return NextResponse.json({ seeded: true, categories });
}
