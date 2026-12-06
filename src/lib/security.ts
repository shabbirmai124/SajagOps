import { NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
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

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function safeErrorResponse(err: unknown, fallbackMessage: string, status = 500) {
  const correlationId = crypto.randomUUID();
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`[SajagOps:${correlationId}]`, detail);
  return NextResponse.json({ error: fallbackMessage, correlationId }, { status });
}

const MIME_EXTENSIONS: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
  "text/csv": ["csv"],
};

export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() || "upload";
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_").trim();
  return (cleaned || "upload").slice(0, 180);
}

export function validateEvidenceFileContent(mimeType: string, filename: string, bytes: Uint8Array): { valid: boolean; reason?: string } {
  const allowedExts = MIME_EXTENSIONS[mimeType];
  if (!allowedExts) return { valid: false, reason: "Unsupported file type" };

  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (!allowedExts.includes(ext)) {
    return { valid: false, reason: "File extension does not match declared file type" };
  }

  if (mimeType === "application/pdf") {
    const sig = String.fromCharCode(...bytes.slice(0, 5));
    if (sig !== "%PDF-") return { valid: false, reason: "Invalid PDF signature" };
  } else if (mimeType === "image/png") {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length < 8 || !sig.every((b, i) => bytes[i] === b)) {
      return { valid: false, reason: "Invalid PNG signature" };
    }
  } else if (mimeType === "image/jpeg") {
    if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      return { valid: false, reason: "Invalid JPEG signature" };
    }
  } else if (
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) {
      return { valid: false, reason: "Invalid Office document signature" };
    }
  } else if (mimeType === "text/csv") {
    if (bytes.slice(0, 1024).includes(0)) {
      return { valid: false, reason: "Binary content is not allowed in CSV files" };
    }
  }

  return { valid: true };
}
