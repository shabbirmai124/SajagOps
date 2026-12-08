import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSafeHttpUrl } from "@/lib/security";

const uuidSchema = z.string().uuid();

export default async function EvidenceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) notFound();
  const db = await createClient();
  const { data: e } = await db
    .from("evidence")
    .select("id,original_filename,received_at,byte_size,sha256,status,storage_path")
    .eq("id", id)
    .single();
  if (!e) notFound();
  const { data: link } = await db.storage.from("evidence").createSignedUrl(e.storage_path, 60);
  const safeSignedUrl = isSafeHttpUrl(link?.signedUrl) ? link?.signedUrl : null;
  return (
    <main className="content-wrap">
      <div className="eyebrow">Evidence record</div>
      <h1>{e.original_filename}</h1>
      <p className="page-subtitle">
        Received {new Date(e.received_at).toLocaleString()} · {e.byte_size} bytes · SHA-256 {e.sha256}
      </p>
      <section className="panel detail-panel">
        <h2>Review status: {e.status}</h2>
        <p>
          Original submitted file is retained unchanged. Human review is required before accepting this record as
          evidence.
        </p>
        {safeSignedUrl && (
          <a href={safeSignedUrl} target="_blank" rel="noopener noreferrer">
            Open private file (expires in 60 seconds)
          </a>
        )}
      </section>
    </main>
  );
}
