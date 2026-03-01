"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getStoredCustomerId, setCustomerId } from "@/lib/customer";

// ── Types ──────────────────────────────────────────────────────────────────

interface Skill {
  id: string;
  category: string;
  skill_name: string;
  confidence_level: number;
}

interface TopMatch {
  id: string;
  match_score: number;
  pitch_angle: string;
  opportunity_type: string;
  opportunity_title: string;
  opportunity_company: string;
}

interface Application {
  id: string;
  status: string;
  application_type: string;
  created_at: string;
  pitch_id: string | null;
  company: string;
  title: string;
  apply_method?: string | null;
}

interface DashboardData {
  customer: { full_name: string; headline: string };
  skills: Skill[];
  stats: {
    total_matches: number;
    strong_matches: number;
    pitches_sent: number;
  };
  top_matches: TopMatch[];
  applications: Application[];
}

// ── Constants ──────────────────────────────────────────────────────────────

const JOB_STATUSES = ["applied", "interviewing", "offer", "rejected"];
const CONTRACT_STATUSES = ["pitched", "negotiating", "active", "delivered"];

const STATUS_COLOR: Record<string, string> = {
  applied: "#6366f1",
  interviewing: "#06b6d4",
  offer: "#84cc16",
  rejected: "#ef4444",
  pitched: "#6366f1",
  negotiating: "#f59e0b",
  active: "#84cc16",
  delivered: "#06b6d4",
};

