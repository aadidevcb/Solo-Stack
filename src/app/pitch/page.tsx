"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getStoredCustomerId, setCustomerId as storeCustomerId } from "@/lib/customer";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { Zap, Sparkles, Send, AlertTriangle, Check, X } from "lucide-react";

type Opportunity = {
  id: string;
  company_name?: string;
  job_title?: string;
  review_text?: string;
  username?: string;
  post_text?: string;
  description?: string;
  pain_category?: string;
  trigger_category?: string;
  platform?: string;
  source_url?: string;
  is_real?: boolean;
  raw_text?: string;
  source?: "ai_generated" | "scraped" | "careers_page";
  created_at: string;
};

type MatchWithOpportunity = {
  id: string;
  customer_id: string | null;
  opportunity_type: "job" | "contract";
  job_listing_id: string | null;
  weak_signal_id: string | null;
  individual_issue_id: string | null;
  match_score: number | null;
  capability_verdict: string | null;
  reasoning: string | null;
  gaps: string[] | null;
  pitch_angle: string | null;
  created_at: string;
  opportunity: Opportunity | null;
};

type GeneratedPitch = {
  pitch_id: string;
  pitch_text: string;
};

function getOpportunityName(match: MatchWithOpportunity): string {
  if (!match.opportunity) return "Unknown";
  if (match.job_listing_id) return match.opportunity.company_name ?? "Unknown Company";
  if (match.weak_signal_id) return match.opportunity.company_name ?? "Unknown Company";
  return match.opportunity.username ?? "Unknown Person";
}

function getOpportunitySubtitle(match: MatchWithOpportunity): string {
  if (!match.opportunity) return "";
  if (match.job_listing_id) return match.opportunity.job_title ?? "";
  if (match.weak_signal_id) return match.opportunity.pain_category ?? "";
  return "Individual Issue";
}

function getProblemText(match: MatchWithOpportunity): string {
  if (!match.opportunity) return "";
  if (match.job_listing_id) return match.opportunity.description ?? "";
  if (match.weak_signal_id) return match.opportunity.review_text ?? "";
  return match.opportunity.post_text ?? "";
}

