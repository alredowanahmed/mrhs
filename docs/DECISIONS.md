# DECISIONS.md - Architectural Invariants & Preserved Decisions

This document records mission-critical architectural decisions, bug fixes, and strict invariants that future agents **must never reverse**.

---

## 1. Preserved Architectural Decisions

### DEC-001: Standard Next.js Build Scripts in `package.json`
- **Decision**: Use `"build": "env -u NODE_ENV next build"` in `package.json`.
- **Rationale**: Container environments (such as cloud dev sandboxes) default `NODE_ENV` to `development`. When `next build` inherits `NODE_ENV=development`, Next.js warns about non-standard NODE_ENV and miscompiles internal page routes, failing to write `routes-manifest.json`. Unsetting `NODE_ENV` via `env -u NODE_ENV` allows Next.js to initialize its own pristine production environment, correctly generating all static pages and manifests.
- **Constraint**: Maintain `env -u NODE_ENV next build` in `package.json`.

### DEC-002: Dedicated App Router `src/app/not-found.tsx`
- **Decision**: Keep `src/app/not-found.tsx` cleanly configured as an App Router route.
- **Rationale**: When an App Router application lacks `not-found.tsx`, Next.js attempts to synthesize a Pages Router `_error.js` fallback for 404s, triggering `[Error: Invariant: no direct app page entry found for /_not-found]` during production builds.
- **Constraint**: **Do NOT** delete or rename `src/app/not-found.tsx`.

### DEC-003: Defensive `window.fetch` Setter Wrapper in `src/app/layout.tsx`
- **Decision**: Maintain the inline `<script>` in `<head>` that configures a writable setter on `window.fetch`.
- **Rationale**: Third-party Chrome extensions (request interceptors, ad blockers) and preview environments attempt to assign `window.fetch = interceptor(window.fetch)`. If `window.fetch` is non-writable, this throws `Uncaught TypeError: Cannot set property fetch of #<Window> which has only a getter`. The inline script provides a safe setter that catches and handles the assignment smoothly.
- **Constraint**: **Do NOT** delete this defense script from `src/app/layout.tsx`.

### DEC-004: Explicit `allowedDevOrigins` in `next.config.ts`
- **Decision**: Retain `allowedDevOrigins: ['*.run.app', 'localhost:3000']`.
- **Rationale**: Cloud Run preview domains (`ais-dev-*.run.app`) trigger Next.js 15 cross-origin resource warnings and intermittent request drops if not registered in `allowedDevOrigins`.
- **Constraint**: Always ensure `*.run.app` is included in `allowedDevOrigins`.

### DEC-005: Unified Store Adapter (`src/lib/data/school-store.ts`) + Next.js Revalidation
- **Decision**: Public and admin components read and mutate through `school-store.ts`, which queries Supabase PostgreSQL directly, broadcasts cross-tab updates via `BroadcastChannel`/`CustomEvent`, and calls `POST /api/revalidate`.
- **Rationale**: Centralizes schema-consistent queries, UUID hygiene, single-hero enforcement, storage cleanup on delete, and instant Next.js cache invalidation.
- **Constraint**: Do not add hardcoded `SEED_*` arrays or `localStorage` data fallbacks back into `school-store.ts` or public components.

### DEC-006: Strict Institutional Truth & Anti-Fabrication Boundary
- **Decision**: Official institutional identifiers (EIIN 112380, Center Code 848, Est. 1937) and dual-founder narratives (Alhaj Abdur Rahman & community founders) must remain strictly intact.
- **Rationale**: The website represents an authentic 1937 educational institution. Introducing placeholder names, fake staff, or fabricated credentials breaches institutional trust.
- **Constraint**: Never replace real database records with lorem ipsum or AI-generated dummy profiles.

### DEC-007: Transparent Crest Presentation
- **Decision**: The official monogram (`https://e.top4top.io/p_39650apt91.png`) is rendered directly as a transparent PNG with subtle drop shadow.
- **Rationale**: Early iterations placed the crest inside arbitrary white rectangular boxes or mismatched circular frames that ruined visual harmony.
- **Constraint**: Do not wrap the crest in opaque white boxes or clipped circular borders.

### DEC-008: Hydration Mismatch Prevention
- **Decision**: Public and admin components initialize dynamic database state as `[]` or `null` during SSR/initial hydration and load live Supabase data inside `useEffect`.
- **Rationale**: Reading `localStorage` or browser-only values synchronously during initial render causes React Error #418 hydration mismatches. Initializing deterministically and loading asynchronously inside `useEffect` guarantees zero hydration divergence.
- **Constraint**: Never read `localStorage` or browser-only APIs directly in component render bodies or synchronous initializers.

