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
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069<>:"|?*]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return (cleaned || "upload").slice(0, 180);
}

export function validateEvidenceFileContent(
  mimeType: string,
  filename: string,
  bytes: Uint8Array
): { valid: boolean; reason?: string } {
  const allowedExts = MIME_EXTENSIONS[mimeType];
  if (!allowedExts) return { valid: false, reason: "Unsupported file type" };
  if (bytes.length === 0) return { valid: false, reason: "Uploaded file is empty" };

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
    const sample = bytes.slice(0, 2048);
    if (sample.includes(0)) {
      return { valid: false, reason: "Binary content is not allowed in CSV files" };
    }
    const textSample = new TextDecoder("utf-8", { fatal: false }).decode(sample).toLowerCase();
    if (textSample.includes("<script") || textSample.includes("<svg") || textSample.includes("<!doctype html")) {
      return { valid: false, reason: "Active markup is not allowed in CSV files" };
    }
  }

  return { valid: true };
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) in exported CSV cells.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const trimmed = str.replace(/^[\u0000-\u001f]+/, "");
  const needsPrefix = /^[=+\-@\t\r]/.test(trimmed);
  const safe = needsPrefix ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Ensures external/signed URLs use only http(s) schemes and rejects javascript:/data: URIs.
 */
export function isSafeHttpUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
