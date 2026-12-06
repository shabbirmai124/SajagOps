import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isSafeHttpUrl,
  sanitizeCsvCell,
  sanitizeFilename,
  validateEvidenceFileContent,
} from "../src/lib/safe-input.ts";
import {
  checkRateLimit,
  getClientIp,
  parsePaginationParams,
  verifySameOrigin,
} from "../src/lib/request-guards.ts";
import {
  actionSchema,
  contractorSchema,
  evidenceReviewSchema,
  obligationSchema,
  propertySchema,
  uuidSchema,
} from "../src/lib/validation.ts";
import {
  authenticateLocalUser,
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  deleteLocalUser,
  getLocalTestPersonas,
  hashPassword,
  registerLocalUser,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/local-auth.ts";

describe("File Upload & Filename Security", () => {
  it("strips path traversal segments, null bytes, and Unicode bidi overrides", () => {
    const evil = "../../etc/passwd\u0000\u202efd.pdf";
    const cleaned = sanitizeFilename(evil);
    assert.equal(cleaned.includes(".."), false);
    assert.equal(cleaned.includes("/"), false);
    assert.equal(cleaned.includes("\u202e"), false);
    assert.equal(cleaned.includes("\u0000"), false);
    assert.equal(cleaned, "passwd__fd.pdf");
  });

  it("strips leading dots so hidden dotfiles cannot be written", () => {
    assert.equal(sanitizeFilename("...htaccess"), "htaccess");
  });

  it("rejects HTML/script masquerading as a PDF file", () => {
    const fakePdf = new TextEncoder().encode("<script>alert(1)</script>");
    const res = validateEvidenceFileContent("application/pdf", "report.pdf", fakePdf);
    assert.equal(res.valid, false);
    assert.match(res.reason || "", /Invalid PDF signature/i);
  });

  it("accepts a genuine PDF header matching .pdf extension", () => {
    const validPdf = new TextEncoder().encode("%PDF-1.7\n1 0 obj");
    const res = validateEvidenceFileContent("application/pdf", "alarm-service.pdf", validPdf);
    assert.equal(res.valid, true);
  });

  it("rejects PNG magic-byte mismatches and mismatched extensions", () => {
    const fakePng = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]); // PE EXE header
    const res = validateEvidenceFileContent("image/png", "photo.png", fakePng);
    assert.equal(res.valid, false);

    const extMismatch = validateEvidenceFileContent(
      "image/png",
      "photo.jpg",
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
    assert.equal(extMismatch.valid, false);
  });

  it("rejects binary null bytes and embedded script/SVG tags in CSV uploads", () => {
    const binaryCsv = new Uint8Array([0x41, 0x2c, 0x00, 0x42]);
    assert.equal(validateEvidenceFileContent("text/csv", "register.csv", binaryCsv).valid, false);

    const xssCsv = new TextEncoder().encode('id,notes\n1,"<svg onload=alert(1)>"');
    assert.equal(validateEvidenceFileContent("text/csv", "register.csv", xssCsv).valid, false);

    const cleanCsv = new TextEncoder().encode("id,property,status\n1,Meridian House,Reviewed\n");
    assert.equal(validateEvidenceFileContent("text/csv", "register.csv", cleanCsv).valid, true);
  });
});

describe("CSV Formula Injection & Safe URL Guards", () => {
  it("neutralizes dangerous leading formula characters and preserves RFC 4180 CSV quoting", () => {
    assert.equal(sanitizeCsvCell("=cmd|'/C calc'!A0"), `"'=cmd|'/C calc'!A0"`);
    assert.equal(sanitizeCsvCell("+1+1"), `"'+1+1"`);
    assert.equal(sanitizeCsvCell("-2+3"), `"'-2+3"`);
    assert.equal(sanitizeCsvCell("@SUM(1+1)"), `"'@SUM(1+1)"`);
    assert.equal(sanitizeCsvCell("\t=1+1"), `"'	=1+1"`);
    assert.equal(sanitizeCsvCell("\r=cmd"), `"'\r=cmd"`);
    assert.equal(sanitizeCsvCell('Safe "Text"'), '"Safe ""Text"""');
    assert.equal(sanitizeCsvCell("Line 1,\nLine 2"), '"Line 1,\nLine 2"');
  });

  it("allows only http/https URLs and blocks javascript/data schemes", () => {
    assert.equal(isSafeHttpUrl("https://project.supabase.co/storage/v1/object/sign/evidence/doc.pdf"), true);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpUrl("data:text/html,<script>alert(1)</script>"), false);
    assert.equal(isSafeHttpUrl(""), false);
  });
});

describe("CSRF Origin Check, IP Normalization & Rate Limiting", () => {
  it("rejects cross-origin state-changing requests and accepts matching hosts", () => {
    const badReq = new Request("https://sajagops.app/api/properties", {
      method: "POST",
      headers: { origin: "https://attacker.example", host: "sajagops.app" },
    });
    assert.equal(verifySameOrigin(badReq), false);

    const goodReq = new Request("https://sajagops.app/api/properties", {
      method: "POST",
      headers: { origin: "https://sajagops.app", "x-forwarded-host": "sajagops.app" },
    });
    assert.equal(verifySameOrigin(goodReq), true);
  });

  it("ignores malformed IP header values to prevent rate-limit key poisoning", () => {
    const spoofed = new Request("https://sajagops.app/api/auth/login", {
      headers: { "x-forwarded-for": "<script>alert(1)</script>" },
    });
    assert.equal(getClientIp(spoofed), "unknown");

    const valid = new Request("https://sajagops.app/api/auth/login", {
      headers: { "x-forwarded-for": "203.0.113.42, 10.0.0.1" },
    });
    assert.equal(getClientIp(valid), "203.0.113.42");
  });

  it("blocks requests exceeding the configured rate limit", () => {
    const key = `test:limit:${crypto.randomUUID()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    const blocked = checkRateLimit(key, 2, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);
  });
  it("isolates rate-limit buckets across distinct route prefixes for the same IP", () => {
    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 10}`;
    const loginKey = `auth:login:${ip}`;
    const evidenceKey = `evidence:get:${ip}`;
    assert.equal(checkRateLimit(loginKey, 1, 60_000).allowed, true);
    assert.equal(checkRateLimit(loginKey, 1, 60_000).allowed, false);
    assert.equal(checkRateLimit(evidenceKey, 1, 60_000).allowed, true);
  });
});

