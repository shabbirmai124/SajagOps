import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ObligationsPage() {
  let rows: {
    id: string;
    title: string;
    due_date: string;
    status: string;
    property_id: string;
    interval_label: string | null;
  }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db
      .from("obligations")
      .select("id,title,due_date,status,property_id,interval_label")
      .order("due_date");
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Configured maintenance</div>
          <h1>Obligations</h1>
          <p className="page-subtitle">Schedules are customer and jurisdiction configured; intervals are not universal.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to inspect configured maintenance obligations.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Obligation</th>
                <th>Interval</th>
                <th>Due</th>
                <th>Status</th>
                <th>Property</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>{o.title}</td>
                  <td>{o.interval_label ?? "Configured"}</td>
                  <td className="num-cell">{o.due_date}</td>
                  <td>{o.status}</td>
                  <td>
                    <Link href={`/properties/${o.property_id}`}>{o.property_id.slice(0, 8)}…</Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No obligations configured yet.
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
