import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { propertySchema } from "@/lib/validation";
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
    const rl = checkRateLimit(`properties:get:${getClientIp(request)}`, 60, 60_000);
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
      .from("properties")
      .select("id,name,address,property_type,jurisdiction,created_at,updated_at")
      .eq("organisation_id", membership.organisation_id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return NextResponse.json({ data, pagination: { limit, offset } });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load properties.");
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
    const rl = checkRateLimit(`properties:post:${getClientIp(request)}`, 30, 60_000);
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

    const parsed = propertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid property details", issues: parsed.error.flatten() }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to create properties" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("properties")
      .insert({ ...parsed.data, organisation_id: membership.organisation_id })
      .select("id,name,address,property_type,jurisdiction,created_at,updated_at")
      .single();
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: "property.created",
      entity_type: "property",
      entity_id: data.id,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return safeErrorResponse(e, "Unable to create property.");
  }
}
