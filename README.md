# SoloStack

---

<br/>

<p style="font-size:2.5em; font-weight:bold; line-height:1.4">
  Have you ever tried fishing in a pond with no fish?
</p>

<p style="font-size:2.5em; font-weight:bold; line-height:1.4">
  That's every job board right now.
</p>

<p style="font-size:2.5em; font-weight:bold; line-height:1.4">
  We go where the fish actually are.
</p>

<br/>

---

Everyone else is scrolling the same job boards.
Applying to the same postings.
Wondering why they never hear back.

That's fishing in a dried-up pond.

**SoloStack finds the river.**

We read real complaints from real people about real companies —
then connect you to them before a job posting even exists.
We find the contract opportunity buried in a Reddit thread at 2am.
We find the company whose checkout UX is bleeding customers,
and we tell them you're the fix.

Then we write the pitch. Then we send it.

*Built at a hackathon. Probably works.*

---

## What It Does

You enter your professional background once. SoloStack does the rest.

**Flow A — Job Matching**
Scrapes real `/careers` pages and job boards, matches open roles to your actual demonstrated skills (not just your title), and generates a personalized cold pitch for each match.

**Flow B — Company Weak Signals**
Collects real negative reviews from Trustpilot, ProductHunt, and Reddit. Identifies companies with pain points your skills can solve. Connects you to them before a job even gets posted.

**Flow C — Freelance Contracts**
Finds individuals and small businesses posting problems they need solved. Matches their specific issue to your capabilities and generates a contract pitch.

**Bulk Apply**
One click applies to all real hiring companies simultaneously with AI-generated, role-specific application emails sent directly from your Gmail.

---

## How It Works

```
You enter your professional info
          ↓
AI classifies your skills into categories
          ↓
        ┌─────────────────────┬────────────────────┐
        ↓                     ↓                    ↓
   Flow A                Flow B               Flow C
   Scrape /careers        Scrape reviews       Find individuals
   pages matching         from Trustpilot      posting problems
   your categories        ProductHunt          on Reddit
        ↓                  Reddit              matching your skills
   Real job listings            ↓                    ↓
                          Weak signals          Contract leads
        └─────────────────────┴────────────────────┘
                              ↓
                    AI Matching Engine
              (scores capability 0-100,
               not just keyword overlap)
                              ↓
                  Discard matches below 50
                              ↓
                    AI generates pitch
              referencing real evidence
              e.g. "On Trustpilot, users said..."
                              ↓
              Review pitches → Bulk Apply → Track
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript strict mode |
| Styling | Tailwind CSS + shadcn/ui |
| Database | Supabase (Postgres + Auth + RLS) |
| AI | Grok (grok-3-mini) with 6-key round-robin rotation |
| Scraping | Apify (Trustpilot), Reddit JSON API, ProductHunt GraphQL API |
| Email | Gmail API (mock-ready, add key to go live) |
| Deploy | Vercel |

---

## Key Features

- **AI Skill Classification** — Claude reads your project descriptions and classifies demonstrated skills with confidence scores. Not what you claim, what you've actually built.
- **Capability Verification** — The matching engine cross-examines your project history against each opportunity. A weak portfolio against a senior role gets a low score before an embarrassing pitch goes out.
- **Real Pain Points** — Every weak signal comes from a real review or post with a source URL. Pitches reference the actual complaint: *"On ProductHunt, users reported your onboarding drops 70% of signups..."*
- **On-Demand Seeding** — Any skill category a judge or user enters triggers live AI generation of realistic opportunities in ~10 seconds. The product never shows an empty state.
- **Source Tags** — Match cards show `⚡ Hiring` (real scraped job) vs `✦ AI Discovered` (AI-generated opportunity) so users always know what they're looking at.
- **6-Key API Rotation** — Grok API calls rotate across 6 keys automatically on rate limit. Effectively 6x the throughput with zero downtime.
- **Mock-First Development** — All scrapers have a `USE_MOCK_SCRAPERS=true` mode that returns pre-seeded real data instantly. Flip to `false` on demo day for fresh live data.

---

## Project Structure

```
solostack/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/          ← Magic link auth (no passwords)
│   │   ├── onboarding/         ← 3-step profile builder
│   │   ├── dashboard/          ← Stats + skill view + kanban tracker
│   │   ├── pitch/              ← Match cards + pitch generator
│   │   └── api/
│   │       ├── customers/      ← Profile creation + skill classification
│   │       ├── ai/             ← Classify skills endpoint
│   │       ├── seed/           ← On-demand opportunity seeder
│   │       ├── scrape/         ← Real pain point scraper trigger
│   │       ├── match/          ← AI matching engine
│   │       ├── pitches/        ← Pitch generation + status updates
│   │       ├── applications/   ← Status tracker + history
│   │       ├── bulk-apply/     ← Bulk email apply pipeline
│   │       └── dashboard/      ← Aggregated dashboard data
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── llm.ts          ← Grok client with 6-key rotation
│   │   │   └── seed-on-demand.ts ← AI opportunity generator
│   │   ├── scrapers/
│   │   │   ├── reddit.ts       ← Reddit JSON API scraper
│   │   │   ├── trustpilot.ts   ← Apify actor caller
│   │   │   ├── producthunt.ts  ← ProductHunt GraphQL API
│   │   │   ├── index.ts        ← Orchestrator + AI classifier
│   │   │   └── mocks/          ← Development mock data
│   │   ├── email/
│   │   │   └── gmail.ts        ← Gmail sender (mock-ready)
│   │   └── supabase/
│   │       ├── client.ts       ← Browser client
│   │       ├── server.ts       ← Server client
│   │       └── types.ts        ← All table types
│   └── components/
│       ├── Nav.tsx
│       ├── Footer.tsx
│       └── PipelineVisualizer.tsx
└── scripts/
    └── seed-jobs.ts            ← Bulk job dataset importer
