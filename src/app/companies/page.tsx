"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

const candidates = [
  { handle: "priya_builds", name: "Priya S.", skills: ["Rust", "WASM", "Infra"], score: 97, activity: [3, 8, 5, 9, 7, 6, 4, 8, 9, 7, 10, 6] },
  { handle: "devraj_g", name: "Dev R.", skills: ["TypeScript", "Next.js", "PostgreSQL"], score: 91, activity: [5, 4, 8, 6, 9, 7, 5, 8, 6, 9, 7, 8] },
  { handle: "nico_oss", name: "Nico M.", skills: ["Go", "Kubernetes", "gRPC"], score: 88, activity: [6, 7, 4, 8, 5, 9, 6, 7, 8, 5, 6, 9] },
  { handle: "xena_core", name: "Xena K.", skills: ["Python", "ML Infra", "PyTorch"], score: 83, activity: [4, 6, 5, 7, 8, 4, 6, 5, 7, 8, 6, 7] },
  { handle: "ben_dist", name: "Ben T.", skills: ["Elixir", "Phoenix", "Redis"], score: 77, activity: [7, 5, 6, 4, 7, 8, 5, 6, 9, 4, 7, 5] },
];

const contributions = [
  { repo: "wasmtime", stars: "12.4k", language: "Rust", prs: 14 },
  { repo: "deno", stars: "93.1k", language: "Rust / TS", prs: 6 },
  { repo: "edge-runtime", stars: "3.2k", language: "Rust", prs: 9 },
];

const skillFilters = ["All", "Rust", "TypeScript", "Go", "Python", "ML/AI", "DevOps"];

