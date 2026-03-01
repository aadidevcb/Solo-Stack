"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function CallbackHandler() {
    const router = useRouter();
    const [status, setStatus] = useState("Authenticating...");
    const [isError, setIsError] = useState(false);

    useEffect(() => {
        const supabase = createClient();

        const handleCallback = async () => {
            // Implicit flow: tokens arrive in the URL hash (#access_token=...)
            // The Supabase client auto-detects and sets the session from the hash
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();

            console.log("[auth/callback] getSession result:", {
                session: session ? "exists" : "null",
                user: session?.user?.id,
                email: session?.user?.email,
                error: sessionError?.message,
            });

            if (sessionError || !session) {
                console.error("[auth/callback] No session:", sessionError?.message);
                setStatus("Authentication failed. Redirecting...");
                setIsError(true);
                setTimeout(() => router.push("/login?error=auth_failed"), 2000);
                return;
            }

            const user = session.user;

            // Check if this user already has a customer profile
            setStatus("Checking profile...");
            const { data: customer } = await supabase
                .from("customers")
                .select("id")
                .eq("user_id", user.id)
                .single();

            if (customer) {
                console.log("[auth/callback] Existing customer, going to dashboard");
                router.push(`/dashboard?customer_id=${customer.id}`);
            } else {
                console.log("[auth/callback] New user, going to onboarding");
                router.push("/onboarding");
            }
        };

        handleCallback();
    }, [router]);

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--bg)",
            }}
        >
            <div style={{ textAlign: "center", maxWidth: "400px", padding: "1rem" }}>
                <p
                    style={{
                        fontFamily: "var(--font-jetbrains-mono)",
                        fontSize: "0.75rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.15em",
                        color: isError ? "var(--alert)" : "var(--muted)",
                    }}
                >
                    {status}
                </p>
            </div>
        </div>
    );
}

export default function AuthCallbackPage() {
    return (
        <Suspense
            fallback={
                <div
                    style={{
                        minHeight: "100vh",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "var(--bg)",
                    }}
                >
                    <p
                        style={{
                            fontFamily: "var(--font-jetbrains-mono)",
                            fontSize: "0.75rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.15em",
                            color: "var(--muted)",
                        }}
                    >
                        Loading...
                    </p>
                </div>
            }
        >
            <CallbackHandler />
        </Suspense>
    );
}
