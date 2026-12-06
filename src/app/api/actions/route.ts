import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { actionSchema, actionUpdateSchema } from "@/lib/validation";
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
    const rl = checkRateLimit(`actions:get:${getClientIp(request)}`, 60, 60_000);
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
      .from("actions")
      .select("id,property_id,evidence_id,title,description,priority,status,due_date,closed_at,created_at")
      .eq("organisation_id", membership.organisation_id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return NextResponse.json({ data, pagination: { limit, offset } });
  } catch (e) {
    return safeErrorResponse(e, "Unable to load corrective actions.");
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
    const rl = checkRateLimit(`actions:post:${getClientIp(request)}`, 30, 60_000);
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

    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid corrective action details" }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to create actions" }, { status: 403 });
    }

    const { data: property } = await supabase
      .from("properties")
      .select("id")
      .eq("id", parsed.data.property_id)
      .eq("organisation_id", membership.organisation_id)
      .single();
    if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });

    if (parsed.data.evidence_id) {
      const { data: evidenceRow } = await supabase
        .from("evidence")
        .select("id")
        .eq("id", parsed.data.evidence_id)
        .eq("organisation_id", membership.organisation_id)
        .single();
      if (!evidenceRow) return NextResponse.json({ error: "Evidence record not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("actions")
      .insert({
        organisation_id: membership.organisation_id,
        property_id: parsed.data.property_id,
        evidence_id: parsed.data.evidence_id || null,
        title: parsed.data.title,
        description: parsed.data.description || null,
        priority: parsed.data.priority,
        due_date: parsed.data.due_date || null,
      })
      .select("id,property_id,evidence_id,title,description,priority,status,due_date,created_at")
      .single();
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: "action.created",
      entity_type: "action",
      entity_id: data.id,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return safeErrorResponse(e, "Unable to create corrective action.");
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
    const rl = checkRateLimit(`actions:patch:${getClientIp(request)}`, 40, 60_000);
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

    const parsed = actionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid corrective action update" }, { status: 400 });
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
      return NextResponse.json({ error: "Insufficient permissions to update actions" }, { status: 403 });
    }

    const updateFields: { status: string; description?: string; closed_at?: string | null } = {
      status: parsed.data.status,
      closed_at: parsed.data.status === "closed" ? new Date().toISOString() : null,
    };
    if (parsed.data.description !== undefined) {
      updateFields.description = parsed.data.description;
    }

    const { data, error } = await supabase
      .from("actions")
      .update(updateFields)
      .eq("id", parsed.data.id)
      .eq("organisation_id", membership.organisation_id)
      .select("id,property_id,title,description,priority,status,due_date,closed_at,updated_at")
      .single();
    if (error || !data) return NextResponse.json({ error: "Corrective action not found" }, { status: 404 });

    await supabase.from("audit_logs").insert({
      organisation_id: membership.organisation_id,
      actor_id: user.id,
      action: `action.${parsed.data.status}`,
      entity_type: "action",
      entity_id: data.id,
    });

    return NextResponse.json({ data });
  } catch (e) {
    return safeErrorResponse(e, "Unable to update corrective action.");
  }
}
