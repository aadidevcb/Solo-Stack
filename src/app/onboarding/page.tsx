"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, X } from "lucide-react";
import Nav from "@/components/Nav";
import { setCustomerId } from "@/lib/customer";

const STEPS = ["Personal Info", "Projects", "Review & Submit"];

type Project = {
  title: string;
  description: string;
  outcome: string;
};

function emptyProject(): Project {
  return { title: "", description: "", outcome: "" };
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--surface)",
  border: "1px solid var(--border)",
  color: "var(--ink)",
  fontFamily: "var(--font-inter)",
  fontSize: "0.875rem",
  padding: "0.75rem 1rem",
  outline: "none",
  transition: "border-color 0.2s",
};

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-jetbrains-mono)",
  fontSize: "0.6rem",
  textTransform: "uppercase" as const,
  letterSpacing: "0.25em",
  color: "var(--muted)",
  display: "block",
  marginBottom: "0.375rem",
};

const loadingMessages = [
  "Classifying your skills...",
  "Running intelligence scan...",
  "Finding your matches...",
];

export default function EngineerOnboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Step 1
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");

  // Step 2
  const [projects, setProjects] = useState<Project[]>([emptyProject()]);

  // Step 3
  const [expandedProjects, setExpandedProjects] = useState<Set<number>>(new Set());
  const [loadingPhase, setLoadingPhase] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const step1Valid = name.trim().length > 0 && bio.trim().length >= 50;
  const step2Valid = projects.some(
    (p) => p.title.trim().length > 0 && p.description.trim().length > 0
  );

  function updateProject(index: number, field: keyof Project, value: string) {
    setProjects((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  }

  function addProject() {
    if (projects.length < 5) setProjects((prev) => [...prev, emptyProject()]);
  }

  function removeProject(index: number) {
    setProjects((prev) => prev.filter((_, i) => i !== index));
  }

  function toggleExpand(index: number) {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function handleSubmit() {
    setSubmitError(null);
    setLoadingPhase(0); // "Classifying your skills..."

    try {
      // Step 1: create customer + classify skills
      const createRes = await fetch("/api/customers/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          bio: bio.trim(),
          projects: projects
            .filter((p) => p.title.trim() && p.description.trim())
            .map((p) => ({
              title: p.title.trim(),
              description: p.description.trim(),
              outcome: p.outcome.trim() || null,
            })),
        }),
      });

      if (!createRes.ok) {
        if (createRes.status === 401) {
          router.push("/login");
          return;
        }
        const body = await createRes.json().catch(() => ({}));
        throw new Error(
          (body as { error?: string }).error ?? `Request failed: ${createRes.status}`
        );
      }

      const { customer_id, skills } = (await createRes.json()) as {
        customer_id: string;
        skills: { category: string }[];
      };

      // Step 2: seed opportunity data for each skill category
      setLoadingPhase(1); // "Running intelligence scan..."
      const categories = [...new Set(skills.map((s) => s.category))];
      await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories }),
      });

      // Step 3: run matching
      setLoadingPhase(2); // "Finding your matches..."
      await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer_id }),
      });

      setCustomerId(customer_id);
      router.push(`/dashboard?customer_id=${customer_id}`);
    } catch (err) {
      setLoadingPhase(null);
      setSubmitError((err as Error).message);
    }
  }

  return (
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <Nav />

      {/* ── Full-screen loading overlay ── */}
      {loadingPhase !== null && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "var(--bg)",
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1.5rem",
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              border: "3px solid var(--border)",
              borderTop: "3px solid var(--indigo)",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p
            style={{
              fontFamily: "var(--font-jetbrains-mono)",
              fontSize: "0.875rem",
              color: "var(--indigo)",
              letterSpacing: "0.05em",
            }}
          >
            {loadingMessages[loadingPhase]}
          </p>
          <p
            style={{
              fontFamily: "var(--font-jetbrains-mono)",
              fontSize: "0.6rem",
              color: "var(--muted)",
              textTransform: "uppercase",
              letterSpacing: "0.2em",
            }}
          >
            {loadingPhase + 1} / 3
          </p>
        </div>
      )}

      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "100px 1.5rem 4rem",
        }}
      >
        {/* ── Progress bar ── */}
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "3rem" }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div
                onClick={() => i < step && setStep(i)}
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: i < step ? "pointer" : "default" }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    border: `2px solid ${i <= step ? "var(--indigo)" : "var(--border)"}`,
                    background:
                      i < step
                        ? "var(--indigo)"
                        : i === step
                          ? "rgba(var(--indigo-rgb),0.15)"
                          : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--font-jetbrains-mono)",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    color: i <= step ? "var(--ink)" : "var(--muted)",
                  }}
                >
                  {i < step ? <Check size={12} strokeWidth={2.5} /> : i + 1}
                </div>
                <span
                  className="md:inline"
                  style={{
                    display: "none",
                    fontFamily: "var(--font-jetbrains-mono)",
                    fontSize: "0.65rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.15em",
                    color: i === step ? "var(--ink)" : "var(--muted)",
                  }}
                >
                  {s}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ width: 32, height: 1, background: i < step ? "var(--indigo)" : "var(--border)" }} />
              )}
            </div>
          ))}
        </div>

        {/* ════════ STEP 1 — Personal Info ════════ */}
        {step === 0 && (
          <div style={{ maxWidth: 520, width: "100%" }}>
            <p className="section-label" style={{ marginBottom: "0.75rem" }}>Step 1 of 3</p>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontWeight: 800,
                fontSize: "clamp(2rem,4vw,3rem)",
                textTransform: "uppercase",
                color: "var(--ink)",
                marginBottom: "2rem",
                letterSpacing: "-0.02em",
              }}
            >
              Personal Info.
            </h1>

            <div style={{ marginBottom: "1.25rem" }}>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                style={inputStyle}
                onFocus={(e) => (e.target.style.borderColor = "var(--indigo)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <label style={labelStyle}>Professional Bio</label>
              <p
                style={{
                  fontFamily: "var(--font-jetbrains-mono)",
                  fontSize: "0.6rem",
                  color: "var(--muted)",
                  marginBottom: "0.5rem",
                }}
              >
                Tell us what you do and your background
              </p>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={5}
                placeholder="I'm a backend engineer with 5 years of experience building distributed systems at scale..."
                style={{ ...inputStyle, resize: "vertical", minHeight: 120 }}
                onFocus={(e) => (e.target.style.borderColor = "var(--indigo)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.375rem" }}>
                {bio.trim().length < 50 && bio.length > 0 && (
                  <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)" }}>
                    {50 - bio.trim().length} more characters required
                  </span>
                )}
                {bio.trim().length >= 50 && (
                  <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--acid)" }}>
                    ✓ looks good
                  </span>
                )}
                <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)", marginLeft: "auto" }}>
                  {bio.length} chars
                </span>
              </div>
            </div>

            <button
              onClick={() => setStep(1)}
              disabled={!step1Valid}
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center", opacity: step1Valid ? 1 : 0.4, cursor: step1Valid ? "pointer" : "not-allowed" }}
            >
              Continue →
            </button>
          </div>
        )}

        {/* ════════ STEP 2 — Projects ════════ */}
        {step === 1 && (
          <div style={{ maxWidth: 640, width: "100%" }}>
            <p className="section-label" style={{ marginBottom: "0.75rem" }}>Step 2 of 3</p>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontWeight: 800,
                fontSize: "clamp(1.75rem,3vw,2.5rem)",
                textTransform: "uppercase",
                color: "var(--ink)",
                marginBottom: "0.5rem",
                letterSpacing: "-0.02em",
              }}
            >
              Project Contributions.
            </h1>
            <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.75rem", color: "var(--muted)", marginBottom: "2rem" }}>
              Add up to 5 projects that show your best work.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", marginBottom: "1.5rem" }}>
              {projects.map((project, i) => (
                <div
                  key={i}
                  style={{ border: "1px solid var(--border)", borderLeft: "3px solid var(--indigo)", background: "var(--surface)", padding: "1.25rem" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                    <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--indigo)" }}>
                      Project {i + 1}
                    </span>
                    {i > 0 && (
                      <button
                        onClick={() => removeProject(i)}
                        style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted)", display: "flex", alignItems: "center", gap: "0.25rem", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.1em" }}
                      >
                        <X size={12} /> Remove
                      </button>
                    )}
                  </div>

                  <div style={{ marginBottom: "1rem" }}>
                    <label style={labelStyle}>Project Title</label>
                    <input
                      type="text"
                      value={project.title}
                      onChange={(e) => updateProject(i, "title", e.target.value)}
                      placeholder="e.g. Edge Runtime Optimization"
                      style={inputStyle}
                      onFocus={(e) => (e.target.style.borderColor = "var(--indigo)")}
                      onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                    />
                  </div>

                  <div style={{ marginBottom: "1rem" }}>
                    <label style={labelStyle}>What did you do?</label>
                    <textarea
                      value={project.description}
                      onChange={(e) => updateProject(i, "description", e.target.value)}
                      rows={3}
                      placeholder="Describe your specific contributions, not just the project"
                      style={{ ...inputStyle, resize: "vertical" }}
                      onFocus={(e) => (e.target.style.borderColor = "var(--indigo)")}
                      onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>
                      What was the outcome/impact?{" "}
                      <span style={{ color: "var(--border)", letterSpacing: 0 }}>(optional)</span>
                    </label>
                    <textarea
                      value={project.outcome}
                      onChange={(e) => updateProject(i, "outcome", e.target.value)}
                      rows={2}
                      placeholder="Metrics, results, what changed because of your work"
                      style={{ ...inputStyle, resize: "vertical" }}
                      onFocus={(e) => (e.target.style.borderColor = "var(--indigo)")}
                      onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={addProject}
              disabled={projects.length >= 5}
              className="btn-ghost"
              style={{ marginBottom: "1.5rem", opacity: projects.length >= 5 ? 0.4 : 1, cursor: projects.length >= 5 ? "not-allowed" : "pointer" }}
            >
              + Add Project{" "}
              <span style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.6rem", color: "var(--muted)" }}>
                ({projects.length}/5)
              </span>
            </button>

            <button
              onClick={() => setStep(2)}
              disabled={!step2Valid}
              className="btn-primary"
              style={{ display: "block", opacity: step2Valid ? 1 : 0.4, cursor: step2Valid ? "pointer" : "not-allowed" }}
            >
              Continue →
            </button>
          </div>
        )}

        {/* ════════ STEP 3 — Review & Submit ════════ */}
        {step === 2 && (
          <div style={{ maxWidth: 560, width: "100%" }}>
            <p className="section-label" style={{ marginBottom: "0.75rem" }}>Step 3 of 3</p>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontWeight: 800,
                fontSize: "clamp(1.75rem,3vw,2.5rem)",
                textTransform: "uppercase",
                color: "var(--ink)",
                marginBottom: "2rem",
                letterSpacing: "-0.02em",
              }}
            >
              Review & Submit.
            </h1>

            <div className="card-dark" style={{ borderLeft: "3px solid var(--indigo)", marginBottom: "1.5rem" }}>
              <div style={{ marginBottom: "1.25rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border)" }}>
                <p style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.1rem", color: "var(--ink)", marginBottom: "0.5rem" }}>
                  {name}
                </p>
                <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.8rem", color: "var(--muted)", lineHeight: 1.6 }}>
                  {bio}
                </p>
              </div>

              <div>
                <p style={{ fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.55rem", textTransform: "uppercase", letterSpacing: "0.25em", color: "var(--muted)", marginBottom: "0.75rem" }}>
                  {projects.filter((p) => p.title.trim() && p.description.trim()).length} Projects
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {projects
                    .filter((p) => p.title.trim() && p.description.trim())
                    .map((p, i) => {
                      const expanded = expandedProjects.has(i);
                      return (
                        <div key={i} style={{ border: "1px solid var(--border)", background: "var(--bg)" }}>
                          <button
                            onClick={() => toggleExpand(i)}
                            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.75rem 1rem", background: "transparent", border: "none", cursor: "pointer", textAlign: "left" }}
                          >
                            <span style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "0.875rem", color: "var(--ink)" }}>
                              {p.title}
                            </span>
                            {expanded ? <ChevronUp size={14} color="var(--muted)" /> : <ChevronDown size={14} color="var(--muted)" />}
                          </button>
                          {expanded && (
                            <div style={{ padding: "0 1rem 0.875rem", borderTop: "1px solid var(--border)" }}>
                              <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.775rem", color: "var(--muted)", lineHeight: 1.6, marginTop: "0.75rem", marginBottom: p.outcome ? "0.625rem" : 0 }}>
                                {p.description}
                              </p>
                              {p.outcome && (
                                <p style={{ fontFamily: "var(--font-inter)", fontSize: "0.75rem", color: "var(--acid)", lineHeight: 1.6, borderLeft: "2px solid var(--acid)", paddingLeft: "0.625rem" }}>
                                  {p.outcome}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            {submitError && (
              <div
                style={{ background: "rgba(255,80,80,0.08)", border: "1px solid rgba(255,80,80,0.3)", padding: "0.75rem 1rem", marginBottom: "1.25rem", fontFamily: "var(--font-jetbrains-mono)", fontSize: "0.75rem", color: "#ff6060" }}
              >
                Error: {submitError}
              </div>
            )}

            <button
              onClick={handleSubmit}
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center", fontSize: "0.875rem", padding: "1rem" }}
            >
              Analyze My Profile →
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
