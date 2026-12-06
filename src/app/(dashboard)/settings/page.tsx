import { createClient } from "@/lib/supabase/server";
import { AccountActions } from "./account-actions";

export default async function SettingsPage() {
  let orgs: { organisation_id: string; role: string }[] = [];
  let connected = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db.from("memberships").select("organisation_id,role");
    orgs = data ?? [];
  }
  return (
    <main className="content-wrap">
      <div className="eyebrow">WORKSPACE ADMINISTRATION</div>
      <h1>Settings</h1>
      <p className="page-subtitle">Organisation membership and workspace configuration.</p>
      <section className="panel detail-panel">
        <h2>Your memberships</h2>
        {orgs.length ? (
          <ul>
            {orgs.map((x) => (
              <li key={x.organisation_id}>
                {x.organisation_id} · {x.role}
              </li>
            ))}
          </ul>
        ) : (
          <p>Connect Supabase and sign in to load memberships.</p>
        )}
      </section>
      <section className="panel detail-panel">
        <h2>Jurisdiction</h2>
        <p>
          Current pilot workspace: England. Configure maintenance obligations against reviewed customer requirements and
          service agreements.
        </p>
      </section>
      <section className="panel detail-panel">
        <h2>Session & data control</h2>
        <AccountActions connected={connected} />
      </section>
    </main>
  );
}
