import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";
import { buildSessionCookieHeader, registerLocalUser } from "@/lib/local-auth";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  org: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(200),
  role: z.enum(["owner", "admin", "manager", "member", "viewer"]).optional(),
});

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`auth:register:${getClientIp(request)}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all fields with a valid email and a password of at least 10 characters." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.name } },
      });
      if (error || !data.user) {
        return NextResponse.json({ error: "Unable to create account with the details provided." }, { status: 400 });
      }

      if (data.session) {
        const { error: orgError } = await supabase.rpc("create_organisation", { org_name: parsed.data.org });
        if (orgError) throw orgError;
        return NextResponse.json({ ok: true, requiresEmailConfirmation: false }, { status: 201 });
      }

      return NextResponse.json({ ok: true, requiresEmailConfirmation: true }, { status: 201 });
    }

    const created = await registerLocalUser({
      name: parsed.data.name,
      org: parsed.data.org,
      email: parsed.data.email,
      password: parsed.data.password,
      role: parsed.data.role,
    });
    if (!created.ok) {
      return NextResponse.json({ error: created.error }, { status: 409 });
    }

    const response = NextResponse.json(
      { ok: true, requiresEmailConfirmation: false, user: created.user },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
    response.headers.append("Set-Cookie", buildSessionCookieHeader(created.user));
    return response;
  } catch (e) {
    return safeErrorResponse(e, "Unable to create account right now.");
  }
}
