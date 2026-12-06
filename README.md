# SajagOps

**Vendor-independent fire and life-safety evidence assurance for multi-site property operators.**

> *Know what was due. Prove what was done. Close what wasn't.*

**Built & Completed End-to-End by Md Shabbir Mia** ([shabbirmia520@gmail.com](mailto:shabbirmia520@gmail.com)) — Full-stack Next.js 15 / React 19 / TypeScript architecture, executive SaaS UI/UX, PostgreSQL Row Level Security schema, multi-layer cybersecurity hardening, automated security test suite, and GitHub Actions CI.

SajagOps gives property managers, asset owners, and compliance teams a single system of record to schedule site-specific maintenance obligations, collect contractor reports without forcing contractors onto proprietary field software, verify extracted details through mandatory human review, track defect remediation through verified closure, and export frozen, manifest-hashed evidence bundles.

> **Important Scope & Legal Notice:** Evidence acceptance states (`Needs review`, `Accepted as evidence`, `Rejected`) and exported evidence packs describe **record handling and chain-of-custody verification only**. SajagOps does not issue statutory fire-safety certificates or make legal compliance determinations; always review records with a competent fire-safety professional for your jurisdiction.

---

## Visual Architecture & Product Tour (10 Modules)

### 1. Portfolio Overview & Executive Command Center
Real-time portfolio metrics track human-accepted evidence coverage, overdue configured obligations, inbox items awaiting sign-off, and open corrective actions alongside interactive time-series charts (`Last 7 months` / `Last 30 days`) and property-level filtering.

![SajagOps Portfolio Overview Dashboard](./public/assets/readme/01_portfolio_overview.jpg)

---

### 2. Multi-Organisation Tenant Isolation & PostgreSQL RLS
Built for multi-entity operators (`Northstar Properties`, `Meridian Logistics Group`), SajagOps isolates every property, asset, contractor, evidence file, and audit event by `organisation_id`. In cloud mode, Next.js Edge Middleware refreshes Supabase sessions while PostgreSQL Row Level Security (`is_org_member`, `has_org_role`) enforces tenant and role boundaries (`owner`, `admin`, `manager`, `member`, `viewer`) at the database layer.

![Multi-Organisation Tenant Isolation Architecture](./public/assets/readme/02_multi_org_rls_architecture.jpg)

---

### 3. Universal Evidence Inbox & Immutable Custody Pipeline
Contractors can submit standard **PDF, JPG, PNG, DOCX, XLSX, or CSV** files (up to 20 MB) without adopting new field software. Every ingested document passes MIME/extension and magic-byte validation, receives a cryptographic **SHA-256 checksum** (`crypto.subtle.digest`), and enters the `Needs review` queue separately from accepted evidence. Database triggers enforce metadata immutability (`prevent_evidence_source_mutation`) so original files and hashes cannot be silently altered.

![Universal Evidence Inbox & Immutable Custody Pipeline](./public/assets/readme/03_universal_evidence_inbox.jpg)

---

### 4. Human-in-the-Loop Evidence Review & Page Provenance
Automated extraction never silently marks a document compliant. Reviewers inspect extracted values alongside source page numbers and confidence scores (e.g., `p.1 · 97%`) inside the slide-over **Evidence Review Drawer**, record verification notes, approve or reject submissions, and escalate any reported defects straight into tracked corrective actions.

![Human-in-the-Loop Evidence Review Drawer](./public/assets/readme/04_human_evidence_review.jpg)

---

### 5. Property Portfolio & Fire Equipment Asset Register
Organise commercial offices, mixed-use developments, warehouses, residential blocks, and hospitality venues across jurisdictions (`England`, `Australia`, `United States`). Inspect each site's **Property Detail Drawer** to register individual life-safety systems—Fire Alarm Control Panels, Wet Riser & Sprinkler Pumps, Emergency Lighting Inverters, Extinguisher Banks, and AOV Smoke Vents—complete with manufacturer, model, and equipment identifiers.