describe("Pagination Bounds & Input Validation Schemas", () => {
  it("clamps pagination parameters and defaults negative or non-numeric values", () => {
    const defaults = parsePaginationParams(new Request("https://sajagops.app/api/properties"));
    assert.deepEqual(defaults, { limit: 50, offset: 0 });

    const clamped = parsePaginationParams(
      new Request("https://sajagops.app/api/properties?limit=9999&offset=500000")
    );
    assert.deepEqual(clamped, { limit: 100, offset: 100_000 });

    const invalid = parsePaginationParams(
      new Request("https://sajagops.app/api/properties?limit=-10&offset=abc")
    );
    assert.deepEqual(invalid, { limit: 50, offset: 0 });
  });

  it("rejects malformed UUIDs and SQL-like route parameters", () => {
    assert.equal(uuidSchema.safeParse("' OR 1=1 --").success, false);
    assert.equal(uuidSchema.safeParse("../../../etc/passwd").success, false);
    assert.equal(uuidSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success, true);
  });

  it("enforces strict enums, email formats, and ISO date rules", () => {
    assert.equal(evidenceReviewSchema.safeParse({ status: "needs_review" }).success, false);
    assert.equal(evidenceReviewSchema.safeParse({ status: "accepted" }).success, true);
    assert.equal(
      actionSchema.safeParse({
        property_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "Replace faulty sounder",
        priority: "critical",
      }).success,
      false
    );
    assert.equal(
      propertySchema.safeParse({
        name: "Meridian House",
        address: "18 Bishopsgate, London",
        jurisdiction: "England",
      }).success,
      true
    );
    assert.equal(
      contractorSchema.safeParse({
        name: "Apex Fire Engineering",
        email: "not-an-email",
      }).success,
      false
    );
    assert.equal(
      contractorSchema.safeParse({
        name: "Apex Fire Engineering",
        email: "",
      }).success,
      true
    );
    assert.equal(
      obligationSchema.safeParse({
        property_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "6-month alarm inspection",
        due_date: "15-10-2026",
      }).success,
      false
    );
    assert.equal(
      obligationSchema.safeParse({
        property_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "6-month alarm inspection",
        due_date: "2026-10-15",
      }).success,
      true
    );
  });
});

describe("Authentication, Password Hashing & Session Integrity", () => {
  it("hashes and verifies passwords with scrypt and rejects incorrect passwords", async () => {
    const hash = await hashPassword("Sup3rS3cure!Pass");
    assert.ok(hash.includes(":"));
    assert.equal(await verifyPassword("Sup3rS3cure!Pass", hash), true);
    assert.equal(await verifyPassword("WrongPassword", hash), false);
  });

  it("signs session tokens, rejects tampered signatures, and rejects expired tokens", () => {
    const persona = getLocalTestPersonas()[0];
    const token = signSessionToken(persona, 60_000);
    const verified = verifySessionToken(token);
    assert.equal(verified?.email, persona.email);

    const [payload, sig] = token.split(".");
    const tampered = `${payload}.${sig.slice(0, -2)}XX`;
    assert.equal(verifySessionToken(tampered), null);

    const expiredToken = signSessionToken(persona, -1000);
    assert.equal(verifySessionToken(expiredToken), null);
  });

  it("registers, authenticates, blocks duplicate emails, and deletes local accounts", async () => {
    const testEmail = `qa-${crypto.randomUUID().slice(0, 8)}@northstar.example`;
    const reg = await registerLocalUser({
      name: "QA Reviewer",
      org: "QA Holdings",
      email: testEmail,
      password: "ValidPassword123!",
      role: "manager",
    });
    assert.equal(reg.ok, true);
    if (!reg.ok) return;

    assert.equal(reg.user.role, "manager");
    assert.equal(reg.user.initials, "QR");

    const dup = await registerLocalUser({
      name: "QA Duplicate",
      org: "QA Holdings",
      email: testEmail,
      password: "ValidPassword123!",
    });
    assert.equal(dup.ok, false);

    const authed = await authenticateLocalUser(testEmail, "ValidPassword123!");
    assert.equal(authed?.id, reg.user.id);
    assert.equal(await authenticateLocalUser(testEmail, "WrongPassword!"), null);

    const cookie = buildSessionCookieHeader(reg.user);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=None/);
    assert.match(cookie, /Secure/);
    assert.match(cookie, /Partitioned/);

    const cleared = buildClearSessionCookieHeader();
    assert.match(cleared, /Max-Age=0/);

    assert.equal(deleteLocalUser(reg.user.id), true);
    assert.equal(await authenticateLocalUser(testEmail, "ValidPassword123!"), null);
  });

  it("exposes all 5 RBAC test personas across owner, admin, manager, member, and viewer roles", () => {
    const roles = new Set(getLocalTestPersonas().map((p) => p.role));
    assert.deepEqual([...roles].sort(), ["admin", "manager", "member", "owner", "viewer"]);
  });
});
