"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AccountActions({ connected }: { connected: boolean }) {
  const [status, setStatus] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function signOut() {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/api/account", { method: "POST" });
      if (!res.ok) throw new Error("Unable to sign out.");
      router.push("/login");
      router.refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Unable to sign out.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccountData() {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const payload = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(payload.error || "Unable to remove workspace data.");
      router.push("/login");
      router.refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Unable to remove workspace data.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (!connected) {
    return <p>Connect Supabase and sign in to manage session and account deletion settings.</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", alignItems: "flex-start" }}>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button type="button" className="button button-secondary" disabled={busy} onClick={signOut}>
          Sign out
        </button>
        {!confirming ? (
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            Remove my workspace access
          </button>
        ) : (
          <>
            <button type="button" className="button button-primary" disabled={busy} onClick={deleteAccountData}>
              {busy ? "Removing…" : "Confirm removal"}
            </button>
            <button type="button" className="button button-secondary" disabled={busy} onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </>
        )}
      </div>
      {status && <p className="form-error">{status}</p>}
    </div>
  );
}
