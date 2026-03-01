"use client";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "@/lib/theme";
import { getStoredCustomerId } from "@/lib/customer";
import { Sun, Moon } from "lucide-react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const cid = typeof window !== "undefined" ? getStoredCustomerId() : null;
  const links = useMemo(() => [
    { label: "Product", href: "/" },
    { label: "Engineers", href: cid ? `/dashboard?customer_id=${cid}` : "/onboarding" },
    { label: "Companies", href: "/companies" },
    { label: "Pitch", href: cid ? `/pitch?customer_id=${cid}` : "/pitch" },
  ], [cid]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user ? { email: user.email } : null);
    });
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setSigningOut(false);
    router.push("/login");
  };

  const truncatedEmail = user?.email
    ? user.email.length > 20
      ? user.email.slice(0, 20) + "…"
      : user.email
    : null;

  return (
    <motion.nav
      className="frosted-nav fixed top-0 left-0 right-0 z-50"
      style={{ height: "60px" }}
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-jetbrains-mono)",
            fontWeight: 700,
            fontSize: "1.125rem",
            letterSpacing: "0.08em",
            color: "var(--ink)",
            textDecoration: "none",
          }}
        >
          SS<span style={{ color: "var(--indigo)" }}>_</span>STACK
        </Link>

        {/* Center links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="nav-link"
              style={{
                fontFamily: "var(--font-jetbrains-mono)",
                fontSize: "0.75rem",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: (l.href === "/" ? path === "/" : path.startsWith(l.href.split("?")[0])) ? "var(--ink)" : "var(--muted)",
                textDecoration: "none",
                transition: "color 0.2s",
              }}
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* Right: CTAs + theme toggle */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span
                style={{
                  fontFamily: "var(--font-jetbrains-mono)",
                  fontSize: "0.7rem",
                  color: "var(--muted)",
                  letterSpacing: "0.05em",
                }}
              >
                {truncatedEmail}
              </span>
              <button
                onClick={handleSignOut}
                disabled={signingOut}
                className="btn-ghost"
                style={{ padding: "0.5rem 1rem", fontSize: "0.7rem" }}
              >
                {signingOut ? "..." : "Sign Out"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="btn-ghost"
                style={{ padding: "0.5rem 1rem", fontSize: "0.7rem" }}
              >
                Sign In
              </Link>
              <Link
                href="/onboarding"
                className="btn-primary"
                style={{ padding: "0.5rem 1rem", fontSize: "0.7rem" }}
              >
                Get Started
              </Link>
            </>
          )}

          {/* ── Theme toggle ── */}
          <button
            className="theme-toggle"
            onClick={toggle}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={15} strokeWidth={2.2} /> : <Moon size={14} strokeWidth={2.2} />}
          </button>
        </div>
      </div>
    </motion.nav>
  );
}
