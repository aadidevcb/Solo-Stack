"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleMagicLink = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
        });

        setLoading(false);

        if (error) {
            setError(error.message);
        } else {
            setSent(true);
        }
    };

    const handleGoogleSignIn = async () => {
        setGoogleLoading(true);
        setError(null);

        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: `${window.location.origin}/auth/callback`,
            },
        });

        if (error) {
            setError(error.message);
            setGoogleLoading(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--bg)",
                padding: "1.5rem",
            }}
        >
            <div style={{ width: "100%", maxWidth: "400px" }}>
                {/* Logo */}
                <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
                    <span
                        style={{
                            fontFamily: "var(--font-jetbrains-mono)",
                            fontWeight: 700,
                            fontSize: "1.5rem",
                            letterSpacing: "0.08em",
                            color: "var(--ink)",
                        }}
                    >
                        SS<span style={{ color: "var(--indigo)" }}>_</span>
                    </span>
                </div>

                {sent ? (
                    /* ── Success state ── */
                    <div
                        style={{
                            textAlign: "center",
                            animation: "fade-in 0.4s ease forwards",
                        }}
                    >
                        <p
                            style={{
                                fontFamily: "var(--font-syne)",
                                fontSize: "1.25rem",
                                fontWeight: 600,
                                color: "var(--acid)",
                                lineHeight: 1.6,
                            }}
                        >
                            ✓ Magic link sent. Check your email.
                        </p>
                    </div>
                ) : (
                    <div>
                        <h1
                            style={{
                                fontFamily: "var(--font-syne)",
                                fontSize: "2rem",
                                fontWeight: 700,
                                color: "var(--ink)",
                                marginBottom: "0.5rem",
                                textAlign: "center",
                            }}
                        >
                            Welcome back.
                        </h1>

                        <p
                            style={{
                                fontFamily: "var(--font-inter)",
                                fontSize: "0.875rem",
                                color: "var(--muted)",
                                textAlign: "center",
                                marginBottom: "2rem",
                            }}
                        >
                            Sign in to continue.
                        </p>

                        {/* ── Google Sign In ── */}
                        <button
                            onClick={handleGoogleSignIn}
                            disabled={googleLoading}
                            style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.75rem",
                                padding: "0.875rem 1rem",
                                background: "var(--surface)",
                                border: "1.5px solid var(--border)",
                                color: "var(--ink)",
                                fontFamily: "var(--font-inter)",
                                fontSize: "0.9375rem",
                                fontWeight: 500,
                                cursor: googleLoading ? "not-allowed" : "pointer",
                                opacity: googleLoading ? 0.6 : 1,
                                transition: "border-color 0.2s",
                                marginBottom: "1.5rem",
                            }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.borderColor = "var(--indigo)")
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.borderColor = "var(--border)")
                            }
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24">
                                <path
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                                    fill="#4285F4"
                                />
                                <path
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                    fill="#34A853"
                                />
                                <path
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                    fill="#FBBC05"
                                />
                                <path
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                    fill="#EA4335"
                                />
                            </svg>
                            {googleLoading ? "Redirecting..." : "Continue with Google"}
                        </button>

                        {/* ── Divider ── */}
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "1rem",
                                marginBottom: "1.5rem",
                            }}
                        >
                            <div
                                style={{
                                    flex: 1,
                                    height: "1px",
                                    background: "var(--border)",
                                }}
                            />
                            <span
                                style={{
                                    fontFamily: "var(--font-jetbrains-mono)",
                                    fontSize: "0.6875rem",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.15em",
                                    color: "var(--muted)",
                                }}
                            >
                                or
                            </span>
                            <div
                                style={{
                                    flex: 1,
                                    height: "1px",
                                    background: "var(--border)",
                                }}
                            />
                        </div>

                        {/* ── Magic Link ── */}
                        <form onSubmit={handleMagicLink}>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                style={{
                                    width: "100%",
                                    padding: "0.875rem 1rem",
                                    background: "var(--surface)",
                                    border: "1.5px solid var(--border)",
                                    color: "var(--ink)",
                                    fontFamily: "var(--font-inter)",
                                    fontSize: "0.9375rem",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                    marginBottom: "1rem",
                                }}
                                onFocus={(e) =>
                                    (e.currentTarget.style.borderColor = "var(--indigo)")
                                }
                                onBlur={(e) =>
                                    (e.currentTarget.style.borderColor = "var(--border)")
                                }
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn-primary"
                                style={{
                                    width: "100%",
                                    justifyContent: "center",
                                    opacity: loading ? 0.6 : 1,
                                    cursor: loading ? "not-allowed" : "pointer",
                                }}
                            >
                                {loading ? "Sending..." : "Send Magic Link"}
                            </button>
                        </form>

                        {error && (
                            <p
                                style={{
                                    marginTop: "1rem",
                                    fontSize: "0.8125rem",
                                    color: "var(--alert)",
                                    textAlign: "center",
                                    fontFamily: "var(--font-inter)",
                                }}
                            >
                                {error}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
