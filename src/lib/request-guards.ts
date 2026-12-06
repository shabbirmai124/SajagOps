type Bucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded ? forwarded.split(",")[0]?.trim() : request.headers.get("x-real-ip")?.trim();
  if (candidate && /^[0-9a-fA-F:.]{2,45}$/.test(candidate)) {
    return candidate;
  }
  return "unknown";
}

export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, b] of rateBuckets) {
      if (b.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin) return true;
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export function parsePaginationParams(
  request: Request,
  maxLimit = 100,
  defaultLimit = 50
): { limit: number; offset: number } {
  try {
    const url = new URL(request.url);
    const rawLimit = Number.parseInt(url.searchParams.get("limit") || "", 10);
    const rawOffset = Number.parseInt(url.searchParams.get("offset") || "", 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;
    const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.min(rawOffset, 100_000) : 0;
    return { limit, offset };
  } catch {
    return { limit: defaultLimit, offset: 0 };
  }
}
