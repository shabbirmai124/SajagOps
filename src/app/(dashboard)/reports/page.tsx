import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ReportsPage() {
  let stats = { properties: 0, overdue: 0, review: 0, openActions: 0 };
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const db = await createClient();
    const today = new Date().toISOString().slice(0, 10);
    const [p, o, e, a] = await Promise.all([
      db.from("properties").select("id", { count: "exact", head: true }),
      db.from("obligations").select("id", { count: "exact", head: true }).lt("due_date", today).neq("status", "accepted"),
      db.from("evidence").select("id", { count: "exact", head: true }).eq("status", "needs_review"),
      db.from("actions").select("id", { count: "exact", head: true }).neq("status", "closed"),
    ]);
    stats = {
      properties: p.count ?? 0,
      overdue: o.count ?? 0,
      review: e.count ?? 0,
      openActions: a.count ?? 0,
    };
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PORTFOLIO REPORTING</div>
          <h1>Reports</h1>
          <p className="page-subtitle">Operational record counts. These are not a legal compliance determination.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      <div className="metrics-grid">
        {Object.entries(stats).map(([k, v]) => (
          <article className="metric-card" key={k}>
            <span className="metric-label">{k.replace(/[A-Z]/g, (m) => ` ${m.toLowerCase()}`)}</span>
            <div className="metric-value num-cell">{v}</div>
          </article>
        ))}
      </div>
      <p className="pack-disclaimer">
        Evidence packs support audits and internal assurance reviews. Always confirm configured obligations with a
        competent fire-safety professional.
      </p>
    </main>
  );
}
