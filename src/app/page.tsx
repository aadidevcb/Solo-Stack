"use client";
import React, { useRef, useState, useEffect } from "react";
import Nav from "@/components/Nav";
import { Search, Cpu, AlertTriangle, Target, PenLine } from "lucide-react";
import Footer from "@/components/Footer";
import Link from "next/link";
import PipelineVisualizer from "@/components/PipelineVisualizer";
import type { PipelineNode, EvidenceCard } from "@/components/PipelineVisualizer";

const marqueeItems = [
  "REAL TIME JOB DETECTION",
  "SIGNAL SCORE",
  "COLD PITCH GENERATOR",
  "PASSIVE TALENT DISCOVERY",
  "GITHUB INTELLIGENCE",
  "LIVE ALERTS",
  "CAREER TRAJECTORY",
  "COMMIT CONSISTENCY",
];

const pipelineNodes: PipelineNode[] = [
  { icon: Search, label: "Fetching Page" },
  { icon: Cpu, label: "Analyzing Content" },
  { icon: AlertTriangle, label: "Finding Gaps" },
  { icon: Target, label: "Matching Skillset" },
  { icon: PenLine, label: "Generating Pitch" },
];

const evidenceCards: EvidenceCard[] = [
  { gap: "No AI/ML mention in JD", quote: '"We ship production systems daily — no time to babysit models."', confidence: 91, color: "var(--indigo)" },
  { gap: "Missing distributed systems depth", quote: '"Scale is the problem. The rest is just execution."', confidence: 84, color: "var(--cyan)" },
  { gap: "Cultural emphasis on velocity", quote: '"We move fast. Engineers own their roadmap."', confidence: 78, color: "var(--acid)" },
];

const jobCards = [
  { company: "Vercel", role: "Staff Systems Engineer", ago: "12 seconds ago" },
  { company: "Linear", role: "Senior Backend Engineer", ago: "43 seconds ago" },
  { company: "Turso", role: "Distributed Systems Engineer", ago: "2 minutes ago" },
];

const candidates = [
  { handle: "priya_builds", skills: ["Rust", "WASM", "Infra"], score: 97 },
  { handle: "devraj_g", skills: ["TypeScript", "Next.js", "PostgreSQL"], score: 91 },
  { handle: "nico_oss", skills: ["Go", "Kubernetes", "gRPC"], score: 88 },
  { handle: "xena_core", skills: ["Python", "ML Infra", "PyTorch"], score: 83 },
];

