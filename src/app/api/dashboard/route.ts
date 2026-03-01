import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/lib/supabase/types";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const customer_id = searchParams.get("customer_id");

  if (!customer_id) {
    return NextResponse.json({ error: "customer_id is required" }, { status: 400 });
  }

  const supabase = createClient();

  const [
    customerResult,
    skillsResult,
    allMatchesResult,
    strongMatchesResult,
    pitchesSentResult,
    topMatchesResult,
    applicationsResult,
  ] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customer_id).single(),
    supabase.from("customer_skills").select("*").eq("customer_id", customer_id),
    supabase.from("matches").select("id", { count: "exact", head: true }).eq("customer_id", customer_id),
    supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customer_id)
      .gte("match_score", 75),
    supabase
      .from("pitches")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customer_id)
      .eq("status", "sent"),
    supabase
      .from("matches")
      .select("*")
      .eq("customer_id", customer_id)
      .order("match_score", { ascending: false })
      .limit(5),
    supabase.from("applications").select("*").eq("customer_id", customer_id),
  ]);

  if (customerResult.error || !customerResult.data) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const customer = customerResult.data as Record<string, unknown>;

  // Fetch opportunity for each top match and flatten the shape
  const topMatches = await Promise.all(
    (topMatchesResult.data ?? []).map(async (match: Match) => {
      let company = "Unknown";
      let title = "Unknown";
      let oppType = "job_listing";

      if (match.job_listing_id) {
        const { data } = await supabase
          .from("job_listings")
          .select("company_name, job_title")
          .eq("id", match.job_listing_id)
          .single();
        if (data) {
          company = (data as Record<string, unknown>).company_name as string ?? "Unknown";
          title = (data as Record<string, unknown>).job_title as string ?? "Unknown";
          oppType = "job_listing";
        }
      } else if (match.weak_signal_id) {
        const { data } = await supabase
          .from("weak_signals")
          .select("company_name, platform, pain_category")
          .eq("id", match.weak_signal_id)
          .single();
        if (data) {
          const d = data as Record<string, unknown>;
          company = d.company_name as string ?? "Unknown";
          title = (d.pain_category ?? d.platform ?? "Signal") as string;
          oppType = "weak_signal";
        }
      } else if (match.individual_issue_id) {
        const { data } = await supabase
          .from("individual_issues")
          .select("username, problem_category, platform")
          .eq("id", match.individual_issue_id)
          .single();
        if (data) {
          const d = data as Record<string, unknown>;
          company = d.username as string ?? "Unknown";
          title = (d.problem_category ?? d.platform ?? "Issue") as string;
          oppType = "individual_issue";
        }
      }

      return {
        id: match.id,
        match_score: match.match_score ?? 0,
        pitch_angle: match.pitch_angle ?? "",
        opportunity_type: oppType,
        opportunity_company: company,
        opportunity_title: title,
      };
    })
  );

  // Enrich applications with company/title from pitch → match → opportunity
  const applications = await Promise.all(
    (applicationsResult.data ?? []).map(async (app: Record<string, unknown>) => {
      let company = "Unknown";
      let title = "Unknown";

      if (app.pitch_id) {
        const { data: pitch } = await supabase
          .from("pitches")
          .select("match_id")
          .eq("id", app.pitch_id as string)
          .single();

        if (pitch) {
          const matchId = (pitch as Record<string, unknown>).match_id as string | null;
          if (matchId) {
            const { data: match } = await supabase
              .from("matches")
              .select("job_listing_id, weak_signal_id, individual_issue_id")
              .eq("id", matchId)
              .single();
            if (match) {
              const m = match as Record<string, unknown>;
              if (m.job_listing_id) {
                const { data: jl } = await supabase
                  .from("job_listings")
                  .select("company_name, job_title")
                  .eq("id", m.job_listing_id as string)
                  .single();
                if (jl) {
                  const j = jl as Record<string, unknown>;
                  company = j.company_name as string ?? "Unknown";
                  title = j.job_title as string ?? "Unknown";
                }
              } else if (m.weak_signal_id) {
                const { data: ws } = await supabase
                  .from("weak_signals")
                  .select("company_name, pain_category")
                  .eq("id", m.weak_signal_id as string)
                  .single();
                if (ws) {
                  const w = ws as Record<string, unknown>;
                  company = w.company_name as string ?? "Unknown";
                  title = w.pain_category as string ?? "Signal";
                }
              } else if (m.individual_issue_id) {
                const { data: ii } = await supabase
                  .from("individual_issues")
                  .select("username, problem_category")
                  .eq("id", m.individual_issue_id as string)
                  .single();
                if (ii) {
                  const i = ii as Record<string, unknown>;
                  company = i.username as string ?? "Unknown";
                  title = i.problem_category as string ?? "Issue";
                }
              }
            }
          }
        }
      }

      return {
        id: app.id,
        status: app.status,
        application_type: app.opportunity_type === "job" ? "job" : "contract",
        created_at: app.created_at,
        pitch_id: app.pitch_id,
        apply_method: app.apply_method ?? null,
        company,
        title,
      };
    })
  );

  // Shape skills to expected field names (normalize confidence to 0-100)
  const skills = (skillsResult.data ?? []).map((s: Record<string, unknown>) => {
    const raw = (s.confidence_score ?? s.confidence_level ?? 0.5) as number;
    const confidence = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
    return {
      id: s.id,
      category: s.category,
      skill_name: (s.skill ?? s.skill_name ?? s.category) as string,
      confidence_level: confidence,
    };
  });

  return NextResponse.json({
    customer: {
      full_name: (customer.full_name ?? customer.name ?? "") as string,
      headline: (customer.headline ?? customer.bio ?? "") as string,
    },
    skills,
    stats: {
      total_matches: allMatchesResult.count ?? 0,
      strong_matches: strongMatchesResult.count ?? 0,
      pitches_sent: pitchesSentResult.count ?? 0,
    },
    top_matches: topMatches,
    applications,
  });
}