![Property Portfolio & Equipment Asset Hierarchy](./public/assets/readme/05_property_asset_register.jpg)

---

### 6. Jurisdiction-Configured Maintenance Calendar
SajagOps never hardcodes universal statutory inspection intervals. Every maintenance obligation (`6-monthly contract configured`, `Annual full-duration test`, `Quarterly valve & pump check`) is explicitly configured per site, asset, risk assessment, and service contract—complete with 30-day advance reminders, 7-day contractor follow-ups, overdue escalation rules, and one-click CSV schedule export.

![Jurisdiction-Configured Maintenance Calendar](./public/assets/readme/06_maintenance_calendar.jpg)

---

### 7. Defect Findings to Corrective Action Remediation Loop
When an inspection uncovers a fault—such as a Zone 3 sounder circuit fault or failed 180-minute emergency lighting discharge—the exact contractor wording is preserved in an immutable finding quote (`sourceFinding`) while the action progresses through `Open` -> `Assigned` -> `Work scheduled` -> `Awaiting verification` -> `Closed` with verification notes and sign-off records.

![Corrective Actions Remediation Lifecycle](./public/assets/readme/07_corrective_actions_lifecycle.jpg)

---

### 8. External Contractor Directory & Credential Coverage
Maintain an auditable directory of external fire-safety contractors, covered property counts, contract expiry dates, service categories, and explicit credential review status (`Reviewed` vs `Review due`). Every contractor profile displays all currently assigned scheduled obligations and lets managers update credential verification status with full audit logging.

![Contractor Directory & Credential Coverage](./public/assets/readme/08_contractor_directory.jpg)

---

### 9. Frozen, Manifest-Hashed Evidence Pack Exports
Bundle a site's Asset Register, Configured Obligations, Reviewed Evidence (with SHA-256 digests), Corrective Actions, and Audit Log for a reporting period (`Q4 2026`, `Q3 2026`, `Full Year 2026`) into a versioned **Evidence Pack** (`v1.0`, `v1.2`). Download structured **JSON manifest bundles** or **CSV audit summaries** stamped with an explicit non-statutory audit disclaimer.

![Frozen Evidence Pack Export Architecture](./public/assets/readme/09_frozen_evidence_packs.jpg)

---

### 10. Five-Layer Production Security Posture
Every route, upload, header, and storage layer is hardened against real-world threats:
1. **Edge Security & Cache Headers**: `Content-Security-Policy` (with production `upgrade-insecure-requests`), `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store, max-age=0` on `/api/*`, and `poweredByHeader: false`.
2. **Rate Limiting & CSRF Origin Enforcement**: Per-IP sliding-window rate limits on login/signup (`5/min`), password reset (`3/hr` with uniform anti-enumeration responses), evidence uploads (`20/min`), and account deletion (`3/hr`), paired with validated IP extraction (`getClientIp`) and `Origin`/`Host` verification (`verifySameOrigin`) on all state-changing endpoints.
3. **Magic-Byte Upload & Export Neutralization**: Both client and server verify file size (`<= 20 MB`), sanitize filenames against traversal and Unicode bidi overrides (`sanitizeFilename`), inspect magic-byte signatures (`%PDF-`, PNG, JPEG, ZIP/Office Open XML, non-binary CSV without `<script`/`<svg` markup), and neutralize CSV formula payloads (`sanitizeCsvCell`).
4. **Multi-Tenant Isolation & Foreign-Key Ownership Verification**: Zod schema validation, UUID route-parameter validation, RBAC role checks (`owner`, `admin`, `manager`), explicit `x-organisation-id` membership verification (`resolveOrganisationMembership`), cross-tenant foreign-key ownership checks (`property_id`, `asset_id`, `contractor_id`, `obligation_id`, `evidence_id`), and PostgreSQL RLS tenant policies.
5. **Privacy, Immutability & Safe Error Handling**: Contractor contact PII (`email`, `phone`) is stripped before browser `localStorage` persistence, database triggers enforce immutable evidence file metadata (`prevent_evidence_source_mutation`) and automatic audit trails, error handlers return opaque correlation IDs while logging details server-side, signed storage URLs enforce `http:`/`https:` (`isSafeHttpUrl`) with `rel="noopener noreferrer"`, and `/api/account` supports authenticated session termination and membership data removal.

