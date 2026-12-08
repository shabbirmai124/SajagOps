"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Flame } from "lucide-react";
import type { WorkspaceRole } from "@/lib/local-auth";

type SessionModePayload = {
  mode: "supabase" | "local";
};

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("owner");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionModePayload | null) => {
        if (data?.mode === "local") setIsLocalMode(true);
      })
      .catch(() => {
        /* Ignore session probe failures */
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, org, email, password, ...(isLocalMode ? { role } : {}) }),
      });
      const payload = (await res.json()) as { error?: string; requiresEmailConfirmation?: boolean };
      if (!res.ok) throw new Error(payload.error || "Unable to create account.");
      if (payload.requiresEmailConfirmation) {
        setInfo("Check your email to confirm your account, then sign in to finish setup.");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">
          <span>
            <Flame size={19} />
          </span>
          <b>
            sajag<span>ops</span>
          </b>
        </div>
        <h1>Create your workspace</h1>
        <p>Start tracking evidence and maintenance across your sites.</p>
        <label>
          Your name
          <input
            required
            minLength={2}
            autoComplete="name"
            placeholder="Farhana Yasmin"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Organisation name
          <input
            required
            minLength={2}
            placeholder="Meghna Knit Composite Ltd"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
          />
        </label>
        {isLocalMode && (
          <label>
            Testing role
            <select value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)}>
              <option value="owner">Owner — Full portfolio &amp; admin access</option>
              <option value="admin">Admin — Site &amp; user administration</option>
              <option value="manager">Manager — Review evidence &amp; actions</option>
              <option value="member">Member — Upload evidence &amp; log findings</option>
              <option value="viewer">Viewer — Read-only audit inspection</option>
            </select>
          </label>
        )}
        <label>
          Work email
          <input
            required
            type="email"
            autoComplete="email"
            placeholder="farhana@company.bd"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            minLength={10}
            autoComplete="new-password"
            placeholder="Minimum 10 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>At least 10 characters.</small>
        </label>
        {error && <div className="form-error">{error}</div>}
        {info && (
          <div className="upload-note">
            <CheckCircle2 size={15} /> {info}
          </div>
        )}
        <button className="button button-primary auth-submit" disabled={busy}>
          {busy ? "Creating workspace…" : "Create account"}
        </button>
        <div className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link> · <Link href="/">Preview workspace</Link>
        </div>
      </form>
    </main>
  );
}
