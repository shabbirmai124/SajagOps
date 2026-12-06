"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flame } from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, org, email, password }),
      });
      const payload = (await res.json()) as { error?: string; requiresEmailConfirmation?: boolean };
      if (!res.ok) throw new Error(payload.error || "Unable to create account.");
      if (payload.requiresEmailConfirmation) {
        setError("Check your email to confirm your account, then sign in to finish setup.");
      } else {
        router.push("/dashboard");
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
          <input required minLength={2} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Organisation name
          <input required minLength={2} value={org} onChange={(e) => setOrg(e.target.value)} />
        </label>
        <label>
          Work email
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>At least 10 characters.</small>
        </label>
        {error && <div className="form-error">{error}</div>}
        <button className="button button-primary auth-submit" disabled={busy}>
          {busy ? "Creating workspace…" : "Create account"}
        </button>
        <div className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </div>
      </form>
    </main>
  );
}
