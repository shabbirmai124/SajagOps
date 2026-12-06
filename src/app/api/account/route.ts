import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";
import {
  buildClearSessionCookieHeader,
  deleteLocalUser,
  getLocalSessionFromRequest,
} from "@/lib/local-auth";

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      await supabase.auth.signOut();
      return NextResponse.json({ ok: true });
    }

    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
    response.headers.append("Set-Cookie", buildClearSessionCookieHeader());
    return response;
  } catch (e) {
    return safeErrorResponse(e, "Unable to sign out.");
  }
}

export async function DELETE(request: Request) {
  try {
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

    if (isSupabaseConfigured()) {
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
    }

    const sessionUser = getLocalSessionFromRequest(request);
    if (!sessionUser) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    deleteLocalUser(sessionUser.id);
    const response = NextResponse.json(
      {
        ok: true,
        message: "Your session has been signed out and registered account data has been removed.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    response.headers.append("Set-Cookie", buildClearSessionCookieHeader());
    return response;
  } catch (e) {
    return safeErrorResponse(e, "Unable to process account data removal.");
  }
}
