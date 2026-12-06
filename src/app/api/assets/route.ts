import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { assetSchema } from "@/lib/validation";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  parsePaginationParams,
  resolveOrganisationMembership,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";

export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    const rl = checkRateLimit(`assets:get:${getClientIp(request)}`, 60, 60_000);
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
      .from("assets")
      .select("id,property_id,name,category,asset_identifier,manufacturer,model,created_at")
      .eq("organisation_id", membership.organisation_id)
      .order("name")
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return NextResponse.json({ data, pagination: { limit, offset } });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load assets.");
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
    const rl = checkRateLimit(`assets:post:${getClientIp(request)}`, 30, 60_000);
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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const parsed = assetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid asset details" }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to register assets" }, { status: 403 });
    }

    const { data: property } = await supabase
      .from("properties")
      .select("id")
      .eq("id", parsed.data.property_id)
      .eq("organisation_id", membership.organisation_id)
      .single();
    if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });

    const { data, error } = await supabase
      .from("assets")
      .insert({
        organisation_id: membership.organisation_id,
        property_id: parsed.data.property_id,
        name: parsed.data.name,
        category: parsed.data.category,
        asset_identifier: parsed.data.asset_identifier || null,
        manufacturer: parsed.data.manufacturer || null,
        model: parsed.data.model || null,
      })
      .select("id,property_id,name,category,asset_identifier,manufacturer,model,created_at")
      .single();
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: "asset.created",
      entity_type: "asset",
      entity_id: data.id,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return safeErrorResponse(e, "Unable to register asset.");
  }
}