/* ── Detail Modal ── */
function DetailModal({
  match,
  onClose,
  pitchExists,
  onGenerate,
  generating,
}: {
  match: MatchWithOpportunity;
  onClose: () => void;
  pitchExists: boolean;
  onGenerate: () => void;
  generating: boolean;
}) {
  const score = match.match_score ?? 0;
  const scoreColor = score >= 75 ? "#4ade80" : score >= 50 ? "#fbbf24" : "orange";
  const verdictColor =
    match.capability_verdict === "strong"
      ? "#4ade80"
      : match.capability_verdict === "partial"
        ? "#fbbf24"
        : "#fb923c";
  const typeBadgeColor = match.opportunity_type === "job" ? "var(--indigo)" : "var(--cyan)";

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          maxWidth: 600,
          width: "100%",
          maxHeight: "85vh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* ── SECTION 1: Header ── */}
        <div style={{ padding: "1.5rem 1.5rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.2rem", color: "var(--ink)", marginBottom: "0.4rem" }}>
              {getOpportunityName(match)}
            </p>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.1em", color: typeBadgeColor, background: "rgba(0,0,0,0.3)", padding: "0.2rem 0.5rem", border: `1px solid ${typeBadgeColor}` }}>
                {match.opportunity_type}
              </span>
              {match.job_listing_id && match.opportunity?.job_title && (
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)" }}>
                  {match.opportunity.job_title}
                </span>
              )}
              {match.opportunity_type === "job" && (
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.08em", padding: "0.15rem 0.4rem", border: `1px solid ${match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? "rgba(74,222,128,0.4)" : "rgba(168,85,247,0.4)"}`, color: match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? "#4ade80" : "#a855f7", display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                  {match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? <><Zap size={9} /> Hiring</> : <><Sparkles size={9} /> AI Discovered</>}
                </span>
              )}
              {match.weak_signal_id && match.opportunity?.platform && (
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)", background: "rgba(255,255,255,0.05)", padding: "0.15rem 0.4rem", border: "1px solid var(--border)" }}>
                  {match.opportunity.platform}
                </span>
              )}
              {match.individual_issue_id && match.opportunity?.username && (
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)" }}>
                  @{match.opportunity.username}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.3rem", flexShrink: 0 }}>
            <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.75rem", color: scoreColor, lineHeight: 1 }}>
              {score}<span style={{ fontSize: "0.9rem" }}>%</span>
            </span>
            <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.1em", color: verdictColor, background: "rgba(0,0,0,0.3)", padding: "0.15rem 0.4rem", border: `1px solid ${verdictColor}` }}>
              {match.capability_verdict}
            </span>
          </div>
        </div>

        {/* ── SECTION 2: Divider ── */}
        <div style={{ height: 1, background: "var(--border)", margin: "0 1.5rem" }} />

        {/* ── SECTION 3: Info blocks ── */}
        <div style={{ padding: "1.25rem 1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Block 1: The Problem */}
          <div>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--muted)", marginBottom: "0.5rem" }}>
              THEIR PROBLEM
            </p>
            <div style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "0.875rem", borderRadius: "2px" }}>
              <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "rgba(255,255,255,0.75)", lineHeight: 1.6 }}>
                {getProblemText(match)}
              </p>
            </div>
            {match.opportunity?.source_url && (
              <a
                href={match.opportunity.source_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--indigo)", marginTop: "0.4rem", display: "inline-block", textDecoration: "none" }}
              >
                View original source ↗
              </a>
            )}
          </div>

          {/* Block 2: Why You */}
          <div>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--muted)", marginBottom: "0.5rem" }}>
              WHY YOU FIT
            </p>
            <div style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "0.875rem", borderRadius: "2px" }}>
              <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "rgba(255,255,255,0.75)", lineHeight: 1.6 }}>
                {match.reasoning}
              </p>
            </div>
            {match.gaps && match.gaps.length > 0 && (
              <div style={{ marginTop: "0.5rem" }}>
                <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", color: "#fb923c", marginBottom: "0.35rem" }}>
                  Gaps to be aware of:
                </p>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  {match.gaps.map((gap, i) => (
                    <span key={i} style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "#fb923c", padding: "0.15rem 0.4rem", border: "1px solid #fb923c", background: "rgba(251,146,60,0.08)" }}>
                      {gap}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Block 3: Pitch Angle */}
          <div>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--muted)", marginBottom: "0.5rem" }}>
              PITCH ANGLE
            </p>
            <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderLeft: "4px solid var(--indigo)", padding: "0.875rem", borderRadius: "2px" }}>
              <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "rgba(255,255,255,0.75)", lineHeight: 1.6, fontStyle: "italic" }}>
                {match.pitch_angle}
              </p>
            </div>
          </div>
        </div>

        {/* ── SECTION 4: Action buttons ── */}
        <div style={{ padding: "1rem 1.5rem 1.5rem", display: "flex", justifyContent: "space-between", gap: "0.75rem", borderTop: "1px solid var(--border)" }}>
          <button onClick={onClose} className="btn-ghost" style={{ flex: 1, padding: "0.625rem 1rem", fontSize: "0.7rem" }}>
            CLOSE
          </button>
          {pitchExists ? (
            <p style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "#4ade80" }}>
              Pitch already generated — view below card
            </p>
          ) : (
            <button
              onClick={onGenerate}
              disabled={generating}
              className="btn-primary"
              style={{ flex: 1, padding: "0.625rem 1rem", fontSize: "0.7rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
            >
              {generating ? (
                <>
                  <span style={{ display: "inline-block", width: 12, height: 12, border: "2px solid white", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                  GENERATING...
                </>
              ) : (
                "GENERATE PITCH"
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Match Card ── */
function MatchCard({
  match,
  onCardClick,
  pitch,
  onPitchGenerated,
}: {
  match: MatchWithOpportunity;
  onCardClick: () => void;
  pitch: GeneratedPitch | null;
  onPitchGenerated: (p: GeneratedPitch) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const score = match.match_score ?? 0;
  const scoreColor = score >= 75 ? "var(--acid)" : "orange";
  const typeBadgeColor = match.opportunity_type === "job" ? "var(--indigo)" : "var(--cyan)";

  async function handleGenerate(e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setGenerating(true);
    try {
      const res = await fetch("/api/pitches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ match_id: match.id }),
      });
      const data = (await res.json()) as GeneratedPitch;
      onPitchGenerated(data);
    } catch (err) {
      console.error("pitch generation error:", err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopy() {
    if (!pitch) return;
    await navigator.clipboard.writeText(pitch.pitch_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleMarkSent() {
    if (!pitch) return;
    try {
      await fetch(`/api/pitches/${pitch.pitch_id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "sent" }),
      });
      setSent(true);
    } catch (err) {
      console.error("mark sent error:", err);
    }
  }

  return (
    <div
      onClick={onCardClick}
      style={{ background: "var(--surface)", border: "1px solid var(--border)", display: "flex", flexDirection: "column", cursor: "pointer", transition: "border-color 0.2s" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
    >
      <div style={{ padding: "1.25rem", borderBottom: pitch ? "1px solid var(--border)" : undefined }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem", gap: "0.5rem" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "0.95rem", color: "var(--ink)", marginBottom: "0.2rem" }}>
              {getOpportunityName(match)}
            </p>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
              {getOpportunitySubtitle(match)}
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem", flexShrink: 0 }}>
            <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontWeight: 700, fontSize: "0.65rem", color: scoreColor, background: "rgba(var(--acid-rgb, 200,255,0),0.1)", padding: "0.2rem 0.5rem", border: `1px solid ${scoreColor}` }}>
              {score}%
            </span>
            <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.1em", color: typeBadgeColor, background: "rgba(0,0,0,0.2)", padding: "0.2rem 0.5rem", border: `1px solid ${typeBadgeColor}` }}>
              {match.opportunity_type}
            </span>
            {match.opportunity_type === "job" && (
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.5rem", textTransform: "uppercase", letterSpacing: "0.08em", padding: "0.15rem 0.4rem", border: `1px solid ${match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? "rgba(74,222,128,0.4)" : "rgba(168,85,247,0.4)"}`, color: match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? "#4ade80" : "#a855f7", display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                {match.opportunity?.source === "scraped" || match.opportunity?.source === "careers_page" ? <><Zap size={9} /> Hiring</> : <><Sparkles size={9} /> AI Discovered</>}
              </span>
            )}
          </div>
        </div>

        {/* Reasoning */}
        {match.reasoning && (
          <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "var(--ink)", lineHeight: 1.5, marginBottom: "0.625rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {match.reasoning}
          </p>
        )}

        {/* Pitch angle */}
        {match.pitch_angle && (
          <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.7rem", color: "var(--muted)", lineHeight: 1.4, marginBottom: "1rem", fontStyle: "italic" }}>
            {match.pitch_angle}
          </p>
        )}

        {/* Generate button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleGenerate();
          }}
          disabled={generating || !!pitch}
          className="btn-primary"
          style={{ width: "100%", padding: "0.625rem 1rem", fontSize: "0.7rem", opacity: pitch ? 0.5 : 1, cursor: pitch ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
        >
          {generating ? (
            <>
              <span style={{ display: "inline-block", width: 12, height: 12, border: "2px solid white", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              GENERATING...
            </>
          ) : pitch ? "PITCH GENERATED" : "GENERATE PITCH"}
        </button>
      </div>

      {/* Generated pitch */}
      {pitch && (
        <div style={{ padding: "1.25rem" }} onClick={(e) => e.stopPropagation()}>
          <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--indigo)", marginBottom: "0.75rem" }}>
            // generated_pitch
          </p>
          <div style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "1rem", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.72rem", lineHeight: 1.8, color: "var(--ink)", whiteSpace: "pre-wrap", marginBottom: "0.75rem" }}>
            {pitch.pitch_text}
          </div>
          <div style={{ display: "flex", gap: "0.625rem" }}>
            <button onClick={handleCopy} className="btn-ghost" style={{ flex: 1, padding: "0.5rem 1rem", fontSize: "0.65rem" }}>
              {copied ? "COPIED!" : "COPY PITCH"}
            </button>
            <button onClick={handleMarkSent} disabled={sent} className="btn-primary" style={{ flex: 1, padding: "0.5rem 1rem", fontSize: "0.65rem", opacity: sent ? 0.6 : 1, cursor: sent ? "default" : "pointer" }}>
              {sent ? "SENT ✓" : "MARK AS SENT"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Page ── */
function PitchPageInner() {
  const searchParams = useSearchParams();
  const paramId = searchParams.get("customer_id");
  const customer_id = paramId || getStoredCustomerId();

  const [matches, setMatches] = useState<MatchWithOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<MatchWithOpportunity | null>(null);
  const [pitches, setPitches] = useState<Record<string, GeneratedPitch>>({});
  const [modalGenerating, setModalGenerating] = useState(false);
  const [isMock, setIsMock] = useState(false);
  const [bulkApplying, setBulkApplying] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [bulkResults, setBulkResults] = useState<{ company_name: string; job_title: string; status: "sent" | "failed" | "pending"; email_sent_to: string }[] | null>(null);
  const [bulkSummary, setBulkSummary] = useState<{ sent: number; failed: number; is_mock: boolean } | null>(null);

  useEffect(() => {
    if (!customer_id) {
      setLoading(false);
      return;
    }
    storeCustomerId(customer_id);

    fetch("/api/bulk-apply/status")
      .then((r) => r.json())
      .then((d: { is_mock: boolean }) => setIsMock(d.is_mock))
      .catch(() => setIsMock(true));

    fetch(`/api/pitches/generate?customer_id=${customer_id}`)
      .then((r) => r.json())
      .then((data: { matches: MatchWithOpportunity[] }) => {
        setMatches(data.matches ?? []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [customer_id]);

  async function handleModalGenerate() {
    if (!selectedMatch) return;
    setModalGenerating(true);
    try {
      const res = await fetch("/api/pitches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ match_id: selectedMatch.id }),
      });
      const data = (await res.json()) as GeneratedPitch;
      setPitches((prev) => ({ ...prev, [selectedMatch.id]: data }));
      setSelectedMatch(null);
    } catch (err) {
      console.error("pitch generation error:", err);
    } finally {
      setModalGenerating(false);
    }
  }

  if (!customer_id) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "1rem" }}>
        <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.5rem", color: "var(--ink)" }}>No profile found.</p>
        <a href="/onboarding" className="btn-primary" style={{ padding: "0.75rem 1.5rem", fontSize: "0.8rem" }}>
          GO TO ONBOARDING →
        </a>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "0.75rem" }}>
        <span style={{ display: "inline-block", width: 20, height: 20, border: "2px solid var(--indigo)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.8rem", color: "var(--muted)" }}>Loading matches...</span>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "1rem" }}>
        <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.25rem", color: "var(--ink)" }}>No matches found.</p>
        <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.8rem", color: "var(--muted)" }}>Run /api/match first to generate matches for your profile.</p>
      </div>
    );
  }

  return (
    <>
      <section style={{ paddingTop: 100, paddingBottom: "3rem", paddingLeft: "2.5rem", paddingRight: "2.5rem", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <div>
          <p className="section-label" style={{ marginBottom: "1rem" }}>// pitch_generator</p>
          <h1 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(2rem,4vw,3.5rem)", textTransform: "uppercase", color: "var(--ink)", letterSpacing: "-0.02em" }}>
            YOUR MATCHES.
          </h1>
          <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.85rem", color: "var(--muted)", marginTop: "0.75rem" }}>
            {matches.length} opportunities scored and ranked for your profile.
          </p>
        </div>
      </section>

      {/* ── Bulk Apply Section ── */}
      {(() => {
        const hiringMatches = matches.filter(
          (m) =>
            m.opportunity_type === "job" &&
            (m.opportunity?.source === "scraped" || m.opportunity?.source === "careers_page")
        );
        if (hiringMatches.length === 0) return null;

        async function handleBulkApply() {
          setShowConfirm(false);
          setBulkApplying(true);
          setBulkResults(
            hiringMatches.map((m) => ({
              company_name: m.opportunity?.company_name ?? "Unknown",
              job_title: m.opportunity?.job_title ?? "",
              status: "pending" as const,
              email_sent_to: "",
            }))
          );
          setBulkSummary(null);

          try {
            const res = await fetch("/api/bulk-apply", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                customer_id,
                match_ids: hiringMatches.map((m) => m.id),
              }),
            });
            const data = await res.json();
            if (data.results) {
              setBulkResults(data.results);
            }
            setBulkSummary({
              sent: data.sent ?? 0,
              failed: data.failed ?? 0,
              is_mock: data.is_mock ?? true,
            });
          } catch {
            setBulkSummary({ sent: 0, failed: 0, is_mock: true });
          } finally {
            setBulkApplying(false);
          }
        }

        return (
          <section style={{ padding: "0 2.5rem" }}>
            {isMock && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1rem", background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)", marginBottom: "0.75rem" }}>
                <AlertTriangle size={14} color="#f59e0b" />
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "#f59e0b" }}>
                  Demo mode: Emails are simulated. Add GMAIL_API_KEY to send real emails.
                </span>
              </div>
            )}

            <button
              onClick={() => setShowConfirm(true)}
              disabled={bulkApplying}
              className="btn-primary"
              style={{ width: "100%", padding: "0.875rem 1rem", fontSize: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginBottom: "0.4rem" }}
            >
              <Send size={14} />
              BULK APPLY TO ALL HIRING OPPORTUNITIES ({hiringMatches.length})
            </button>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--muted)", textAlign: "center", marginBottom: "1rem" }}>
              Sends AI-generated application emails to all real hiring companies
            </p>

            {/* Confirmation overlay */}
            {showConfirm && (
              <div onClick={() => setShowConfirm(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
                <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--surface)", border: "1px solid var(--border)", maxWidth: 440, width: "100%", padding: "1.5rem" }}>
                  <p style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.1rem", color: "var(--ink)", marginBottom: "0.6rem" }}>
                    Apply to {hiringMatches.length} companies?
                  </p>
                  <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.5, marginBottom: "1.25rem" }}>
                    We will generate a personalized application email for each company and send it from your account. This cannot be undone.
                  </p>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button onClick={() => setShowConfirm(false)} className="btn-ghost" style={{ flex: 1, padding: "0.625rem 1rem", fontSize: "0.7rem" }}>CANCEL</button>
                    <button onClick={handleBulkApply} className="btn-primary" style={{ flex: 1, padding: "0.625rem 1rem", fontSize: "0.7rem" }}>APPLY TO ALL</button>
                  </div>
                </div>
              </div>
            )}

            {/* Progress panel */}
            {bulkResults && (
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "1.25rem", marginBottom: "1.5rem" }}>
                <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "0.9rem", color: "var(--ink)", marginBottom: "0.75rem" }}>
                  {bulkApplying ? "Sending applications..." : "Applications complete"}
                </p>

                {/* Progress bar */}
                {(() => {
                  const done = bulkResults.filter((r) => r.status !== "pending").length;
                  const pct = bulkResults.length > 0 ? Math.round((done / bulkResults.length) * 100) : 0;
                  return (
                    <div style={{ height: 4, background: "var(--border)", borderRadius: 2, marginBottom: "1rem", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: "var(--indigo)", borderRadius: 2, transition: "width 0.3s" }} />
                    </div>
                  );
                })()}

                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.75rem" }}>
                  {bulkResults.map((r, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.4rem 0.5rem", background: "var(--bg)", border: "1px solid var(--border)" }}>
                      <div>
                        <span style={{ fontFamily: "var(--font-inter)", fontSize: "0.7rem", color: "var(--ink)", fontWeight: 600 }}>{r.company_name}</span>
                        {r.job_title && <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--muted)", marginLeft: "0.5rem" }}>{r.job_title}</span>}
                      </div>
                      {r.status === "pending" ? (
                        <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "var(--muted)" }}>Pending...</span>
                      ) : r.status === "sent" ? (
                        <span style={{ display: "flex", alignItems: "center", gap: "0.2rem", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "#4ade80" }}><Check size={10} /> Sent</span>
                      ) : (
                        <span style={{ display: "flex", alignItems: "center", gap: "0.2rem", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "#ef4444" }}><X size={10} /> Failed</span>
                      )}
                    </div>
                  ))}
                </div>

                {bulkSummary && (
                  <div>
                    <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.65rem", color: "#4ade80" }}>
                      {bulkSummary.sent} applications sent successfully
                    </p>
                    {bulkSummary.is_mock && (
                      <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", color: "#f59e0b", marginTop: "0.25rem" }}>
                        Demo mode — add GMAIL_API_KEY to send real emails
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })()}

      <section style={{ padding: "2.5rem 2.5rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
          {matches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onCardClick={() => setSelectedMatch(match)}
              pitch={pitches[match.id] ?? null}
              onPitchGenerated={(p) => setPitches((prev) => ({ ...prev, [match.id]: p }))}
            />
          ))}
        </div>
      </section>

      {/* ── Detail Modal ── */}
      {selectedMatch && (
        <DetailModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          pitchExists={!!pitches[selectedMatch.id]}
          onGenerate={handleModalGenerate}
          generating={modalGenerating}
        />
      )}
    </>
  );
}

export default function PitchPage() {
  return (
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <Nav />
      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
          <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.8rem", color: "var(--muted)" }}>Loading...</span>
        </div>
      }>
        <PitchPageInner />
      </Suspense>
      <Footer />
    </main>
  );
}
