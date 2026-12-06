import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ContractorsPage() {
  let rows: { id: string; name: string; email: string | null; service_categories: string[] }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db
      .from("contractors")
      .select("id,name,email,service_categories")
      .order("name");
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SERVICE PROVIDERS</div>
          <h1>Contractors</h1>
          <p className="page-subtitle">External providers and their recorded service categories.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to inspect external contractor records.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>CONTRACTOR</th>
                <th>EMAIL</th>
                <th>SERVICE CATEGORIES</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email ?? "—"}</td>
                  <td>{c.service_categories.join(", ") || "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-state">
                    No contractors added yet.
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
