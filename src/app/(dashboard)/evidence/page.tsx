import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function EvidencePage() {
  let rows: { id: string; original_filename: string; status: string; received_at: string }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db
      .from("evidence")
      .select("id,original_filename,status,received_at")
      .order("received_at", { ascending: false });
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOCUMENT RECORDS</div>
          <h1>Evidence inbox</h1>
          <p className="page-subtitle">Submitted records remain separate from reviewed evidence.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to inspect submitted evidence records.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>ORIGINAL FILE</th>
                <th>RECEIVED</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`/evidence/${e.id}`}>{e.original_filename}</Link>
                  </td>
                  <td className="num-cell">{new Date(e.received_at).toLocaleString()}</td>
                  <td>{e.status}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-state">
                    No submitted evidence records yet.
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
