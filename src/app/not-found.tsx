import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";

export default function NotFound() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand">
          <span>
            <Flame size={19} />
          </span>
          <b>
            sajag<span>ops</span>
          </b>
        </div>
        <h1>Page not found</h1>
        <p>The workspace record or route you requested does not exist or may have moved.</p>
        <Link href="/" className="button button-primary auth-submit">
          <ArrowLeft size={15} /> Back to SajagOps workspace
        </Link>
      </section>
    </main>
  );
}
