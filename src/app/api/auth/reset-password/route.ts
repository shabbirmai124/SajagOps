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

const resetSchema = z.object({
  email: z.string().trim().email().max(254),
});

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace authentication is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    const rl = checkRateLimit(`auth:reset:${getClientIp(request)}`, 3, 3_600_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Password reset limit reached. Please wait before requesting another link." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid work email address." }, { status: 400 });
    }

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const redirectTo = host ? `${proto}://${host}/login` : undefined;

    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, redirectTo ? { redirectTo } : undefined);

    // Always return a uniform neutral response to prevent account enumeration
    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (e) {
    return safeErrorResponse(e, "Unable to process password reset right now.");
  }
}