export default function LandingPage() {
  const pipelineRef = useRef<HTMLElement>(null);
  const [pipelineTriggered, setPipelineTriggered] = useState(false);

  useEffect(() => {
    const el = pipelineRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setPipelineTriggered(true); },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <Nav />

      {/* ─── HERO ─── */}
      <section className="particle-bg dot-grid" style={{ paddingTop: 140, paddingBottom: 100, paddingLeft: "1.5rem", paddingRight: "1.5rem", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(var(--indigo-rgb),0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(var(--indigo-rgb),0.03) 1px,transparent 1px)", backgroundSize: "80px 80px", pointerEvents: "none" }} />
        <div className="max-w-7xl mx-auto" style={{ position: "relative", zIndex: 1 }}>
          <p className="section-label" style={{ marginBottom: "1.5rem" }}>// career_intelligence_platform v1.0</p>
          <h1 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(3.5rem,9vw,8rem)", lineHeight: 0.9, letterSpacing: "-0.02em", textTransform: "uppercase", color: "var(--ink)", marginBottom: "2rem" }}>
            FIND THE JOB<br />
            <span style={{ WebkitTextStroke: "2px var(--indigo)", color: "transparent" }}>BEFORE IT EXISTS.</span>
          </h1>
          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.9rem", color: "var(--muted)", maxWidth: 480, lineHeight: 1.7, marginBottom: "2.5rem" }}>
            {"> "} SoloStack monitors the open web — blog posts, changelogs, product launches — and surfaces roles before they go live. Then writes your cold pitch.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/onboarding" className="btn-primary">Get Started</Link>
            <Link href="/pitch" className="btn-ghost">View Matches</Link>
          </div>
          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--border)", marginTop: "1.5rem", letterSpacing: "0.1em" }}>NO CREDIT CARD. PROBABLY WORKS.</p>
        </div>
      </section>

      {/* ─── MARQUEE ─── */}
      <div style={{ width: "100%", background: "var(--indigo)", overflow: "hidden", padding: "0.75rem 0" }}>
        <div className="animate-marquee" style={{ display: "flex", width: "max-content" }}>
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--bg)", whiteSpace: "nowrap", padding: "0 2.5rem" }}>
              {item}<span style={{ marginLeft: "2.5rem", opacity: 0.4 }}>—</span>
            </span>
          ))}
        </div>
      </div>

      {/* ─── PIPELINE ─── */}
      <section ref={pipelineRef} className="dark-inset" style={{ padding: "6rem 1.5rem" }}>
        <div className="max-w-7xl mx-auto">
          <p className="section-label">// pipeline_demo</p>
          <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2.5rem,5vw,4.5rem)", textTransform: "uppercase", color: "var(--ink)", marginBottom: "3rem", letterSpacing: "-0.02em" }}>WATCH IT WORK.</h2>
          <div style={{ display: "flex", marginBottom: "3rem", maxWidth: 700 }}>
            <input type="text" placeholder="paste any blog post, product page, or newsletter URL" style={{ flex: 1, background: "var(--surface)", border: "1px solid var(--border)", borderRight: "none", color: "var(--ink)", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.8rem", padding: "0.875rem 1rem", outline: "none" }} />
            <button className="btn-primary" style={{ whiteSpace: "nowrap" }}>Analyze →</button>
          </div>
          <PipelineVisualizer triggered={pipelineTriggered} nodes={pipelineNodes} evidenceCards={evidenceCards} />
        </div>
      </section>

      {/* ─── SIGNAL SCORE ─── */}
      <section style={{ padding: "6rem 1.5rem", background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="section-label">// your_signal_score</p>
          <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2rem,4vw,3.5rem)", textTransform: "uppercase", color: "var(--ink)", marginBottom: "3rem", letterSpacing: "-0.02em" }}>YOUR CAREER SIGNAL.</h2>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "5rem" }}>
            <div style={{ position: "relative", flexShrink: 0 }}>
              <div className="gauge-ring" style={{ width: 200, height: 200, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 160, height: 160, borderRadius: "50%", background: "var(--surface)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "3rem", color: "var(--ink)", lineHeight: 1 }}>84</span>
                  <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.15em" }}>Signal</span>
                </div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 280 }}>
              {[{ label: "Commit Consistency", value: 78, color: "var(--indigo)" }, { label: "Project Quality", value: 91, color: "var(--cyan)" }, { label: "Career Trajectory", value: 84, color: "var(--acid)" }].map((m) => (
                <div key={m.label} style={{ marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.75rem", color: "var(--ink)", textTransform: "uppercase", letterSpacing: "0.1em" }}>{m.label}</span>
                    <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontWeight: 700, fontSize: "0.75rem", color: m.color }}>{m.value}</span>
                  </div>
                  <div style={{ height: 3, background: "var(--border)" }}>
                    <div style={{ height: "100%", width: `${m.value}%`, background: m.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── LIVE JOB FEED ─── */}
      <section style={{ padding: "6rem 1.5rem" }}>
        <div className="max-w-7xl mx-auto">
          <p className="section-label">// live_job_feed</p>
          <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2rem,4vw,3.5rem)", textTransform: "uppercase", color: "var(--ink)", marginBottom: "2rem", letterSpacing: "-0.02em" }}>LIVE ALERTS.</h2>
          <div className="dark-inset" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "0.5rem 1rem", borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--indigo)", textTransform: "uppercase", letterSpacing: "0.1em" }}>job_feed.live</span>
              <div className="live-dot" />
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--acid)", letterSpacing: "0.1em" }}>STREAMING</span>
            </div>
            <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              {jobCards.map((job, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", border: "1px solid var(--border)", background: "var(--bg)", flexWrap: "wrap", gap: "0.75rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.25rem" }}>
                      <div className="live-dot" />
                      <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--acid)", textTransform: "uppercase", letterSpacing: "0.15em" }}>LIVE</span>
                    </div>
                    <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1rem", color: "var(--ink)" }}>{job.role}</p>
                    <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.7rem", color: "var(--indigo)" }}>{job.company}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--muted)" }}>detected {job.ago}</span>
                    <Link href="/pitch" className="btn-primary" style={{ padding: "0.4rem 0.875rem", fontSize: "0.65rem" }}>Pitch →</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOR COMPANIES ─── */}
      <section style={{ padding: "6rem 1.5rem", background: "var(--surface)", borderTop: "1px solid var(--border)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="section-label">// for_companies</p>
          <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2rem,4vw,3.5rem)", textTransform: "uppercase", color: "var(--ink)", marginBottom: "3rem", letterSpacing: "-0.02em" }}>
            TALENT THAT <span style={{ WebkitTextStroke: "2px var(--cyan)", color: "transparent" }}>NEVER APPLIED.</span>
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: "2rem" }}>
            <div>
              <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: "1rem" }}>Matched Candidates</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {candidates.map((c, i) => (
                  <div key={c.handle} className="card-dark" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderLeft: i === 0 ? "3px solid var(--indigo)" : "1px solid var(--border)", cursor: "pointer" }}>
                    <div>
                      <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontWeight: 700, fontSize: "0.85rem", color: "var(--ink)", marginBottom: "0.25rem" }}>@{c.handle}</p>
                      <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
                        {c.skills.map((s) => <span key={s} className="tag" style={{ fontSize: "0.55rem" }}>{s}</span>)}
                      </div>
                    </div>
                    <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.75rem", color: "var(--indigo)" }}>{c.score}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card-dark" style={{ borderLeft: "3px solid var(--indigo)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
                <div style={{ width: 40, height: 40, background: "rgba(var(--indigo-rgb),0.2)", border: "2px solid var(--indigo)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-jetbrains-mono)", fontWeight: 700, fontSize: "0.75rem", color: "var(--indigo)" }}>PB</div>
                <div>
                  <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1rem", color: "var(--ink)" }}>@priya_builds</p>
                  <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "var(--muted)" }}>Match score: 97%</p>
                </div>
              </div>
              <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.8rem", color: "var(--muted)", lineHeight: 1.7, fontStyle: "italic", borderLeft: "2px solid var(--indigo)", paddingLeft: "0.75rem", marginBottom: "1rem" }}>
                &quot;Contributed 14 PRs to wasmtime in 6 months. Has depth in WASM memory models and edge runtime optimization. Not looking for work, but open to the right conversation.&quot;
              </p>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
                {["Rust", "WASM", "Edge Runtime", "Open Source"].map((t) => <span key={t} className="tag-active" style={{ fontSize: "0.55rem" }}>{t}</span>)}
              </div>
              <Link href="/companies" className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>View Full Brief →</Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

