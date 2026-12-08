import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/local-auth";
import { AccountActions } from "./account-actions";

export default async function SettingsPage() {
  let orgs: { organisation_id: string; role: string }[] = [];
  let connected = false;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    connected = true;
    const db = await createClient();
    const { data } = await db.from("memberships").select("organisation_id,role");
    orgs = data ?? [];
  } else {
    const cookieStore = await cookies();
    const localUser = verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
    if (localUser) {
      connected = true;
      orgs = [{ organisation_id: `${localUser.organisationName} (${localUser.organisationId})`, role: localUser.role }];
    }
  }

  return (
    <main className="content-wrap">
      <div className="eyebrow">Workspace administration</div>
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
          <p>Sign in to view organisation memberships and role permissions.</p>
        )}
      </section>
      <section className="panel detail-panel">
        <h2>Jurisdiction</h2>
        <p>
          Current workspace jurisdiction: Bangladesh. Configure maintenance obligations against reviewed customer
          requirements, BNBC checklists, and service agreements.
        </p>
      </section>
      <section className="panel detail-panel">
        <h2>Session &amp; data control</h2>
        <AccountActions connected={connected} />
      </section>
    </main>
  );
}
