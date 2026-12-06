"use client";

import Link from "next/link";
import { Flame, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="auth-shell">
      <section className="auth-card" role="alert">
        <div className="auth-brand">
          <span>
            <Flame size={19} />
          </span>
          <b>
            sajag<span>ops</span>
          </b>
        </div>
        <h1>Something went wrong</h1>
        <p>
          An unexpected error interrupted this view. No workspace records were altered; you can retry or return to the
          portfolio overview.
        </p>
        <div className="account-actions-row">
          <button type="button" className="button button-primary" onClick={() => reset()}>
            <RotateCcw size={15} /> Try again
          </button>
          <Link href="/" className="button button-secondary">
            Return to overview
          </Link>
        </div>
      </section>
    </main>
  );
}
