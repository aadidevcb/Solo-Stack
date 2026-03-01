import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { callLLM } from "@/lib/ai/llm";
import { sendEmail } from "@/lib/email/gmail";

const SYSTEM_PROMPT = `You are a professional job application writer.
Write compelling, specific job application emails.
Never generic. Always reference the specific role and company.
Return only the email body text, no subject line, no greeting label, no sign-off label.`;

type JobListing = {
  id: string;
  company_name: string;
  job_title: string;
  description: string;
  required_skills: string[] | null;
  apply_email: string | null;
  source: string | null;
};

type MatchRow = {
  id: string;
  customer_id: string | null;
  opportunity_type: string;
  job_listing_id: string | null;
};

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

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ is_mock: !process.env.GMAIL_API_KEY });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const { customer_id, match_ids } = body as {
    customer_id: unknown;
    match_ids: unknown;
  };

  if (!customer_id || typeof customer_id !== "string") {
    return NextResponse.json(
      { error: "customer_id is required" },
      { status: 400 }
    );
  }

  if (
    !match_ids ||
    !Array.isArray(match_ids) ||
    match_ids.length === 0
  ) {
    return NextResponse.json(
      { error: "match_ids must be a non-empty array" },
      { status: 400 }
    );
  }

  if (match_ids.length > 50) {
    return NextResponse.json(
      { error: "Maximum 50 match_ids at once" },
      { status: 400 }
    );
  }

  const supabase = createClient();

  // STEP 1 — Fetch customer data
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

  // STEP 2 — Fetch matches and their job listings
  type ValidMatch = { match: MatchRow; job: JobListing };
  const validMatches: ValidMatch[] = [];

  for (const matchId of match_ids) {
    try {
      const { data: match } = await supabase
        .from("matches")
        .select("*")
        .eq("id", matchId)
        .single();

      if (!match || match.opportunity_type !== "job" || !match.job_listing_id) {
        continue;
      }

      const { data: job } = await supabase
        .from("job_listings")
        .select("*")
        .eq("id", match.job_listing_id)
        .single();

      if (!job) continue;

      if (
        (job.source === "scraped" || job.source === "careers_page") &&
        job.apply_email
      ) {
        validMatches.push({ match, job });
      }
    } catch {
      continue;
    }
  }

  if (validMatches.length === 0) {
    return NextResponse.json(
      {
        error:
          "No valid hiring opportunities to apply to. Make sure job listings have contact emails.",
      },
      { status: 400 }
    );
  }

  // STEP 3 — Create bulk_apply_job record
  const { data: bulkJob, error: bulkJobError } = await supabase
    .from("bulk_apply_jobs")
    .insert({
      customer_id,
      total_count: validMatches.length,
      sent_count: 0,
      failed_count: 0,
      status: "running",
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (bulkJobError || !bulkJob) {
    return NextResponse.json(
      { error: "Failed to create bulk apply job" },
      { status: 500 }
    );
  }

  const bulkJobId = bulkJob.id;

  // STEP 4-5 — Generate emails and process each match
  type ApplyResult = {
    company_name: string;
    job_title: string;
    status: "sent" | "failed";
    email_sent_to: string;
  };

  const tasks = validMatches.map(
    ({ match, job }) =>
      async (): Promise<ApplyResult> => {
        const firstProject = projects[0] ?? {
          title: "",
          description: "",
          outcome: "",
        };

        const userPrompt = `Write a professional job application email body.

Applicant: ${customer.name}
Applying for: ${job.job_title} at ${job.company_name}
Job description summary: ${(job.description ?? "").slice(0, 500)}
Required skills: ${(job.required_skills ?? []).join(", ")}

Applicant background:
Bio: ${customer.bio ?? ""}
Most relevant project: ${firstProject.title} — ${firstProject.description}
Outcome: ${firstProject.outcome ?? ""}
Key skills: ${skills.map((s: { skill: string }) => s.skill).join(", ")}

Write 3 paragraphs:
Paragraph 1: Express interest in the specific role and company, reference one specific thing about the company (1-2 sentences)
Paragraph 2: Connect their most relevant project directly to the job requirements with specific details (2-3 sentences)
Paragraph 3: Confident close with availability and next steps (1-2 sentences)

Keep under 200 words.
Do not start with 'I am writing to'.
Do not use generic phrases like 'I am passionate about'.
Sign off with just the applicant name.`;

        let emailBody: string;
        try {
          emailBody = await callLLM(SYSTEM_PROMPT, userPrompt);
        } catch {
          await supabase
            .from("bulk_apply_jobs")
            .update({
              failed_count: (
                (await supabase
                  .from("bulk_apply_jobs")
                  .select("failed_count")
                  .eq("id", bulkJobId)
                  .single()
                ).data?.failed_count ?? 0
              ) + 1,
            })
            .eq("id", bulkJobId);

          return {
            company_name: job.company_name,
            job_title: job.job_title,
            status: "failed",
            email_sent_to: job.apply_email!,
          };
        }

        const emailSubject = `Application for ${job.job_title} — ${customer.name}`;

        // a. Insert pitch
        const { data: pitch } = await supabase
          .from("pitches")
          .insert({
            customer_id,
            match_id: match.id,
            pitch_text: emailBody,
            opportunity_type: "job",
            status: "draft",
          })
          .select("id")
          .single();

        const pitchId = pitch?.id ?? null;

        // b. Insert application
        const { data: application } = await supabase
          .from("applications")
          .insert({
            customer_id,
            pitch_id: pitchId,
            opportunity_type: "job",
            status: "applied",
            apply_method: "email",
            applied_via_email: job.apply_email,
            application_email_subject: emailSubject,
            application_email_body: emailBody,
            applied_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        const applicationId = application?.id ?? null;

        // c. Send email
        const emailResult = await sendEmail({
          to: job.apply_email!,
          subject: emailSubject,
          body: emailBody,
          applicant_name: customer.name,
          job_title: job.job_title,
          company_name: job.company_name,
        });

        // d. Insert bulk_apply_emails
        await supabase.from("bulk_apply_emails").insert({
          bulk_job_id: bulkJobId,
          application_id: applicationId,
          job_listing_id: job.id,
          to_email: job.apply_email!,
          subject: emailSubject,
          body: emailBody,
          status: emailResult.success ? "sent" : "failed",
          error_message: emailResult.error ?? null,
          sent_at: emailResult.success
            ? new Date().toISOString()
            : null,
        });

        // e. Update bulk_apply_jobs counts
        const countField = emailResult.success
          ? "sent_count"
          : "failed_count";
        const { data: currentJob } = await supabase
          .from("bulk_apply_jobs")
          .select(countField)
          .eq("id", bulkJobId)
          .single();

        const currentVal =
          (currentJob as Record<string, number> | null)?.[countField] ?? 0;
        await supabase
          .from("bulk_apply_jobs")
          .update({ [countField]: currentVal + 1 })
          .eq("id", bulkJobId);

        // f. Insert application_status_history
        if (applicationId) {
          await supabase.from("application_status_history").insert({
            application_id: applicationId,
            old_status: null,
            new_status: "applied",
            note: "Applied via bulk email",
          });
        }

        return {
          company_name: job.company_name,
          job_title: job.job_title,
          status: emailResult.success ? "sent" : "failed",
          email_sent_to: job.apply_email!,
        };
      }
  );

  const results = await runWithConcurrency(tasks, 3);

  // STEP 6 — Mark complete
  const sentCount = results.filter((r) => r.status === "sent").length;
  const failedCount = results.filter((r) => r.status === "failed").length;

  await supabase
    .from("bulk_apply_jobs")
    .update({
      status: "done",
      completed_at: new Date().toISOString(),
    })
    .eq("id", bulkJobId);

  // STEP 7 — Return
  return NextResponse.json({
    bulk_job_id: bulkJobId,
    total: validMatches.length,
    sent: sentCount,
    failed: failedCount,
    is_mock: !process.env.GMAIL_API_KEY,
    results,
  });
}
