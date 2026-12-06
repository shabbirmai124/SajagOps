"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Flame, ShieldCheck, UserCheck } from "lucide-react";
import type { SessionUser } from "@/lib/local-auth";

type SessionInfo = {
  authenticated: boolean;
  mode: "supabase" | "local";
  user: SessionUser | null;
  testPersonas: SessionUser[];
  registeredCount: number;
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyPersonaId, setBusyPersonaId] = useState<string | null>(null);
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("signedOut") === "1") {
      setInfo("You have been signed out cleanly.");
    } else if (params.get("deleted") === "1") {
      setInfo("Your account session and workspace access have been removed.");
    }

    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionInfo | null) => {
        if (data) setSessionInfo(data);
      })
      .catch(() => {
        /* Ignore background session check failures */
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(payload.error || "Unable to sign in.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function signInAsPersona(persona: SessionUser) {
    setBusyPersonaId(persona.id);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaId: persona.id }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(payload.error || "Unable to sign in with test user.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in with test user.");
    } finally {
      setBusyPersonaId(null);
    }
  }

  const showTestDirectory = sessionInfo?.mode === "local" && sessionInfo.testPersonas.length > 0;

  return (
    <main className={`auth-shell ${showTestDirectory ? "auth-shell-split" : ""}`}>
      <div className={showTestDirectory ? "auth-grid" : ""}>
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-brand">
            <span>
              <Flame size={19} />
            </span>
            <b>
              sajag<span>ops</span>
            </b>
          </div>
          <h1>Welcome back</h1>
          <p>Sign in to your property assurance workspace.</p>

          {sessionInfo?.authenticated && sessionInfo.user && (
            <div className="auth-active-banner">
              <UserCheck size={16} />
              <div>
                <strong>Signed in as {sessionInfo.user.name}</strong>
                <span>
                  {sessionInfo.user.role} · {sessionInfo.user.organisationName}
                </span>
              </div>
              <Link href="/" className="text-link">
                Open workspace <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {info && (
            <div className="upload-note">
              <CheckCircle2 size={15} /> {info}
            </div>
          )}

          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <div className="auth-switch">
            <Link href="/reset-password">Forgot password?</Link> · New to SajagOps?{" "}
            <Link href="/register">Create an account</Link>
          </div>
          <div className="auth-switch auth-switch-muted">
            <Link href="/">Return to preview workspace</Link>
          </div>
        </form>

        {showTestDirectory && (
          <section className="auth-card auth-personas-card" aria-label="Test user accounts">
            <div className="auth-personas-head">
              <span className="scope-icon">
                <ShieldCheck size={17} />
              </span>
              <div>
                <h2>Test User Directory</h2>
                <p>One-click local sandbox sign-in to verify authentication, RBAC roles, and tenant isolation.</p>
              </div>
            </div>

            <div className="persona-list">
              {sessionInfo.testPersonas.map((persona) => {
                const isCurrent = sessionInfo.authenticated && sessionInfo.user?.id === persona.id;
                const isBusy = busyPersonaId === persona.id;
                return (
                  <div className="persona-row" key={persona.id}>
                    <span className="user-avatar">{persona.initials}</span>
                    <div className="persona-copy">
                      <strong>
                        {persona.name}{" "}
                        <span className={`role-chip role-${persona.role}`}>{persona.role}</span>
                      </strong>
                      <small>{persona.email}</small>
                      <small className="persona-org">
                        {persona.title} · {persona.organisationName}
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`button ${isCurrent ? "button-secondary" : "button-primary"} button-small`}
                      disabled={Boolean(busyPersonaId)}
                      onClick={() => signInAsPersona(persona)}
                    >
                      {isBusy ? "Signing in…" : isCurrent ? "Active" : "Sign in"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="persona-footer">
              <span>
                Want to test password sign-up?{" "}
                <Link href="/register" className="inline-link">
                  Create a new account
                </Link>{" "}
                with your own email and password.
              </span>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
