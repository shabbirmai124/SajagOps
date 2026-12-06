import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function PropertiesPage() {
  let rows: { id: string; name: string; address: string; property_type: string }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db.from("properties").select("id,name,address,property_type").order("name");
    rows = data ?? [];
  }

  return (
    <main className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PROPERTY REGISTER</div>
          <h1>Properties &amp; sites</h1>
          <p className="page-subtitle">Manage properties in your organisation workspace.</p>
        </div>
        <Link href="/" className="button button-secondary">
          Return to workspace
        </Link>
      </div>
      {!connected ? (
        <section className="panel detail-panel">
          <p>Connect Supabase to load organisation properties.</p>
        </section>
      ) : rows.length === 0 ? (
        <section className="panel detail-panel">
          <p>No properties yet. Add your first property through the API or workspace.</p>
        </section>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>PROPERTY</th>
                <th>TYPE</th>
                <th>ADDRESS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/properties/${p.id}`}>{p.name}</Link>
                  </td>
                  <td>{p.property_type}</td>
                  <td>{p.address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
