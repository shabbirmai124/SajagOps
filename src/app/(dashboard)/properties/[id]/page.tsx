import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid();

export default async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) notFound();
  const db = await createClient();
  const { data: property } = await db
    .from("properties")
    .select("id,name,address,jurisdiction")
    .eq("id", id)
    .single();
  if (!property) notFound();
  const [{ data: assets }, { data: obligations }] = await Promise.all([
    db.from("assets").select("id,name,category,asset_identifier").eq("property_id", id),
    db.from("obligations").select("id,title,due_date,status").eq("property_id", id).order("due_date"),
  ]);
  return (
    <main className="content-wrap">
      <div className="eyebrow">PROPERTY PROFILE</div>
      <h1>{property.name}</h1>
      <p className="page-subtitle">
        {property.address} · {property.jurisdiction}
      </p>
      <section className="panel detail-panel">
        <h2>Registered assets</h2>
        {assets?.length ? (
          <ul>
            {assets.map((a) => (
              <li key={a.id}>
                {a.name} · {a.category} {a.asset_identifier && `· ${a.asset_identifier}`}
              </li>
            ))}
          </ul>
        ) : (
          <p>No assets registered.</p>
        )}
      </section>
      <section className="panel detail-panel">
        <h2>Configured obligations</h2>
        {obligations?.length ? (
          <ul>
            {obligations.map((o) => (
              <li key={o.id}>
                {o.title} · due {o.due_date} · {o.status}
              </li>
            ))}
          </ul>
        ) : (
          <p>No obligations configured.</p>
        )}
      </section>
    </main>
  );
}
