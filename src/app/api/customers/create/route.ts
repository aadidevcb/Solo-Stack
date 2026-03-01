import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServerClient } from "@supabase/ssr";
import type { CustomerSkill } from "@/lib/supabase/types";

type IncomingProject = {
  title: string;
  description: string;
  outcome: string | null;
};

type ClassifiedSkill = Pick<CustomerSkill, "skill" | "category" | "confidence_score">;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    return NextResponse.json(
      { error: "NEXT_PUBLIC_APP_URL is not configured" },
      { status: 500 }
    );
  }

  let body: { name: string; bio: string; projects: IncomingProject[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, bio, projects } = body;

  // Validation
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }
  if (!bio || typeof bio !== "string" || bio.trim().length < 50) {
    return NextResponse.json(
      { error: "bio must be at least 50 characters" },
      { status: 400 }
    );
  }
  if (!Array.isArray(projects) || projects.length === 0) {
    return NextResponse.json(
      { error: "at least 1 project is required" },
      { status: 400 }
    );
  }
  const validProjects = projects.filter(
    (p) =>
      p &&
      typeof p.title === "string" &&
      p.title.trim().length > 0 &&
      typeof p.description === "string" &&
      p.description.trim().length > 0
  );
  if (validProjects.length === 0) {
    return NextResponse.json(
      { error: "at least 1 project must have a title and description" },
      { status: 400 }
    );
  }

  const supabase = createClient();

  // Auth check — use cookie-based client to read user session
  const authClient = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return req.cookies.get(name)?.value;
        },
        set() {},
        remove() {},
      },
    }
  );
  const { data: { user } } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Insert customer (service role client bypasses RLS)
  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .insert({ name: name.trim(), bio: bio.trim(), user_id: user.id } as any)
    .select("id")
    .single();

  if (customerError || !customer) {
    return NextResponse.json(
      { error: `Failed to create customer: ${customerError?.message ?? "unknown"}` },
      { status: 500 }
    );
  }

  const customerId = customer.id as string;

  // Insert projects
  const projectRows = validProjects.map((p) => ({
    customer_id: customerId,
    title: p.title.trim(),
    description: p.description.trim(),
    outcome: p.outcome ? p.outcome.trim() : null,
  }));

  const { error: projectsError } = await supabase
    .from("customer_projects")
    .insert(projectRows);

  if (projectsError) {
    return NextResponse.json(
      { error: `Failed to insert projects: ${projectsError.message}` },
      { status: 500 }
    );
  }

  // Call classify-skills internally
  const classifyRes = await fetch(`${appUrl}/api/ai/classify-skills`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customer_id: customerId, projects: validProjects }),
  });

  if (!classifyRes.ok) {
    const err = await classifyRes.json().catch(() => ({ error: "unknown" }));
    return NextResponse.json(
      { error: `Skill classification failed: ${(err as { error?: string }).error ?? classifyRes.status}` },
      { status: 502 }
    );
  }

  const { skills } = (await classifyRes.json()) as { skills: ClassifiedSkill[] };

  return NextResponse.json({ customer_id: customerId, skills });
}
