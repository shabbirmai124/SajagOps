import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { evidenceReviewSchema, uuidSchema } from "@/lib/validation";
import {
  checkRateLimit,
  getClientIp,
  isSafeHttpUrl,
  isSupabaseConfigured,
  resolveOrganisationMembership,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    const rl = checkRateLimit(`evidence:get-one:${getClientIp(request)}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid evidence identifier" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const membership = await resolveOrganisationMembership(
      supabase,
      user.id,
      request.headers.get("x-organisation-id")
    );
    if (!membership) {
      return NextResponse.json({ error: "No organisation membership" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("evidence")
      .select(
        "id,property_id,obligation_id,contractor_id,original_filename,storage_path,mime_type,byte_size,sha256,status,received_at,reviewed_by,reviewed_at"
      )
      .eq("id", id)
      .eq("organisation_id", membership.organisation_id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Evidence record not found" }, { status: 404 });
    }

    const { data: signedData } = await supabase.storage
      .from("evidence")
      .createSignedUrl(data.storage_path, 60);

    const signedUrl =
      signedData?.signedUrl && isSafeHttpUrl(signedData.signedUrl) ? signedData.signedUrl : null;

    const safeRecord = {
      id: data.id,
      property_id: data.property_id,
      obligation_id: data.obligation_id,
      contractor_id: data.contractor_id,
      original_filename: data.original_filename,
      mime_type: data.mime_type,
      byte_size: data.byte_size,
      sha256: data.sha256,
      status: data.status,
      received_at: data.received_at,
      reviewed_by: data.reviewed_by,
      reviewed_at: data.reviewed_at,
    };

    return NextResponse.json({ data: safeRecord, signedUrl });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load evidence record.");
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`evidence:patch:${getClientIp(request)}`, 40, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid evidence identifier" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const parsed = evidenceReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
    }

    const membership = await resolveOrganisationMembership(
      supabase,
      user.id,
      request.headers.get("x-organisation-id")
    );
    if (!membership) {
      return NextResponse.json({ error: "No organisation membership" }, { status: 403 });
    }
    if (!["owner", "admin", "manager"].includes(membership.role)) {
      return NextResponse.json({ error: "Insufficient permissions to review evidence" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("evidence")
      .update({
        status: parsed.data.status,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("organisation_id", membership.organisation_id)
      .select("id,property_id,obligation_id,original_filename,status,reviewed_at")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Evidence record not found" }, { status: 404 });
    }

    if (parsed.data.status === "accepted" && data.obligation_id) {
      await supabase
        .from("obligations")
        .update({ status: "accepted" })
        .eq("id", data.obligation_id)
        .eq("organisation_id", membership.organisation_id);
    }

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: `evidence.${parsed.data.status}`,
      entity_type: "evidence",
      entity_id: data.id,
    });

    return NextResponse.json({ data });
  } catch (e) {
    return safeErrorResponse(e, "Unable to update evidence review status.");
  }
}
