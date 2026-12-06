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
import {
  authenticateLocalUser,
  buildSessionCookieHeader,
  findLocalTestPersona,
} from "@/lib/local-auth";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`auth:login:${getClientIp(request)}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      return NextResponse.json({ ok: true });
    }

    const user = await authenticateLocalUser(parsed.data.email, parsed.data.password);
    if (!user) {
      const isSandboxPersona = Boolean(findLocalTestPersona(parsed.data.email));
      const message = isSandboxPersona
        ? "Built-in test personas use passwordless one-click sign-in on the right panel, or register a new password-protected account."
        : "Invalid email or password.";
      return NextResponse.json({ error: message }, { status: 401 });
    }

    const response = NextResponse.json(
      { ok: true, user },
      { headers: { "Cache-Control": "no-store" } }
    );
    response.headers.append("Set-Cookie", buildSessionCookieHeader(user));
    return response;
  } catch (e) {
    return safeErrorResponse(e, "Unable to sign in right now.");
  }
}
