import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";
import { buildSessionCookieHeader, findLocalTestPersona } from "@/lib/local-auth";

const demoLoginSchema = z.object({
  personaId: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  try {
    if (isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Test persona sign-in is disabled when cloud authentication is enabled." },
        { status: 403 }
      );
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`auth:demo-login:${getClientIp(request)}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many test sign-in requests. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const parsed = demoLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please select a valid test user." }, { status: 400 });
    }

    const persona = findLocalTestPersona(parsed.data.personaId);
    if (!persona) {
      return NextResponse.json({ error: "Test user not found." }, { status: 404 });
    }

    const response = NextResponse.json(
      { ok: true, user: persona },
      { headers: { "Cache-Control": "no-store" } }
    );
    response.headers.append("Set-Cookie", buildSessionCookieHeader(persona));
    return response;
  } catch (e) {
    return safeErrorResponse(e, "Unable to sign in with test user.");
  }
}
