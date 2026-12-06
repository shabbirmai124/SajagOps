import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { obligationSchema, obligationUpdateSchema } from "@/lib/validation";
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
    const rl = checkRateLimit(`obligations:get:${getClientIp(request)}`, 60, 60_000);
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
      .from("obligations")
      .select("id,property_id,asset_id,contractor_id,title,interval_label,due_date,status,created_at")
      .eq("organisation_id", membership.organisation_id)
      .order("due_date")
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return NextResponse.json({ data, pagination: { limit, offset } });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load obligations.");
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
    const rl = checkRateLimit(`obligations:post:${getClientIp(request)}`, 30, 60_000);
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

    const parsed = obligationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid obligation details" }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to configure obligations" }, { status: 403 });
    }

    const { data: property } = await supabase
      .from("properties")
      .select("id")
      .eq("id", parsed.data.property_id)
      .eq("organisation_id", membership.organisation_id)
      .single();
    if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });

    if (parsed.data.asset_id) {
      const { data: asset } = await supabase
        .from("assets")
        .select("id")
        .eq("id", parsed.data.asset_id)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!asset) return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    if (parsed.data.contractor_id) {
      const { data: contractor } = await supabase
        .from("contractors")
        .select("id")
        .eq("id", parsed.data.contractor_id)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!contractor) return NextResponse.json({ error: "Contractor not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("obligations")
      .insert({
        organisation_id: membership.organisation_id,
        property_id: parsed.data.property_id,
        asset_id: parsed.data.asset_id || null,
        contractor_id: parsed.data.contractor_id || null,
        title: parsed.data.title,
        interval_label: parsed.data.interval_label || null,
        due_date: parsed.data.due_date,
      })
      .select("id,property_id,asset_id,contractor_id,title,interval_label,due_date,status,created_at")
      .single();
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: "obligation.created",
      entity_type: "obligation",
      entity_id: data.id,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return safeErrorResponse(e, "Unable to create obligation.");
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`obligations:patch:${getClientIp(request)}`, 40, 60_000);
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

    const parsed = obligationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid obligation update" }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to update obligations" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("obligations")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id)
      .eq("organisation_id", membership.organisation_id)
      .select("id,property_id,title,due_date,status,updated_at")
      .single();
    if (error || !data) return NextResponse.json({ error: "Obligation not found" }, { status: 404 });

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: `obligation.${parsed.data.status}`,
      entity_type: "obligation",
      entity_id: data.id,
    });

    return NextResponse.json({ data });
  } catch (e) {
    return safeErrorResponse(e, "Unable to update obligation.");
  }
}
