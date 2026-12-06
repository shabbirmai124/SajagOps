import { NextResponse } from "next/server";
import { z } from "zod";
export {
  isSafeHttpUrl,
  sanitizeCsvCell,
  sanitizeFilename,
  validateEvidenceFileContent,
} from "./safe-input";
export { checkRateLimit, getClientIp, parsePaginationParams, verifySameOrigin } from "./request-guards";

const uuidCheck = z.string().uuid();

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function safeErrorResponse(err: unknown, fallbackMessage: string, status = 500) {
  const correlationId = crypto.randomUUID();
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`[SajagOps:${correlationId}]`, detail);
  return NextResponse.json({ error: fallbackMessage, correlationId }, { status });
}

export type OrgMembership = {
  organisation_id: string;
  role: string;
};

type SupabaseMembershipClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (col: string, val: string) => {
        eq: (col: string, val: string) => { single: () => Promise<{ data: OrgMembership | null; error: unknown }> };
        limit: (n: number) => { single: () => Promise<{ data: OrgMembership | null; error: unknown }> };
      };
    };
  };
};

export async function resolveOrganisationMembership(
  supabase: unknown,
  userId: string,
  requestedOrgId?: string | null
): Promise<OrgMembership | null> {
  const client = supabase as SupabaseMembershipClient;
  if (requestedOrgId) {
    if (!uuidCheck.safeParse(requestedOrgId).success) return null;
    const { data, error } = await client
      .from("memberships")
      .select("organisation_id,role")
      .eq("user_id", userId)
      .eq("organisation_id", requestedOrgId)
      .single();
    if (error || !data) return null;
    return data;
  }

  const { data, error } = await client
    .from("memberships")
    .select("organisation_id,role")
    .eq("user_id", userId)
    .limit(1)
    .single();
  if (error || !data) return null;
  return data;
}
