import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  isSupabaseConfigured,
  safeErrorResponse,
} from "@/lib/security";
import {
  computeInitials,
  getLocalSessionFromRequest,
  getLocalTestPersonas,
  listRegisteredLocalAccountsCount,
  type SessionUser,
  type WorkspaceRole,
} from "@/lib/local-auth";

export async function GET(request: Request) {
  try {
    const rl = checkRateLimit(`auth:session:${getClientIp(request)}`, 120, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json(
          { authenticated: false, mode: "supabase", user: null, testPersonas: [], registeredCount: 0 },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      const { data: membership } = await supabase
        .from("memberships")
        .select("organisation_id,role")
        .eq("user_id", user.id)
        .limit(1)
        .single();

      const fullName =
        (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
        user.email?.split("@")[0] ||
        "Workspace User";

      const roleValue = (membership?.role || "member") as WorkspaceRole;
      const sessionUser: SessionUser = {
        id: user.id,
        name: fullName,
        email: user.email || "",
        initials: computeInitials(fullName),
        role: roleValue,
        title: roleValue.charAt(0).toUpperCase() + roleValue.slice(1),
        organisationId: membership?.organisation_id || "",
        organisationName: "Cloud Workspace",
        jurisdiction: "Bangladesh",
        isTestAccount: false,
      };

      return NextResponse.json(
        { authenticated: true, mode: "supabase", user: sessionUser, testPersonas: [], registeredCount: 0 },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const sessionUser = getLocalSessionFromRequest(request);
    return NextResponse.json(
      {
        authenticated: Boolean(sessionUser),
        mode: "local",
        user: sessionUser,
        testPersonas: getLocalTestPersonas(),
        registeredCount: listRegisteredLocalAccountsCount(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return safeErrorResponse(e, "Unable to verify session state.");
  }
}
