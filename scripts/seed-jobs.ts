import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const JOBS_DIR = "/Users/aadidev/Downloads/jobs_by_category";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

type JobRecord = {
  id: number;
  company_id: number;
  external_id: string;
  title: string;
  department: string;
  location: string;
  job_type: string;
  remote_type: string;
  category: string;
  apply_url: string;
  posted_date: string;
  full_description: string;
  about_role: string;
  responsibilities: string;
  requirements: string;
  nice_to_have: string;
  benefits: string;
  skills_required: string[];
  skills_preferred: string[];
  all_skills: string[];
  experience_level: string;
  experience_years_min: number;
  experience_years_max: number;
  salary_min: number;
  salary_max: number;
  salary_currency: string;
  education_required: string;
  visa_sponsorship: boolean;
  languages: string[];
  scraped_at: string;
  is_active: boolean;
  company_name: string;
  industry: string;
  size: string;
};

async function main() {
  // STEP 1 — Read all JSON files
  const files = fs
    .readdirSync(JOBS_DIR)
    .filter((f) => f.startsWith("jobs_") && f.endsWith(".json"));

  console.log(`Found ${files.length} JSON files\n`);

  const allRecords: JobRecord[] = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(JOBS_DIR, file), "utf-8");
      const records: JobRecord[] = JSON.parse(raw);
      console.log(`  ${file}: ${records.length} records`);
      allRecords.push(...records);
    } catch (err) {
      console.error(`  ${file}: FAILED to parse -`, err);
    }
  }

  console.log(`\nTotal jobs found: ${allRecords.length}\n`);

  // STEP 3 — Upsert tracked_companies
  const companyMap = new Map<string, string>();
  const uniqueCompanies = new Map<
    string,
    { name: string; industry: string; size: string }
  >();

  for (const record of allRecords) {
    if (!uniqueCompanies.has(record.company_name)) {
      uniqueCompanies.set(record.company_name, {
        name: record.company_name,
        industry: record.industry || "",
        size: record.size || "",
      });
    }
  }

  console.log(`Upserting ${uniqueCompanies.size} unique companies...\n`);

  let companiesInserted = 0;
  let companiesFound = 0;

  for (const [companyName, company] of uniqueCompanies) {
    try {
      // Check if exists
      const { data: existing } = await supabase
        .from("tracked_companies")
        .select("id")
        .eq("name", companyName)
        .limit(1)
        .single();

      if (existing) {
        companyMap.set(companyName, existing.id);
        companiesFound++;
      } else {
        const { data: inserted, error } = await supabase
          .from("tracked_companies")
          .insert({
            name: company.name,
            website: "",
            careers_url: "",
            industry: company.industry,
            size: company.size,
          })
          .select("id")
          .single();

        if (error) {
          console.error(`  Company "${companyName}" insert error:`, error.message);
          continue;
        }

        if (inserted) {
          companyMap.set(companyName, inserted.id);
          companiesInserted++;
          if (companiesInserted % 50 === 0) {
            console.log(`  Inserted ${companiesInserted} companies so far...`);
          }
        }
      }
    } catch (err) {
      console.error(`  Company "${companyName}" error:`, err);
    }
  }

  console.log(`  Companies inserted: ${companiesInserted}`);
  console.log(`  Companies already existed: ${companiesFound}\n`);

  // STEP 4 — Map and insert job_listings in batches
  const mappedJobs = allRecords.map((record) => ({
    company_id: companyMap.get(record.company_name) || null,
    company_name: record.company_name,
    job_title: record.title,
    description: [record.about_role, record.responsibilities, record.requirements]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 5000),
    required_skills: record.skills_required || [],
    nice_to_have_skills: record.skills_preferred || [],
    location: record.location || "Remote",
    job_type: record.job_type || "full_time",
    seniority_level: record.experience_level || null,
    salary_range:
      record.salary_min && record.salary_max
        ? `$${Math.round(record.salary_min / 1000)}k - $${Math.round(record.salary_max / 1000)}k ${record.salary_currency || "USD"}`
        : null,
    apply_url: record.apply_url,
    apply_email: null,
    department: record.department || null,
    trigger_category: record.category,
    is_active: record.is_active ?? true,
    scraped_at: record.scraped_at
      ? new Date(record.scraped_at).toISOString()
      : new Date().toISOString(),
    source: "scraped" as const,
  }));

  const BATCH_SIZE = 20;
  let totalInserted = 0;
  let totalFailed = 0;

  console.log(`Inserting ${mappedJobs.length} jobs in batches of ${BATCH_SIZE}...\n`);

  for (let i = 0; i < mappedJobs.length; i += BATCH_SIZE) {
    const batch = mappedJobs.slice(i, i + BATCH_SIZE);
    try {
      const { error } = await supabase.from("job_listings").insert(batch as any);
      if (error) {
        console.error(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} error:`, error.message);
        totalFailed += batch.length;
      } else {
        totalInserted += batch.length;
        if ((i / BATCH_SIZE + 1) % 10 === 0) {
          console.log(`  Inserted batch ${Math.floor(i / BATCH_SIZE) + 1} (${totalInserted} jobs so far)`);
        }
      }
    } catch (err) {
      console.error(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} exception:`, err);
      totalFailed += batch.length;
    }
  }

  // STEP 5 — Summary
  console.log(`\n════════════════════════════════════`);
  console.log(`  Total files processed:    ${files.length}`);
  console.log(`  Total jobs found:         ${allRecords.length}`);
  console.log(`  Total companies upserted: ${companiesInserted + companiesFound}`);
  console.log(`  Total jobs inserted:      ${totalInserted}`);
  console.log(`  Failed:                   ${totalFailed}`);
  console.log(`════════════════════════════════════\n`);
}

main().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});