// ── Sub-components ─────────────────────────────────────────────────────────

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: "24px 28px",
        flex: 1,
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-jetbrains-mono)",
          fontSize: 36,
          color: "var(--ink)",
          lineHeight: 1,
          marginBottom: 8,
        }}
      >
        {value}
      </div>
      <div style={{ fontFamily: "var(--font-inter)", fontSize: 13, color: "var(--muted)" }}>
        {label}
      </div>
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const bg = score >= 75 ? "#16a34a" : "#ca8a04";
  return (
    <span
      style={{
        background: bg,
        color: "#fff",
        fontFamily: "var(--font-jetbrains-mono)",
        fontSize: 11,
        fontWeight: 700,
        padding: "2px 7px",
        borderRadius: 4,
        flexShrink: 0,
      }}
    >
      {score}
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const isJob = type === "job_listing";
  return (
    <span
      style={{
        background: isJob ? "rgba(99,102,241,0.15)" : "rgba(6,182,212,0.15)",
        color: isJob ? "var(--indigo)" : "var(--cyan)",
        fontFamily: "var(--font-jetbrains-mono)",
        fontSize: 10,
        padding: "2px 7px",
        borderRadius: 4,
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        flexShrink: 0,
      }}
    >
      {isJob ? "JOB" : "CONTRACT"}
    </span>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div
      style={{
        height: 4,
        background: "var(--border)",
        borderRadius: 2,
        overflow: "hidden",
        flexShrink: 0,
        width: 80,
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${value}%`,
          background: "var(--indigo)",
          borderRadius: 2,
        }}
      />
    </div>
  );
}

function KanbanCard({
  app,
  onStatusChange,
}: {
  app: Application;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [updating, setUpdating] = useState(false);
  const isJob = app.application_type === "job";
  const statuses = isJob ? JOB_STATUSES : CONTRACT_STATUSES;

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newStatus = e.target.value;
    setUpdating(true);
    try {
      await fetch(`/api/applications/${app.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      onStatusChange(app.id, newStatus);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "10px 12px",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-inter)",
          fontSize: 13,
          color: "var(--ink)",
          fontWeight: 600,
          marginBottom: 2,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {app.company}
      </div>
      <div
        style={{
          fontFamily: "var(--font-inter)",
          fontSize: 11,
          color: "var(--muted)",
          marginBottom: 8,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {app.title}
      </div>
      {app.apply_method === "email" && (
        <div
          style={{
            fontFamily: "var(--font-jetbrains-mono)",
            fontSize: 10,
            color: "var(--cyan)",
            marginBottom: 8,
          }}
        >
          ✉ Email Applied
        </div>
      )}
      <select
        value={app.status}
        onChange={handleChange}
        disabled={updating}
        style={{
          width: "100%",
          background: "var(--bg)",
          border: "1px solid var(--border)",
          borderRadius: 4,
          color: "var(--ink)",
          fontFamily: "var(--font-jetbrains-mono)",
          fontSize: 11,
          padding: "3px 6px",
          cursor: "pointer",
          opacity: updating ? 0.5 : 1,
        }}
      >
        {statuses.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}

function KanbanColumn({
  status,
  apps,
  onStatusChange,
}: {
  status: string;
  apps: Application[];
  onStatusChange: (id: string, status: string) => void;
}) {
  const filtered = apps.filter((a) => a.status === status);
  return (
    <div style={{ minWidth: 180, flex: 1 }}>
      <div
        style={{
          fontFamily: "var(--font-jetbrains-mono)",
          fontSize: 11,
          color: STATUS_COLOR[status] ?? "var(--muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          marginBottom: 10,
          borderBottom: `2px solid ${STATUS_COLOR[status] ?? "var(--border)"}`,
          paddingBottom: 6,
        }}
      >
        {status} ({filtered.length})
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.length === 0 && (
          <div
            style={{
              fontFamily: "var(--font-inter)",
              fontSize: 12,
              color: "var(--muted)",
              fontStyle: "italic",
              padding: "8px 0",
            }}
          >
            None
          </div>
        )}
        {filtered.map((app) => (
          <KanbanCard key={app.id} app={app} onStatusChange={onStatusChange} />
        ))}
      </div>
    </div>
  );
}

// ── Main inner component ───────────────────────────────────────────────────

function DashboardInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paramId = searchParams.get("customer_id");
  const customerId = paramId || getStoredCustomerId();

  const [view, setView] = useState<"overview" | "matches" | "tracker" | "profile">("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apps, setApps] = useState<Application[]>([]);

  useEffect(() => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    // Persist for future navigations
    setCustomerId(customerId);
    (async () => {
      try {
        const res = await fetch(`/api/dashboard?customer_id=${customerId}`);
        if (!res.ok) {
          const j = await res.json();
          setError(j.error ?? "Failed to load dashboard");
          return;
        }
        const json: DashboardData = await res.json();
        setData(json);
        setApps(json.applications);
      } catch (e) {
        setError("Network error");
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [customerId]);

  function handleStatusChange(id: string, status: string) {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  if (!customerId) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <p style={{ color: "var(--muted)", fontFamily: "var(--font-inter)" }}>No profile found.</p>
        <Link
          href="/onboarding"
          style={{
            color: "var(--indigo)",
            fontFamily: "var(--font-jetbrains-mono)",
            fontSize: 13,
            textDecoration: "underline",
          }}
        >
          → Go to Onboarding
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontFamily: "var(--font-jetbrains-mono)", color: "var(--muted)", fontSize: 14 }}>
          Loading dashboard…
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <p style={{ color: "#ef4444", fontFamily: "var(--font-inter)" }}>{error ?? "Unknown error"}</p>
        <button
          onClick={() => router.refresh()}
          style={{
            background: "var(--indigo)",
            color: "#fff",
            border: "none",
            padding: "8px 18px",
            borderRadius: 6,
            cursor: "pointer",
            fontFamily: "var(--font-jetbrains-mono)",
            fontSize: 13,
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const { customer, skills, stats, top_matches } = data;
  const topSkillCategories = [...new Set(skills.map((s) => s.category))].slice(0, 3);
  const jobApps = apps.filter((a) => a.application_type === "job");
  const contractApps = apps.filter((a) => a.application_type !== "job");

  const navItems: { key: typeof view; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "matches", label: "Matches" },
    { key: "tracker", label: "Tracker" },
    { key: "profile", label: "Profile" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 220,
          minHeight: "100vh",
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
        }}
      >
        <div style={{ padding: "28px 24px 20px", borderBottom: "1px solid var(--border)" }}>
          <Link
            href="/"
            style={{
              fontFamily: "var(--font-syne)",
              fontSize: 22,
              fontWeight: 800,
              color: "var(--ink)",
              letterSpacing: "-0.02em",
              textDecoration: "none",
            }}
          >
            SS_
          </Link>
        </div>

        <nav style={{ flex: 1, padding: "16px 0" }}>
          {navItems.map((item) => {
            const active = view === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                style={{
                  width: "100%",
                  background: "none",
                  border: "none",
                  borderLeft: active ? "3px solid var(--indigo)" : "3px solid transparent",
                  color: active ? "var(--ink)" : "var(--muted)",
                  fontFamily: "var(--font-inter)",
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  padding: "10px 24px",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)" }}>
          <div
            style={{
              fontFamily: "var(--font-inter)",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              marginBottom: 4,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {customer.full_name}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {topSkillCategories.map((cat) => (
              <span
                key={cat}
                style={{
                  background: "rgba(99,102,241,0.12)",
                  color: "var(--indigo)",
                  fontFamily: "var(--font-jetbrains-mono)",
                  fontSize: 9,
                  padding: "2px 6px",
                  borderRadius: 3,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                {cat}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft: 220, flex: 1, padding: 32, overflowY: "auto" }}>
        {/* Overview */}
        {view === "overview" && (
          <div>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: 26,
                fontWeight: 700,
                color: "var(--ink)",
                marginBottom: 6,
              }}
            >
              Overview
            </h1>
            <p style={{ fontFamily: "var(--font-inter)", fontSize: 14, color: "var(--muted)", marginBottom: 28 }}>
              {customer.headline}
            </p>

            <div style={{ display: "flex", gap: 16, marginBottom: 32 }}>
              <StatCard label="Total Matches" value={stats.total_matches} />
              <StatCard label="Strong Matches (≥75)" value={stats.strong_matches} />
              <StatCard label="Pitches Sent" value={stats.pitches_sent} />
              <StatCard label="Bulk Applied" value={apps.filter((a) => a.apply_method === "email").length} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
              {/* Top Matches */}
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: 20,
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-syne)",
                    fontSize: 15,
                    fontWeight: 700,
                    color: "var(--ink)",
                    marginBottom: 16,
                  }}
                >
                  Top Matches
                </div>
                {top_matches.length === 0 && (
                  <p style={{ color: "var(--muted)", fontFamily: "var(--font-inter)", fontSize: 13 }}>
                    No matches yet.{" "}
                    <Link href={`/pitch?customer_id=${customerId}`} style={{ color: "var(--indigo)" }}>
                      Generate matches →
                    </Link>
                  </p>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {top_matches.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => router.push(`/pitch?customer_id=${customerId}`)}
                      style={{
                        background: "var(--bg)",
                        border: "1px solid var(--border)",
                        borderRadius: 6,
                        padding: "10px 12px",
                        textAlign: "left",
                        cursor: "pointer",
                        width: "100%",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <ScoreBadge score={m.match_score} />
                        <TypeBadge type={m.opportunity_type} />
                        <span
                          style={{
                            fontFamily: "var(--font-inter)",
                            fontSize: 13,
                            color: "var(--ink)",
                            fontWeight: 600,
                            marginLeft: 2,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {m.opportunity_company}
                        </span>
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-inter)",
                          fontSize: 11,
                          color: "var(--muted)",
                          fontStyle: "italic",
                          overflow: "hidden",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {m.pitch_angle}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Skills */}
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: 20,
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-syne)",
                    fontSize: 15,
                    fontWeight: 700,
                    color: "var(--ink)",
                    marginBottom: 16,
                  }}
                >
                  Your Skills
                </div>
                {skills.length === 0 && (
                  <p style={{ color: "var(--muted)", fontFamily: "var(--font-inter)", fontSize: 13 }}>
                    No skills found.
                  </p>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {skills.map((s) => (
                    <div
                      key={s.id}
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontFamily: "var(--font-inter)",
                            fontSize: 13,
                            color: "var(--ink)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {s.skill_name}
                        </div>
                        <div style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: 10, color: "var(--muted)" }}>
                          {s.category}
                        </div>
                      </div>
                      <ConfidenceBar value={s.confidence_level} />
                      <span
                        style={{
                          fontFamily: "var(--font-jetbrains-mono)",
                          fontSize: 11,
                          color: "var(--muted)",
                          flexShrink: 0,
                          width: 32,
                          textAlign: "right",
                        }}
                      >
                        {s.confidence_level}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Matches */}
        {view === "matches" && (
          <div>
            <h1
              style={{ fontFamily: "var(--font-syne)", fontSize: 26, fontWeight: 700, color: "var(--ink)", marginBottom: 16 }}
            >
              Matches
            </h1>
            <p style={{ fontFamily: "var(--font-inter)", fontSize: 14, color: "var(--muted)", marginBottom: 20 }}>
              View and generate pitches for your matches on the Pitch page.
            </p>
            <Link
              href={`/pitch?customer_id=${customerId}`}
              style={{
                display: "inline-block",
                background: "var(--indigo)",
                color: "#fff",
                fontFamily: "var(--font-jetbrains-mono)",
                fontSize: 13,
                padding: "10px 20px",
                borderRadius: 6,
                textDecoration: "none",
              }}
            >
              → Go to Pitch Page
            </Link>
          </div>
        )}

        {/* Tracker */}
        {view === "tracker" && (
          <div>
            <h1
              style={{ fontFamily: "var(--font-syne)", fontSize: 26, fontWeight: 700, color: "var(--ink)", marginBottom: 24 }}
            >
              Tracker
            </h1>

            <div style={{ marginBottom: 40 }}>
              <h2
                style={{ fontFamily: "var(--font-syne)", fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 16 }}
              >
                Job Applications
              </h2>
              {jobApps.length === 0 ? (
                <p style={{ color: "var(--muted)", fontFamily: "var(--font-inter)", fontSize: 13 }}>
                  No job applications yet. Generate pitches to create them.
                </p>
              ) : (
                <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 8 }}>
                  {JOB_STATUSES.map((status) => (
                    <KanbanColumn key={status} status={status} apps={jobApps} onStatusChange={handleStatusChange} />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2
                style={{ fontFamily: "var(--font-syne)", fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 16 }}
              >
                Contracts
              </h2>
              {contractApps.length === 0 ? (
                <p style={{ color: "var(--muted)", fontFamily: "var(--font-inter)", fontSize: 13 }}>
                  No contract applications yet. Generate pitches to create them.
                </p>
              ) : (
                <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 8 }}>
                  {CONTRACT_STATUSES.map((status) => (
                    <KanbanColumn key={status} status={status} apps={contractApps} onStatusChange={handleStatusChange} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile */}
        {view === "profile" && (
          <div>
            <h1
              style={{ fontFamily: "var(--font-syne)", fontSize: 26, fontWeight: 700, color: "var(--ink)", marginBottom: 24 }}
            >
              Profile
            </h1>
            <div
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                padding: 24,
                maxWidth: 480,
              }}
            >
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "var(--font-inter)", fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>NAME</div>
                <div style={{ fontFamily: "var(--font-inter)", fontSize: 15, color: "var(--ink)", fontWeight: 600 }}>
                  {customer.full_name}
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "var(--font-inter)", fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>
                  HEADLINE
                </div>
                <div style={{ fontFamily: "var(--font-inter)", fontSize: 14, color: "var(--ink)" }}>{customer.headline}</div>
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-inter)", fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                  SKILL CATEGORIES
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[...new Set(skills.map((s) => s.category))].map((cat) => (
                    <span
                      key={cat}
                      style={{
                        background: "rgba(99,102,241,0.12)",
                        color: "var(--indigo)",
                        fontFamily: "var(--font-jetbrains-mono)",
                        fontSize: 11,
                        padding: "3px 9px",
                        borderRadius: 4,
                      }}
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Page export ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            background: "var(--bg)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ fontFamily: "var(--font-jetbrains-mono)", color: "var(--muted)", fontSize: 14 }}>
            Loading…
          </span>
        </div>
      }
    >
      <DashboardInner />
    </Suspense>
  );
}