### DEC-009: Supabase-Only Source of Truth, Storage Pipeline & Supervisor Full CMS Access
- **Decision**: Supabase PostgreSQL and the `gallery` Storage bucket (`gallery/`, `teachers/`, `admissions/`) are the sole source of truth for all public and CMS content. Both `admin` and `supervisor` roles (via `public.is_school_admin()` and `src/lib/supabase/auth.ts`) share full CMS CRUD permissions across all sections, without exposing `SUPABASE_SERVICE_ROLE_KEY`.
- **Rationale**: Eliminates stale seed artifacts, ensures deleted records vanish immediately across all pages, fixes broken base64 fallbacks, and empowers Supervisors to manage teachers, notices, multi-image gallery uploads, admissions, downloads, news, and events.
- **Constraint**: Never simulate login without Supabase Auth, never fall back to base64 `FileReader` on storage failure, and never expose `service_role` keys to the browser.

### DEC-010: Isolated Dev & Production `distDir` (`next.config.ts`)
- **Decision**: Route `PHASE_DEVELOPMENT_SERVER` (`next dev`) to `.next-dev` while keeping `next build` and `next start` on `.next`.
- **Rationale**: Prevents simultaneous `next dev` and `next build` runs from overwriting `.next/routes-manifest.json` or webpack chunks (`./897.js`, empty build artifacts).
- **Constraint**: Keep `PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'` in `next.config.ts` and `.next-dev/**` ignored in `eslint.config.mjs`.

### DEC-011: Additive-Only Expansion, Portal Isolation & Automated Integrity Check
- **Decision**: All future feature additions must be modular and additive—new sub-routes/components/helpers and sequential idempotent SQL migrations (`024+`)—without rewriting unrelated portals or removing existing context properties, routes, or columns.
- **Rationale**: Prevents cross-portal regressions (e.g., editing Admin accidentally breaking Student/Teacher portals) as the platform grows over months across multiple AI sessions.
- **Constraint**: Run `npm run verify:safe` (`scripts/check-integrity.mjs`), `npm run lint`, and `npm run build` before finalizing any change; keep `/docs/*` and `/PROJECT_INDEX.md` synchronized in the same turn. Follow `/docs/ADDING_FEATURES.md`.

### DEC-012: Server-Only Security Boundaries for Payments, Alerts & Public Teachers Directory
- **Decision**:
  - `public.teachers` public reads route through `/api/public-data` using an explicit non-PII column allowlist (stripping phone/email/`user_id`).
  - `/api/verify/[code]` requires a second factor and omits sensitive health fields (`blood_group`).
  - Direct MFS SMS auto-verification (`/api/payments/sms-webhook`) bypasses browser CSRF origin checks in `src/middleware.ts` **only** because it enforces fail-closed constant-time `SMS_WEBHOOK_SECRET` verification, replay protection (`incoming_mfs_sms`), and atomic DB settlement guards.
  - All outbound SMS alert queue rows and guardian-teacher notes reside behind `is_school_admin()` / `is_school_teacher()` / `can_access_student()` RLS with zero `anon` access.
- **Constraint**: Never weaken RLS to `USING (true)` on private tables, never create `SECURITY DEFINER` views, and never prefix server secrets with `NEXT_PUBLIC_`.

---

## 2. Troubleshooting & Recovery Protocols

| Symptom | Root Cause | Immediate Fix |
|---|---|---|
| `ENOENT: app-paths-manifest.json` or `routes-manifest.json` during build | `.next` cache collision between parallel dev server and build runner | Verify `distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'` in `next.config.ts`; run `rm -rf .next` and re-run build |
| `Cannot find module './611.js'` / `'./897.js'` | Webpack chunk overwritten while dev server was reloading | Run `rm -rf .next-dev` and restart dev server via `restart_dev_server` |
| `Cannot set property fetch of #<Window>` | Chrome extension attempting to overwrite read-only fetch | Verify defensive script exists in `src/app/layout.tsx` |
| `Missing module: segment-explorer-node.js#SegmentViewNode` / `__webpack_modules__[id] is not a function` | `next build` overwrote `.next` with production manifests while `next dev` was running | Ensure dev uses `.next-dev` and restart dev server via `restart_dev_server` |
| `Minified React error #418` (hydration mismatch) | Synchronous `localStorage` or non-deterministic initial values (`Math.random()`, dynamic `Date`) during render | Initialize state deterministically (`[]`/`null`) and defer dynamic reads to `useEffect` |
