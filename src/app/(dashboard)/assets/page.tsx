import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AssetsPage() {
  let rows: {
    id: string;
    name: string;
    category: string;
    asset_identifier: string | null;
    property_id: string;
  }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db
      .from("assets")
      .select("id,name,category,asset_identifier,property_id")
      .order("name");
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Equipment register</div>
          <h1>Assets</h1>
          <p className="page-subtitle">Track equipment identity and history across your properties.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to inspect registered equipment assets.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Asset</th>
                <th>Category</th>
                <th>Identifier</th>
                <th>Property</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.category}</td>
                  <td className="num-cell">{a.asset_identifier ?? "—"}</td>
                  <td>
                    <Link href={`/properties/${a.property_id}`}>{a.property_id.slice(0, 8)}…</Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-state">
                    No fire or life-safety assets registered yet.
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
