import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace authentication is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const supabase = await createClient();
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return safeErrorResponse(e, "Unable to sign out.");
  }
}

export async function DELETE(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Workspace backend is not configured." }, { status: 503 });
    }
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const rl = checkRateLimit(`account:delete:${getClientIp(request)}`, 3, 3_600_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const { error: memberDeleteError } = await supabase
      .from("memberships")
      .delete()
      .eq("user_id", user.id);
    if (memberDeleteError) throw memberDeleteError;

    await supabase.auth.signOut();
    return NextResponse.json({
      ok: true,
      message: "Your workspace memberships have been removed and your session has been signed out.",
    });
  } catch (e) {
    return safeErrorResponse(e, "Unable to process account data removal.");
  }
}
