import { createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

export type WorkspaceRole = "owner" | "admin" | "manager" | "member" | "viewer";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: WorkspaceRole;
  title: string;
  organisationId: string;
  organisationName: string;
  jurisdiction: string;
  isTestAccount: boolean;
}

interface StoredLocalUser extends SessionUser {
  passwordHash: string;
}

interface LocalAuthStore {
  secret: string;
  usersByEmail: Map<string, StoredLocalUser>;
  usersById: Map<string, StoredLocalUser>;
}

declare global {
  var __sajagopsLocalAuth: LocalAuthStore | undefined;
}

export const SESSION_COOKIE_NAME = "sajagops_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export const LOCAL_TEST_PERSONAS: SessionUser[] = [
  {
    id: "usr-shabbir-owner",
    name: "Md Shabbir Mia",
    email: "shabbirmia520@gmail.com",
    initials: "MS",
    role: "owner",
    title: "Portfolio Owner",
    organisationId: "org-bengal-apparel",
    organisationName: "Bengal Apparel & Knitwear Ltd",
    jurisdiction: "Bangladesh",
    isTestAccount: true,
  },
  {
    id: "usr-ayesha-manager",
    name: "Ayesha Rahman",
    email: "ayesha.rahman@bengalapparel.example",
    initials: "AR",
    role: "manager",
    title: "Fire Safety Manager",
    organisationId: "org-bengal-apparel",
    organisationName: "Bengal Apparel & Knitwear Ltd",
    jurisdiction: "Bangladesh",
    isTestAccount: true,
  },
  {
    id: "usr-david-admin",
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed@bengalapparel.example",
    initials: "TA",
    role: "admin",
    title: "Lead Safety Inspector",
    organisationId: "org-bengal-apparel",
    organisationName: "Bengal Apparel & Knitwear Ltd",
    jurisdiction: "Bangladesh",
    isTestAccount: true,
  },
  {
    id: "usr-priya-member",
    name: "Nusrat Jahan",
    email: "nusrat.jahan@padmaholdings.example",
    initials: "NJ",
    role: "member",
    title: "Facility Technician",
    organisationId: "org-padma-holdings",
    organisationName: "Padma Commercial & Medical Holdings",
    jurisdiction: "Bangladesh",
    isTestAccount: true,
  },
  {
    id: "usr-oliver-viewer",
    name: "Kamrul Hasan",
    email: "kamrul.hasan@audit.example",
    initials: "KH",
    role: "viewer",
    title: "External Auditor (Read-only)",
    organisationId: "org-bengal-apparel",
    organisationName: "Bengal Apparel & Knitwear Ltd",
    jurisdiction: "Bangladesh",
    isTestAccount: true,
  },
];

function getStore(): LocalAuthStore {
  if (!globalThis.__sajagopsLocalAuth) {
    globalThis.__sajagopsLocalAuth = {
      secret: process.env.SESSION_SECRET?.trim() || randomBytes(32).toString("hex"),
      usersByEmail: new Map<string, StoredLocalUser>(),
      usersById: new Map<string, StoredLocalUser>(),
    };
  }
  return globalThis.__sajagopsLocalAuth;
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "SO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  if (!salt || !hex) return false;
  try {
    const expected = Buffer.from(hex, "hex");
    const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export function getLocalTestPersonas(): SessionUser[] {
  return LOCAL_TEST_PERSONAS;
}

export function findLocalTestPersona(identifier: string): SessionUser | null {
  const normalized = identifier.trim().toLowerCase();
  return (
    LOCAL_TEST_PERSONAS.find(
      (p) => p.id.toLowerCase() === normalized || p.email.toLowerCase() === normalized
    ) || null
  );
}

export async function registerLocalUser(input: {
  name: string;
  org: string;
  email: string;
  password: string;
  role?: WorkspaceRole;
}): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const store = getStore();
  const normalizedEmail = input.email.trim().toLowerCase();

  if (store.usersByEmail.has(normalizedEmail) || findLocalTestPersona(normalizedEmail)) {
    return { ok: false, error: "An account with this email already exists. Try signing in instead." };
  }

  const passwordHash = await hashPassword(input.password);
  const cleanName = input.name.trim();
  const cleanOrg = input.org.trim();
  const orgSlug = cleanOrg
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32);
  const user: StoredLocalUser = {
    id: `usr-${randomUUID().slice(0, 12)}`,
    name: cleanName,
    email: normalizedEmail,
    initials: computeInitials(cleanName),
    role: input.role || "owner",
    title: input.role === "viewer" ? "Auditor" : input.role === "member" ? "Team Member" : "Workspace Owner",
    organisationId: `org-${orgSlug || randomUUID().slice(0, 8)}`,
    organisationName: cleanOrg,
    jurisdiction: "Bangladesh",
    isTestAccount: false,
    passwordHash,
  };

  store.usersByEmail.set(normalizedEmail, user);
  store.usersById.set(user.id, user);

  const { passwordHash: ignoredHash, ...publicUser } = user;
  void ignoredHash;
  return { ok: true, user: publicUser };
}

export async function authenticateLocalUser(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const store = getStore();
  const normalizedEmail = email.trim().toLowerCase();
  const record = store.usersByEmail.get(normalizedEmail);
  if (!record) return null;

  const valid = await verifyPassword(password, record.passwordHash);
  if (!valid) return null;

  const { passwordHash: ignoredHash, ...publicUser } = record;
  void ignoredHash;
  return publicUser;
}

export function deleteLocalUser(userId: string): boolean {
  const store = getStore();
  const existing = store.usersById.get(userId);
  if (!existing) return false;
  store.usersById.delete(userId);
  store.usersByEmail.delete(existing.email.toLowerCase());
  return true;
}

export function listRegisteredLocalAccountsCount(): number {
  return getStore().usersById.size;
}

type SignedSessionPayload = {
  user: SessionUser;
  exp: number;
};

export function signSessionToken(user: SessionUser, ttlMs = SESSION_TTL_MS): string {
  const store = getStore();
  const payload: SignedSessionPayload = {
    user,
    exp: Date.now() + ttlMs,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", store.secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): SessionUser | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, signatureB64] = parts;
  if (!payloadB64 || !signatureB64) return null;

  const store = getStore();
  const expectedSig = createHmac("sha256", store.secret).update(payloadB64).digest("base64url");
  const actualBuf = Buffer.from(signatureB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SignedSessionPayload;
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    if (!parsed.user || !parsed.user.id || !parsed.user.email || !parsed.user.role) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const entries = cookieHeader.split(";");
  for (const entry of entries) {
    const eqIndex = entry.indexOf("=");
    if (eqIndex === -1) continue;
    const key = entry.slice(0, eqIndex).trim();
    if (key === name) {
      try {
        return decodeURIComponent(entry.slice(eqIndex + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function getLocalSessionFromRequest(request: Request): SessionUser | null {
  const token = extractCookieValue(request.headers.get("cookie"), SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export function buildSessionCookieHeader(user: SessionUser): string {
  const token = signSessionToken(user);
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=None; Secure; Partitioned; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=None; Secure; Partitioned; Max-Age=0`;
}
