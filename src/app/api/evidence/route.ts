import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  parsePaginationParams,
  resolveOrganisationMembership,
  safeErrorResponse,
  sanitizeFilename,
  validateEvidenceFileContent,
  verifySameOrigin,
} from "@/lib/security";

const allowed = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
]);
const uuidSchema = z.string().uuid();

export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    const rl = checkRateLimit(`evidence:get:${getClientIp(request)}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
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

    const { limit, offset } = parsePaginationParams(request);
    const { data, error } = await supabase
      .from("evidence")
      .select(
        "id,property_id,obligation_id,contractor_id,original_filename,mime_type,byte_size,sha256,status,received_at,reviewed_at,properties(name),contractors(name)"
      )
      .eq("organisation_id", membership.organisation_id)
      .order("received_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return NextResponse.json({ data, pagination: { limit, offset } });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load evidence records.");
  }
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`evidence:post:${getClientIp(request)}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Upload rate limit reached. Please wait before uploading again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const form = await request.formData();
    const file = form.get("file");
    const rawPropertyId = String(form.get("property_id") || "").trim();
    const rawObligationId = String(form.get("obligation_id") || "").trim();
    const rawContractorId = String(form.get("contractor_id") || "").trim();

    if (rawPropertyId && !uuidSchema.safeParse(rawPropertyId).success) {
      return NextResponse.json({ error: "Invalid property identifier" }, { status: 400 });
    }
    if (rawObligationId && !uuidSchema.safeParse(rawObligationId).success) {
      return NextResponse.json({ error: "Invalid obligation identifier" }, { status: 400 });
    }
    if (rawContractorId && !uuidSchema.safeParse(rawContractorId).success) {
      return NextResponse.json({ error: "Invalid contractor identifier" }, { status: 400 });
    }

    if (!(file instanceof File) || !file.size || file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "A file up to 20 MB is required" }, { status: 400 });
    }
    if (!allowed.has(file.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
    }

    const safeName = sanitizeFilename(file.name);
    const bytes = await file.arrayBuffer();
    const contentCheck = validateEvidenceFileContent(file.type, safeName, new Uint8Array(bytes));
    if (!contentCheck.valid) {
      return NextResponse.json({ error: contentCheck.reason || "Invalid file contents" }, { status: 415 });
    }

    const membership = await resolveOrganisationMembership(
      supabase,
      user.id,
      request.headers.get("x-organisation-id")
    );
    if (!membership) {
      return NextResponse.json({ error: "No organisation membership" }, { status: 403 });
    }
    if (!["owner", "admin", "manager", "member"].includes(membership.role)) {
      return NextResponse.json({ error: "Insufficient permissions to upload evidence" }, { status: 403 });
    }

    if (rawPropertyId) {
      const { data: property } = await supabase
        .from("properties")
        .select("id")
        .eq("id", rawPropertyId)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (rawObligationId) {
      const { data: obligation } = await supabase
        .from("obligations")
        .select("id")
        .eq("id", rawObligationId)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!obligation) return NextResponse.json({ error: "Obligation not found" }, { status: 404 });
    }

    if (rawContractorId) {
      const { data: contractor } = await supabase
        .from("contractors")
        .select("id")
        .eq("id", rawContractorId)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!contractor) return NextResponse.json({ error: "Contractor not found" }, { status: 404 });
    }

    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const sha256 = Array.from(new Uint8Array(digest))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    const id = crypto.randomUUID();
    const path = `${membership.organisation_id}/${id}/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("evidence")
      .upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;

    const { data, error } = await supabase
      .from("evidence")
      .insert({
        id,
        organisation_id: membership.organisation_id,
        property_id: rawPropertyId || null,
        obligation_id: rawObligationId || null,
        contractor_id: rawContractorId || null,
        original_filename: safeName,
        storage_path: path,
        mime_type: file.type,
        byte_size: file.size,
        sha256,
      })
      .select(
        "id,property_id,obligation_id,contractor_id,original_filename,mime_type,byte_size,sha256,status,received_at,reviewed_at"
      )
      .single();

    if (error) {
      await supabase.storage.from("evidence").remove([path]);
      throw error;
    }

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: "evidence.uploaded",
      entity_type: "evidence",
      entity_id: id,
      details: { sha256, original_filename: safeName },
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return safeErrorResponse(e, "Upload failed. Please try again.");
  }
}