![Five-Layer Security Architecture Blueprint](./public/assets/readme/10_five_layer_security.jpg)

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | **Next.js 15.1.3** (App Router, `standalone` output) | Server/Client rendering, API Route Handlers, Edge Middleware |
| UI Runtime | **React 19.0.0** & **TypeScript 5.7.2** | Modular views, accessible drawers/modals, strict type safety |
| Validation | **Zod 3.24.1** | Request payload validation and UUID format guards |
| Icons & Typography | **Lucide React 0.468.0**, **Manrope**, **DM Sans** | Crisp vector iconography, editorial headings, `tabular-nums` alignment |
| Cloud Backend (Optional) | **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`) | Auth sessions, PostgreSQL + RLS multi-tenancy, private storage buckets |

---

## Complete Repository & File Reference

Every file in the workspace and its exact role is documented below.

### Root Configuration & Metadata

| File | Role & Implementation Details |
|---|---|
| `package.json` | Defines npm scripts (`dev` bound to `0.0.0.0:3000`, `build`, `start`, `lint`, `typecheck`, `test`) and pins runtime (`next`, `react`, `react-dom`, `@supabase/ssr`, `@supabase/supabase-js`, `lucide-react`, `zod`) and dev dependencies (`typescript`, `eslint`, `eslint-config-next`, `@types/*`). |
| `next.config.ts` | Configures `output: "standalone"`, disables `X-Powered-By` and dev indicators overlay, and attaches global security response headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). Leaves framing unrestricted for preview iframe compatibility. |
| `tsconfig.json` | Strict TypeScript configuration (`"strict": true`, `"allowImportingTsExtensions": true`, `@/*` -> `./src/*` path alias, ES2017 target, bundler module resolution). |
| `eslint.config.mjs` | ESLint v9 flat config extending `next/core-web-vitals` and `next/typescript`, ignoring `.next/**`, `node_modules/**`, and `next-env.d.ts`. |
| `.env.example` | Declares required public Supabase environment variables (`NEXT_PUBLIC_SUPABASE_URL=`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=`) with empty placeholder values and zero secrets. |
| `.gitignore` | Excludes `/node_modules`, `/.next/`, `/out/`, `.env`, `.env.*` (except `!.env.example`), OS metadata, and TypeScript build info. |
| `public/.well-known/security.txt` | RFC 9116 security vulnerability disclosure policy listing security contact (`shabbirmia520@gmail.com`) and policy validity dates. |
| `README.md` | Complete product, architecture, security, setup, and file-by-file documentation with 10 visual architecture assets. |
| `LICENSE` | Repository open-source license file. |

---

### Core Source Libraries & Types (`src/types/`, `src/lib/`, `src/middleware.ts`, `src/proxy.ts`)

| File | Role & Implementation Details |
|---|---|
| `src/types/workspace.ts` | Canonical TypeScript domain model defining `OrganisationWorkspace`, `PropertyRecord`, `AssetRecord`, `ContractorRecord`, `ObligationItem`, `EvidenceItem`, `ExtractedField`, `CorrectiveAction`, `EvidencePack`, `AuditEvent`, `EscalationSettings`, and `WorkspaceSection`. |
| `src/lib/workspace-data.ts` | Multi-organisation illustrative dataset (`Northstar Properties` and `Meridian Logistics Group`) with sites, fire equipment assets, contractors, obligations, sample evidence records with SHA-256 digests and page-referenced extracted fields, corrective actions, frozen packs, audit logs, and chart series (`Last 7 months`, `Last 30 days`). |
| `src/lib/safe-input.ts` | Browser-and-server shared security helpers: `sanitizeFilename` (strips traversal segments, leading dots, null bytes, and Unicode bidi controls), `validateEvidenceFileContent` (magic-byte + extension matching + CSV active-markup block), `sanitizeCsvCell` (neutralizes spreadsheet formula injection), and `isSafeHttpUrl` (enforces `http:`/`https:` protocol). |
| `src/lib/request-guards.ts` | Web-standard request protections: `getClientIp` (IP format validation), sliding-window `checkRateLimit`, `verifySameOrigin` CSRF origin/host checker, and `parsePaginationParams` (clamped `limit`/`offset` query bounds). |
| `src/lib/local-auth.ts` | Local sandbox authentication service using Node `crypto.scrypt` password hashing, HMAC-SHA256 signed `HttpOnly; SameSite=None; Secure; Partitioned` session cookies, account lifecycle helpers, and 5 RBAC test personas (`owner`, `admin`, `manager`, `member`, `viewer`) for zero-config auth testing. |
| `src/lib/security.ts` | Server-side security barrel exporting shared input/request guards plus `isSupabaseConfigured`, `safeErrorResponse` (opaque correlation IDs), and `resolveOrganisationMembership` (explicit `x-organisation-id` multi-tenant membership verifier). |
| `src/lib/validation.ts` | Central Zod schemas: `uuidSchema`, `propertySchema`, `contractorSchema`, `assetSchema`, `obligationSchema`, `obligationUpdateSchema`, `evidenceReviewSchema`, `actionSchema`, and `actionUpdateSchema`. |
| `src/lib/supabase/client.ts` | Browser Supabase client factory (`createBrowserClient`) reading `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `src/lib/supabase/server.ts` | Cookie-backed Next.js server Supabase client (`createServerClient`) with typed `CookieOptions` for Server Components and API Route Handlers. |
| `src/proxy.ts` | Supabase session refresh and route-protection guard redirecting unauthenticated requests on protected prefixes (`/dashboard`, `/properties`, `/assets`, `/contractors`, `/obligations`, `/evidence`, `/actions`, `/reports`, `/settings`) to `/login`, and redirecting authenticated users away from `/login`, `/register`, and `/reset-password`. |
| `src/middleware.ts` | Next.js 15 Edge Middleware entry point delegating matched dashboard and auth routes directly to `proxy()` from `@/proxy`. |

---

### Frontend Shell & Modular Workspace Components (`src/app/`, `src/components/workspace/`)

| File | Role & Implementation Details |
|---|---|
| `src/app/layout.tsx` | Root HTML document shell defining metadata (`SajagOps — Fire & Life-Safety Assurance`) and hydration-safe `<html>`/`<body>` attributes. |
| `src/app/globals.css` | Complete executive design-system stylesheet (`#0f766e` accessible slate-teal palette, `#f8fafc` canvas, `Manrope` + `DM Sans` + `JetBrains Mono`, `tabular-nums` alignment, 4-column responsive KPI strip, bar charts, high-contrast tables, slide-over drawers, 40px accessible controls, and authentication shell). |
| `src/app/page.tsx` | Primary interactive **SajagOps Assurance Workspace**. Orchestrates organisation switching, portfolio filters, live KPI calculations, evidence review workflow, obligation scheduling, corrective action lifecycle, sanitized CSV/JSON pack downloads, notifications popover, audit trail logging, and PII-sanitized browser persistence (`sajagops.workspaces.v2` strips contractor `email`/`phone` before writing to `localStorage`). |
| `src/components/workspace/ui-primitives.tsx` | Reusable accessible UI building blocks: `IconButton`, `StatusPill`, `Avatar`, `Modal` (Escape-key dismissal & ARIA dialog semantics), `Drawer` (Escape-key slide-over panel), and `downloadFile` (client Blob CSV/JSON exporter). |
| `src/components/workspace/workspace-views.tsx` | Full-featured workspace sections: `PropertiesView`, `ContractorsView`, `CalendarView`, `ActionsView` (5-stage lifecycle filter), `EvidencePacksView`, `AnalyticsView` (portfolio assurance matrix & KPIs), and `SettingsView` (escalation toggles, cloud auth links, audit log, confirmed sample reset). |
| `src/components/workspace/workspace-drawers.tsx` | Interactive drawers and forms: `UploadEvidenceModal` (client-side magic-byte check + real SHA-256 via Web Crypto), `EvidenceReviewDrawer` (extracted field provenance + accept/reject/escalate), `PropertyDetailDrawer` (with inline equipment registration), `ActionDetailDrawer` (stage progression + closure notes), `ContractorDetailDrawer` (credential review toggle + assigned obligations), `AddPropertyModal`, `AddContractorModal`, `AddObligationModal`, `AddActionModal`, `CreatePackModal`, and `HelpGuideModal`. |
| `src/app/login/page.tsx` | Rate-limited sign-in page posting credentials to `/api/auth/login` with link to password reset and account creation. |
| `src/app/register/page.tsx` | Organisation workspace sign-up flow posting to `/api/auth/register` with 10-character minimum password policy and email confirmation handling. |
| `src/app/reset-password/page.tsx` | Password reset request flow posting to `/api/auth/reset-password` with uniform anti-enumeration messaging. |
| `src/app/error.tsx` | Global Next.js error boundary catching unexpected runtime errors cleanly with retry and home recovery actions and zero stack-trace exposure. |
| `src/app/not-found.tsx` | Branded 404 recovery page guiding users safely back to the workspace or sign-in portal. |
| `src/app/robots.ts` | Search-engine crawler rules (`robots.txt`) disallowing indexing of `/api/` and authenticated dashboard route prefixes. |

---

### Authenticated Cloud Dashboard Pages (`src/app/(dashboard)/`)

| File | Role & Implementation Details |
|---|---|
| `src/app/(dashboard)/layout.tsx` | Server-side session check protecting all `(dashboard)` routes and redirecting unauthenticated visitors to `/login` when Supabase is enabled. |
| `src/app/(dashboard)/dashboard/page.tsx` | Redirects authenticated `/dashboard` route to `/`. |
| `src/app/(dashboard)/properties/page.tsx` | Server-rendered property register querying Supabase `properties` under RLS with links to site profiles. |
| `src/app/(dashboard)/properties/[id]/page.tsx` | UUID-validated property detail view displaying site metadata, registered `assets`, and configured `obligations`. |
| `src/app/(dashboard)/assets/page.tsx` | Server-rendered equipment register listing tracked fire & life-safety assets across properties. |
| `src/app/(dashboard)/contractors/page.tsx` | Server-rendered external service provider directory and recorded service categories. |
| `src/app/(dashboard)/obligations/page.tsx` | Server-rendered schedule of customer- and jurisdiction-configured obligations. |
| `src/app/(dashboard)/evidence/page.tsx` | Server-rendered evidence inbox listing submitted documents and review states. |
| `src/app/(dashboard)/evidence/[id]/page.tsx` | UUID-validated evidence record page generating short-lived (60-second) private Supabase Storage signed URLs verified with `isSafeHttpUrl` and `rel="noopener noreferrer"`. |
| `src/app/(dashboard)/actions/page.tsx` | Server-rendered corrective action log tracking priority, remediation status, and target dates. |
| `src/app/(dashboard)/reports/page.tsx` | Server-rendered operational counts (`properties`, `overdue`, `review`, `openActions`) with explicit non-compliance-verdict notice. |
| `src/app/(dashboard)/settings/page.tsx` | Organisation membership role viewer (`memberships`), jurisdiction summary, and account session controls. |
| `src/app/(dashboard)/settings/account-actions.tsx` | Client component calling `/api/account` (`POST` sign-out and two-step confirmed `DELETE` workspace membership removal). |

---

### Backend API Route Handlers (`src/app/api/`)

Every mutating API route checks `isSupabaseConfigured()`, verifies same-origin requests (`verifySameOrigin`), enforces per-IP rate limits (`checkRateLimit`), authenticates the user (`supabase.auth.getUser()`), resolves organisation membership (`resolveOrganisationMembership`), validates foreign-key ownership within the tenant, checks inputs with Zod, and wraps failures in `safeErrorResponse`.

| Route File | HTTP Methods | Function & Security Controls |
|---|---|---|
| `src/app/api/health/route.ts` | `GET` | Lightweight health probe returning `{ ok: true, service: "sajagops" }` with `Cache-Control: no-store` and zero leaked environment details. |
| `src/app/api/auth/session/route.ts` | `GET` | Returns active session state (`authenticated`, `mode: "supabase" \| "local"`, `user`, and local sandbox `testPersonas`) with `Cache-Control: no-store`. |
| `src/app/api/auth/login/route.ts` | `POST` | Rate-limited (`5 req/min/IP`) email/password sign-in via Supabase Auth or local `scrypt` verification with signed `HttpOnly` session cookie. |
| `src/app/api/auth/demo-login/route.ts` | `POST` | Local-sandbox-only (`403` when Supabase is configured) one-click sign-in across the 5 RBAC test user personas (`owner`, `admin`, `manager`, `member`, `viewer`). |
| `src/app/api/auth/register/route.ts` | `POST` | Rate-limited (`5 req/min/IP`) user registration + atomic `create_organisation` RPC (Supabase) or local account + workspace provisioning. |
| `src/app/api/auth/reset-password/route.ts` | `POST` | Rate-limited (`3 req/hr/IP`) password reset request returning uniform neutral responses to prevent account enumeration. |
| `src/app/api/account/route.ts` | `POST`, `DELETE` | `POST` terminates the active session and clears auth cookies; `DELETE` (`3 req/hr/IP`) removes workspace access / registered user data and signs out. |
| `src/app/api/properties/route.ts` | `GET`, `POST` | Org-scoped paginated property listing (`GET`) and creation (`POST`, `owner`/`admin`/`manager`) with audit logging. |
| `src/app/api/assets/route.ts` | `GET`, `POST` | Org-scoped paginated asset listing (`GET`) and registration (`POST`) after verifying the target `property_id` belongs to the caller's organisation. |
| `src/app/api/contractors/route.ts` | `GET`, `POST` | Org-scoped paginated contractor listing (`GET`) and creation (`POST`, `owner`/`admin`/`manager`) with audit logging. |
| `src/app/api/obligations/route.ts` | `GET`, `POST`, `PATCH` | Org-scoped paginated obligation listing (`GET`), creation after verifying `property_id`/`asset_id`/`contractor_id` ownership (`POST`), and status updates (`PATCH`) with audit logging. |
| `src/app/api/evidence/route.ts` | `GET`, `POST` | Org-scoped paginated evidence listing (`GET`) and multipart file upload (`POST`, `20 req/min/IP`): verifies file size <= 20 MB, sanitized filename, magic-byte file signature, SHA-256 digest, tenant ownership of `property_id`/`obligation_id`/`contractor_id`, private Supabase Storage upload (with rollback on DB failure), and `audit_logs` entry. |
| `src/app/api/evidence/[id]/route.ts` | `GET`, `PATCH` | `GET` loads a UUID-validated, org-scoped evidence record and returns a short-lived (60-second) `isSafeHttpUrl`-verified signed download URL without leaking storage paths; `PATCH` records human review decisions (`accepted`/`rejected`), `reviewed_by`, `reviewed_at`, linked obligation completion, and audit event. |
| `src/app/api/actions/route.ts` | `GET`, `POST`, `PATCH` | Org-scoped paginated corrective actions listing (`GET`), finding creation after verifying `property_id` and `evidence_id` ownership (`POST`), and lifecycle stage updates (`open` -> `closed` with `closed_at` timestamp, `PATCH`). |
| `src/app/api/audit-logs/route.ts` | `GET` | RBAC-restricted (`owner`, `admin`, `manager`), org-scoped, paginated audit log reader (`GET`) ordered chronologically by `created_at`. |

---

### Automated Security Tests & CI (`tests/`, `.github/workflows/`)

| File | Role & Implementation Details |
|---|---|
| `tests/security.test.ts` | Automated `node --test` suite validating filename path/bidi sanitization, magic-byte file spoofing rejection (PDF/PNG/JPEG/Office/CSV XSS), CSV RFC 4180 quoting and formula injection neutralization, safe URL checks, same-origin CSRF enforcement, IP normalization, sliding-window rate-limit blocking and route prefix isolation, `parsePaginationParams` clamping, Zod schema constraints, `scrypt` password verification, HMAC session token tamper/expiry detection, and RBAC test user coverage. |
| `.github/workflows/ci.yml` | GitHub Actions pipeline executing `npm install`, `npm run lint`, `npm test`, `npm run build`, and `npm run typecheck` on pushes and pull requests. |

---

### Supabase Database Schema, Security Migrations & Seed (`supabase/`)

| File | Role & Implementation Details |
|---|---|
| `supabase/config.toml` | Local Supabase CLI project configuration (`project_id = "sajagops"`, ports `54321`/`54322`/`54323`, auth and storage limits). |
| `supabase/migrations/0001_core.sql` | Core multi-tenant PostgreSQL schema (`organisations`, `memberships`, `properties`, `contractors`, `assets`, `obligations`, `evidence`, `actions`, `audit_logs`), composite performance indexes, `is_org_member` / `has_org_role` security-definer helpers, strict RLS policies on every table, `create_organisation` RPC, and private `evidence` storage bucket (20 MB limit, strict MIME allowlist) with folder-scoped storage policies. |
| `supabase/migrations/0002_evidence_actions.sql` | Automatic `updated_at` timestamp triggers, `prevent_evidence_source_mutation` trigger enforcing immutability on `storage_path`, `sha256`, `original_filename`, and `byte_size`, plus automatic `record_audit_event` triggers across all core tables. |
| `supabase/migrations/0003_security.sql` | Locks down `anon` and `public` privileges (`revoke all` on helper functions and `audit_logs`), restricts membership role elevation to `owner`, and hardens `search_path`. |
| `supabase/seed.sql` | Template structure notes for seeding demo records linked to a real `auth.users` ID. |

---

### Public Visual & Documentation Assets (`public/assets/`)

| Directory | Contents |
|---|---|
| `public/assets/readme/` | 10 bespoke visual diagrams and product UI showcases (`01_portfolio_overview.jpg` through `10_five_layer_security.jpg`) embedded throughout this README. |

---

## Running Locally

### Prerequisites
- **Node.js 20+** and **npm**
- Optional: **Supabase CLI** or a hosted Supabase project for cloud database persistence and authentication

### 1. Install dependencies & start the development server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase environment variables configured, SajagOps launches cleanly in **Multi-Organisation Interactive Workspace** mode using illustrative sample portfolios (`Northstar Properties` and `Meridian Logistics Group`), client-side Web Crypto SHA-256 document ingestion, and real CSV/JSON exports.

### 2. Enable Cloud Persistence & Authentication (Optional)

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Populate your Supabase project's public URL and anon key (Row Level Security is enforced on every table):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
   ```
3. Apply migrations in order (`0001_core.sql`, `0002_evidence_actions.sql`, `0003_security.sql`) via Supabase CLI or SQL Editor:
   ```bash
   supabase db push
   ```
4. Navigate to `/register` to create an account and organisation workspace, or `/login` to sign in.

### 3. Automated Security Tests, Lint, Build & Typecheck

```bash
npm run lint
npm test
npm run build
npm run typecheck
npm run start
```

---

## Enterprise Architecture, Safety & Maintainability Summary

**Author & Lead Engineer:** **Md Shabbir Mia** ([shabbirmia520@gmail.com](mailto:shabbirmia520@gmail.com))

This repository is the complete, production-hardened implementation of **SajagOps**, designed, built, secured, and verified end-to-end by **Md Shabbir Mia**:

1. **Executive Multi-Organisation Workspace UI**: Responsive enterprise SaaS interface covering Overview, Properties & Sites, Evidence Inbox, Maintenance Calendar, Findings & Actions, Contractors, Evidence Packs, Analytics & Reports, and Escalation Settings—built with modular React 19 components (`src/components/workspace/`), readable typography (`Manrope`, `DM Sans`, `JetBrains Mono`), 4-column portfolio KPIs, interactive activity charts, keyboard-accessible (`Escape`, ARIA) drawers/modals, and 40px accessible interactive controls.
2. **Strict Multi-Tenant Cloud Architecture & PostgreSQL RLS**: Next.js 15 App Router + Supabase Auth (`/login`, `/register`, `/reset-password`), Edge Middleware session refresh (`src/proxy.ts`), typed server/client factories (`src/lib/supabase/`), and ordered SQL migrations (`0001_core.sql`–`0003_security.sql`) enforcing `organisation_id` Row Level Security, RBAC role guards (`owner`/`admin`/`manager`), immutable evidence metadata triggers, and automatic audit trail triggers.
3. **Defense-in-Depth Cybersecurity Controls**:
   - **Headers & Caching**: `Content-Security-Policy` (with production `upgrade-insecure-requests`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on `/api/*`, and `X-Powered-By` disabled.
   - **Authentication, CSRF & Abuse Prevention**: Per-IP sliding-window rate limiting on login/register (`5/min`), password reset (`3/hr` with uniform anti-enumeration responses), evidence uploads (`20/min`), and account deletion (`3/hr`), validated client IP parsing, and `verifySameOrigin` origin checking across all mutating endpoints.
   - **Data, Upload & Export Safety**: Client/server parity for file size limits (`<= 20 MB`), filename sanitization against path traversal and Unicode bidirectional overrides, magic-byte inspection (`%PDF-`, PNG, JPEG, Office Open XML ZIP, non-binary CSV without embedded script/SVG markup), CSV spreadsheet formula neutralization, cross-tenant foreign-key ownership checks, `http:`/`https:` signed URL validation, PII stripping before browser `localStorage` caching, and opaque correlation IDs on server error responses.
4. **Automated Verification & Clean Repository Hygiene**:
   - Includes a zero-dependency Node test suite (`tests/security.test.ts` via `npm test`), strict TypeScript checking (`npm run typecheck`), ESLint validation (`npm run lint`), and GitHub Actions CI (`.github/workflows/ci.yml`).
   - `.gitignore` excludes all local `.env*` files, `node_modules`, and build artifacts; `.env.example` contains empty placeholder keys only; zero secrets, credentials, personal emails, or internal debug endpoints exist anywhere in the codebase.

---

## Security & Secret Rotation Notice

- Never prefix private keys (such as Supabase `service_role` keys, database connection strings, or signing secrets) with `NEXT_PUBLIC_`, and never commit `.env` or `.env.local` files.
- **Git History Warning:** If any API key, credential, or connection string was ever hardcoded or committed to git history in an earlier revision, removing it from the latest commit is not enough—**rotate the exposed secret immediately** in your provider console and scrub history before making the repository public.
- Server-side rate limiters use in-memory sliding buckets suitable for single-instance Node/container deployments; for horizontally scaled multi-region deployments, back `checkRateLimit` with a shared Redis/Upstash store.