export default function CompanyDashboard() {
  const [selected, setSelected] = useState(0);
  const [activeSkill, setActiveSkill] = useState("All");

  const c = candidates[selected];

  return (
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <Nav />

      {/* Hero bar */}
      <section style={{ paddingTop: 100, paddingBottom: "3rem", paddingLeft: "1.5rem", paddingRight: "1.5rem", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="section-label" style={{ marginBottom: "1rem" }}>// company_dashboard</p>
          <h1 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2.5rem,6vw,5rem)", textTransform: "uppercase", color: "var(--ink)", letterSpacing: "-0.02em", lineHeight: 0.95, marginBottom: "1rem" }}>
            TALENT THAT<br />
            <span style={{ WebkitTextStroke: "2px var(--indigo)", color: "transparent" }}>NEVER APPLIED.</span>
          </h1>
          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.8rem", color: "var(--muted)" }}>
            engineers who match your stack, found in the open.
          </p>
        </div>
      </section>

      <section style={{ padding: "2.5rem 1.5rem" }}>
        <div className="max-w-7xl mx-auto">
          {/* Filter bar */}
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2rem", alignItems: "center" }}>
            <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.2em", marginRight: "0.5rem" }}>Filter:</span>
            {skillFilters.map((f) => (
              <button key={f} onClick={() => setActiveSkill(f)} className={activeSkill === f ? "tag-active" : "tag"} style={{ cursor: "pointer", background: "none" }}>
                {f}
              </button>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "auto" }}>
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)" }}>MIN SCORE</span>
              <input type="range" min={60} max={100} defaultValue={75} style={{ width: 100, accentColor: "var(--indigo)" }} />
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--indigo)", fontWeight: 700 }}>75%</span>
            </div>
          </div>

          {/* Two-column layout */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "2rem" }}>

            {/* Left — Candidate list */}
            <div>
              <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--muted)", marginBottom: "1rem" }}>
                {candidates.length} candidates matched
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {candidates.map((cand, i) => (
                  <div
                    key={cand.handle}
                    onClick={() => setSelected(i)}
                    style={{ padding: "1rem 1.25rem", background: "var(--surface)", border: `1px solid ${i === selected ? "var(--indigo)" : "var(--border)"}`, borderLeft: `3px solid ${i === selected ? "var(--indigo)" : "var(--border)"}`, cursor: "pointer", transition: "all 0.15s" }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                      <div>
                        <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "0.9rem", color: "var(--ink)", marginBottom: "0.2rem" }}>{cand.name}</p>
                        <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)", marginBottom: "0.5rem" }}>@{cand.handle}</p>
                        <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                          {cand.skills.map((s) => <span key={s} className="tag" style={{ fontSize: "0.5rem" }}>{s}</span>)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.5rem", color: "var(--indigo)", display: "block" }}>{cand.score}%</span>
                        {/* Sparkline */}
                        <svg width={60} height={20} style={{ display: "block", marginLeft: "auto" }}>
                          {cand.activity.map((v, idx) => (
                            <rect key={idx} x={idx * 5} y={20 - v * 2} width={4} height={v * 2} fill={i === selected ? "var(--indigo)" : "var(--border)"} />
                          ))}
                        </svg>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Expanded talent brief */}
            <div>
              <div className="card-dark" style={{ borderLeft: "3px solid var(--indigo)" }}>
                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ width: 52, height: 52, background: "rgba(var(--indigo-rgb),0.2)", border: "2px solid var(--indigo)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-syne)", fontWeight: 900, fontSize: "1.25rem", color: "var(--indigo)" }}>
                    {c.name.charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.1rem", color: "var(--ink)" }}>{c.name}</p>
                    <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--indigo)" }}>@{c.handle} — Match: {c.score}%</p>
                  </div>
                  <div style={{ marginLeft: "auto", textAlign: "right" }}>
                    <div className="live-dot" style={{ marginLeft: "auto", marginBottom: "0.25rem" }} />
                    <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--acid)" }}>ACTIVE</span>
                  </div>
                </div>

                {/* AI one-liner */}
                <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.8rem", color: "var(--indigo)", fontStyle: "italic", marginBottom: "1.5rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border)" }}>
                  &quot;Rare combination of low-level systems thinking and open-source credibility — actively pushing the edge runtime ecosystem forward without looking for a job.&quot;
                </p>

                {/* Open Source Contributions */}
                <div style={{ marginBottom: "1.5rem" }}>
                  <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.25em", color: "var(--muted)", marginBottom: "0.75rem" }}>OPEN SOURCE CONTRIBUTIONS</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {contributions.map((repo) => (
                      <div key={repo.repo} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.625rem 0.875rem", background: "var(--bg)", border: "1px solid var(--border)" }}>
                        <div>
                          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontWeight: 700, fontSize: "0.75rem", color: "var(--ink)" }}>{repo.repo}</p>
                          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--muted)" }}>{repo.prs} PRs merged</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span className="tag-active" style={{ fontSize: "0.5rem", display: "block", marginBottom: "0.2rem" }}>{repo.language}</span>
                          <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--muted)", display: "flex", alignItems: "center", gap: "0.2rem" }}><Star size={9} fill="currentColor" strokeWidth={1} /> {repo.stars}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PR Activity */}
                <div style={{ marginBottom: "1.5rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border)" }}>
                  <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.25em", color: "var(--muted)", marginBottom: "0.625rem" }}>PR ACTIVITY SUMMARY</p>
                  <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.7rem", color: "var(--muted)", lineHeight: 1.7 }}>
                    29 PRs merged across 3 major runtimes in the last 6 months. Focus areas: memory layout optimization, WASM host binding ergonomics, and CI performance tooling. Average review cycle: 2.3 days.
                  </p>
                </div>

                {/* Technical writing sample */}
                <div style={{ marginBottom: "1.5rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border)" }}>
                  <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.25em", color: "var(--muted)", marginBottom: "0.625rem" }}>TECHNICAL WRITING SAMPLE</p>
                  <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.7, fontStyle: "italic", borderLeft: "2px solid var(--indigo)", paddingLeft: "0.75rem" }}>
                    &quot;The serialization boundary between host and guest in WASM is where most latency hides. Most teams reach for protobuf. We tried a zero-copy shared memory region with a ring buffer — 4x faster for our workload...&quot;
                  </p>
                </div>

                {/* Reach Out */}
                <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                  Reach Out via SoloStack →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
