"use client";
import Link from "next/link";
import { useState } from "react";
import { Flame } from "lucide-react";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(payload.error || "Unable to send reset email.");
      setStatus(payload.message || "If an account exists for that email, a reset link has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reset email.");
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
        <h1>Reset your password</h1>
        <p>Enter your work email to receive a single-use password reset link.</p>
        <label>
          Work email
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {error && <div className="form-error">{error}</div>}
        {status && <div className="upload-note">{status}</div>}
        <button className="button button-primary auth-submit" disabled={busy}>
          {busy ? "Sending link…" : "Send reset link"}
        </button>
        <div className="auth-switch">
          Remembered your password? <Link href="/login">Back to sign in</Link>
        </div>
      </form>
    </main>
  );
}
