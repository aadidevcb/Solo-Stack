"use client";
import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import type { LucideIcon } from "lucide-react";

export type PipelineNode = {
  icon: LucideIcon;
  label: string;
  content?: string | null;
};

export type EvidenceCard = {
  gap: string;
  quote: string;
  confidence: number;
  color: string;
};

interface Props {
  triggered: boolean;
  nodes: PipelineNode[];
  evidenceCards?: EvidenceCard[];
  /** compact = smaller boxes; used in dashboard mini-pipeline */
  compact?: boolean;
}

type NodeState = "idle" | "active" | "complete";

export default function PipelineVisualizer({ triggered, nodes, evidenceCards, compact = false }: Props) {
  const [nodeStates, setNodeStates] = useState<NodeState[]>(nodes.map(() => "idle"));
  const [labelsVisible, setLabelsVisible] = useState<boolean[]>(nodes.map(() => false));
  const [contentVisible, setContentVisible] = useState<boolean[]>(nodes.map(() => false));
  const [showCards, setShowCards] = useState(false);

  const barFillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const nodeBoxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasAnimated = useRef(false);

  const boxSize = compact ? 36 : 56;
  const iconSize = compact ? 14 : 22;

  useEffect(() => {
    if (!triggered || hasAnimated.current) return;
    hasAnimated.current = true;

    const runAnimation = async () => {
      for (let i = 0; i < nodes.length; i++) {
        // --- Activate node i ---
        setNodeStates((prev) => {
          const n = [...prev];
          n[i] = "active";
          return n;
        });
        setLabelsVisible((prev) => {
          const n = [...prev];
          n[i] = true;
          return n;
        });

        // Glow pulse on activated node
        const nodeEl = nodeBoxRefs.current[i];
        if (nodeEl) {
          gsap.fromTo(
            nodeEl,
            { boxShadow: "0 0 0px 0px rgba(92,107,255,0)" },
            {
              boxShadow: "0 0 22px 8px rgba(92,107,255,0.55)",
              duration: 0.35,
              yoyo: true,
              repeat: 3,
              ease: "power2.inOut",
            }
          );
        }

        // Animate fill bar toward next node
        if (i < nodes.length - 1) {
          const barEl = barFillRefs.current[i];
          if (barEl) {
            await gsap.fromTo(
              barEl,
              { width: "0%" },
              { width: "100%", duration: 1.65, ease: "power2.inOut" }
            );
          } else {
            await new Promise<void>((r) => setTimeout(r, 1650));
          }
        } else {
          // Last node — brief pause
          await new Promise<void>((r) => setTimeout(r, 600));
        }

        // --- Complete node i ---
        setNodeStates((prev) => {
          const n = [...prev];
          n[i] = "complete";
          return n;
        });

        // Show per-node content (pitch page variant)
        setContentVisible((prev) => {
          const n = [...prev];
          n[i] = true;
          return n;
        });

        await new Promise<void>((r) => setTimeout(r, 120));
      }

      // --- After all nodes complete ---
      if (evidenceCards && evidenceCards.length) {
        await new Promise<void>((r) => setTimeout(r, 320));
        setShowCards(true);

        setTimeout(() => {
          cardRefs.current.forEach((card, idx) => {
            if (!card) return;
            gsap.fromTo(
              card,
              { opacity: 0, y: 32 },
              { opacity: 1, y: 0, duration: 0.55, delay: idx * 0.18, ease: "power2.out" }
            );
          });
        }, 30);
      }
    };

    runAnimation();
  }, [triggered, nodes, evidenceCards]);

  const borderColor = (s: NodeState) =>
    s === "complete" ? "var(--acid)" : s === "active" ? "var(--indigo)" : "var(--border)";
  const bgColor = (s: NodeState) =>
    s === "complete"
      ? "rgba(57,255,20,0.08)"
      : s === "active"
      ? "rgba(92,107,255,0.15)"
      : "var(--surface)";
  const labelColor = (s: NodeState) =>
    s === "complete" ? "var(--acid)" : s === "active" ? "var(--indigo)" : "var(--muted)";

  const showContent = nodes.some((n) => n.content !== undefined);

  return (
    <div>
      {/* ── Node row ── */}
      <div style={{ overflowX: "auto", paddingBottom: "1rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: showContent ? "flex-start" : "center",
            minWidth: compact ? 380 : 700,
            marginBottom: "1rem",
          }}
        >
          {nodes.map((node, i) => (
            <React.Fragment key={node.label}>
              {/* Node column */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: compact ? "0.25rem" : "0.5rem",
                  flex: showContent ? 1 : undefined,
                }}
              >
                {/* Icon box */}
                <div
                  ref={(el) => {
                    nodeBoxRefs.current[i] = el;
                  }}
                  style={{
                    width: boxSize,
                    height: boxSize,
                    border: `2px solid ${borderColor(nodeStates[i])}`,
                    background: bgColor(nodeStates[i]),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "border-color 0.3s ease, background 0.3s ease",
                    flexShrink: 0,
                  }}
                >
                  <node.icon size={iconSize} strokeWidth={1.5} />
                </div>

                {/* Label */}
                <span
                  style={{
                    fontFamily: "var(--font-jetbrains-mono)",
                    fontSize: compact ? "0.45rem" : "0.6rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: labelColor(nodeStates[i]),
                    textAlign: "center",
                    maxWidth: compact ? 60 : 80,
                    lineHeight: 1.3,
                    opacity: labelsVisible[i] ? 1 : 0,
                    transition: "opacity 0.4s ease, color 0.3s ease",
                  }}
                >
                  {node.label}
                </span>

                {/* Per-node content panel (pitch page variant) */}
                {showContent && node.content && (
                  <div
                    style={{
                      marginTop: "0.5rem",
                      background: "var(--surface)",
                      border: `1px solid ${nodeStates[i] === "complete" ? "var(--acid)" : "var(--indigo)"}`,
                      padding: "0.75rem",
                      borderLeft: `3px solid ${nodeStates[i] === "complete" ? "var(--acid)" : "var(--indigo)"}`,
                      opacity: contentVisible[i] ? 1 : 0,
                      transform: contentVisible[i] ? "translateY(0)" : "translateY(8px)",
                      transition: "opacity 0.4s ease, transform 0.4s ease, border-color 0.3s ease",
                      maxWidth: 180,
                    }}
                  >
                    <p
                      style={{
                        fontFamily: "var(--font-inter)",
                        fontSize: "0.7rem",
                        color: "var(--muted)",
                        lineHeight: 1.6,
                      }}
                    >
                      {node.content}
                    </p>
                  </div>
                )}
              </div>

              {/* Connector bar */}
              {i < nodes.length - 1 && (
                <div
                  style={{
                    flex: showContent ? undefined : 1,
                    width: showContent ? 28 : undefined,
                    position: "relative",
                    height: compact ? 2 : 4,
                    margin: compact ? "0 2px" : "0 4px",
                    marginBottom: compact ? 10 : 18,
                    flexShrink: 0,
                    minWidth: compact ? 16 : 40,
                  }}
                >
                  {/* Track — dashed until complete */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: nodeStates[i] === "complete" ? "var(--acid)" : "transparent",
                      borderTop:
                        nodeStates[i] !== "complete"
                          ? `${compact ? 2 : 2}px dashed var(--border)`
                          : "none",
                      transition: "background 0.3s ease",
                    }}
                  />
                  {/* Animated fill bar */}
                  <div
                    ref={(el) => {
                      barFillRefs.current[i] = el;
                    }}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      height: "100%",
                      width: "0%",
                      background: "linear-gradient(90deg, #5C6BFF, #00D4FF)",
                    }}
                  />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ── Evidence cards (landing page only) ── */}
      {evidenceCards && showCards && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
            gap: "1.5rem",
            marginTop: "2.5rem",
          }}
        >
          {evidenceCards.map((card, idx) => (
            <div
              key={card.gap}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="card-dark"
              style={{ borderLeft: `3px solid ${card.color}`, opacity: 0 }}
            >
              <p
                style={{
                  fontFamily: "var(--font-jetbrains-mono)",
                  fontSize: "0.6rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.2em",
                  color: card.color,
                  marginBottom: "0.75rem",
                }}
              >
                GAP DETECTED
              </p>
              <p
                style={{
                  fontFamily: "var(--font-syne)",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  color: "var(--ink)",
                  marginBottom: "0.75rem",
                }}
              >
                {card.gap}
              </p>
              <p
                style={{
                  fontFamily: "var(--font-inter)",
                  fontSize: "0.8rem",
                  color: "var(--muted)",
                  lineHeight: 1.6,
                  marginBottom: "1rem",
                  fontStyle: "italic",
                }}
              >
                {card.quote}
              </p>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <span
                  style={{
                    fontFamily: "var(--font-jetbrains-mono)",
                    fontSize: "0.65rem",
                    color: "var(--muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.15em",
                  }}
                >
                  Confidence
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-jetbrains-mono)",
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    color: card.color,
                  }}
                >
                  {card.confidence}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
