import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ActionsPage() {
  let rows: {
    id: string;
    title: string;
    priority: string;
    status: string;
    due_date: string | null;
    property_id: string;
  }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db
      .from("actions")
      .select("id,title,priority,status,due_date,property_id")
      .order("created_at", { ascending: false });
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Findings &amp; remediation</div>
          <h1>Corrective actions</h1>
          <p className="page-subtitle">Keep each reported finding visible through assignment, work, and verification.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to inspect organisation corrective actions.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Finding / Action</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Target date</th>
                <th>Property</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.priority}</td>
                  <td>{a.status}</td>
                  <td className="num-cell">{a.due_date ?? "—"}</td>
                  <td>
                    <Link href={`/properties/${a.property_id}`}>{a.property_id.slice(0, 8)}…</Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No corrective actions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