```

---

## Database Schema

```
customers              → professional profiles
customer_projects      → project evidence for AI matching
customer_skills        → AI-classified skill categories
job_listings           → scraped + AI-generated jobs
tracked_companies      → companies with active careers pages
weak_signals           → company pain points from reviews
individual_issues      → freelance contract opportunities
matches                → AI-scored opportunity matches
pitches                → generated pitch text
applications           → application tracker
application_status_history → full audit trail of status changes
email_templates        → reusable pitch templates
bulk_apply_jobs        → bulk email send jobs
bulk_apply_emails      → individual emails in a bulk job
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account
- Grok API keys (x6 recommended)
- Apify account (free tier)
- ProductHunt developer token

### Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Grok (6-key rotation)
GROK_API_KEY_1=
GROK_API_KEY_2=
GROK_API_KEY_3=
GROK_API_KEY_4=
GROK_API_KEY_5=
GROK_API_KEY_6=

# Scrapers
APIFY_API_TOKEN=
PRODUCTHUNT_API_TOKEN=

# Email (optional — mock mode works without this)
GMAIL_API_KEY=

# Development
USE_MOCK_SCRAPERS=true
```

### Setup

```bash
# Install dependencies
npm install

# Run database migrations
# Copy and run the SQL from the schema file in your Supabase SQL editor

# Seed job dataset
npm run seed:jobs

# Start dev server
npm run dev
```

### Seeding Jobs

Place your job JSON files in a folder and update the path in `scripts/seed-jobs.ts`:

```bash
npm run seed:jobs
```

Files should follow the format: `jobs_{category}.json`
e.g. `jobs_product.json`, `jobs_sales.json`, `jobs_engineering.json`

---

## Demo Flow

1. Go to `/onboarding`
2. Enter your name, bio, and 2-3 project descriptions
3. Click **Analyze My Profile**
4. Watch the 3-stage intelligence scan run live
5. Land on `/dashboard` — see real stats and skill categories
6. Go to `/pitch` — see match cards with scores and source tags
7. Click any card to see the full detail popup
8. Click **Generate Pitch** — see a personalized pitch appear
9. Click **⚡ Bulk Apply to All Hiring Opportunities**
10. Watch the progress panel as applications go out in real time

---

## Development vs Demo Mode

| Flag | Effect |
|---|---|
| `USE_MOCK_SCRAPERS=true` | Scrapers return pre-seeded real data instantly. Free, unlimited runs. Use during development. |
| `USE_MOCK_SCRAPERS=false` | Scrapers hit live APIs (Apify, Reddit, ProductHunt). Use once before demo to populate DB with fresh data. |
| `GMAIL_API_KEY` not set | Bulk apply runs in mock mode. Emails are simulated, all other logic is real. Yellow banner shown in UI. |
| `GMAIL_API_KEY` set | Real emails sent via Gmail API. Banner disappears. |

---

## AI Matching Engine

The matcher does not do keyword overlap. It reasons over evidence:

```
Given this candidate's actual project history:
  [project descriptions + outcomes]

Can they realistically solve this specific problem:
  [weak signal / job description / individual issue]

Returns:
  match_score: 0-100
  capability_verdict: strong | partial | weak | no_match
  reasoning: why they can/can't (references actual work)
  gaps: what's missing
  pitch_angle: strongest honest framing
```

Matches below 50 are discarded. `no_match` verdicts are hard-blocked. Only genuine capability matches surface to the user.

---

## Roadmap

- [ ] Real-time careers page scraper with change detection
- [ ] Gmail OAuth integration (currently key-based)
- [ ] Follow-up reminder system
- [ ] LinkedIn integration for profile import
- [ ] Webhook notifications for new matches
- [ ] Multi-user team accounts

---

## Built With

This project was built at a hackathon using:
- [Next.js](https://nextjs.org)
- [Supabase](https://supabase.com)
- [Grok AI](https://x.ai)
- [Apify](https://apify.com)
- [ProductHunt API](https://api.producthunt.com/v2/docs)
- [shadcn/ui](https://ui.shadcn.com)
- [Tailwind CSS](https://tailwindcss.com)

---

*Built at a hackathon. Probably works.*