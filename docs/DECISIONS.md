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

### DEC-005: Dual-Layer Persistence (`src/lib/data/school-store.ts`)
- **Decision**: Public pages read synchronously and asynchronously from `school-store.ts`, which persists to `localStorage` and replicates via `BroadcastChannel` and `CustomEvent` alongside Supabase.
- **Rationale**: If Supabase credentials are missing or the connection is intermittent, the website continues to function with 100% data integrity and real-time responsiveness between the Admin Dashboard and public pages.
- **Constraint**: Never bypass `school-store.ts` to make purely raw un-cached Supabase queries on public components.

### DEC-006: Strict Institutional Truth & Anti-Fabrication Boundary
- **Decision**: The roster of 33 teachers, EIIN 112380, Center Code 848, and dual-founder narratives (Alhaj Abdur Rahman & community founders) must remain strictly intact.
- **Rationale**: The website represents an authentic 1937 educational institution. Introducing placeholder names, fake staff, or fabricated credentials breaches institutional trust.
- **Constraint**: Never replace real teacher records with lorem ipsum or AI-generated dummy profiles.

### DEC-007: Transparent Crest Presentation
- **Decision**: The official monogram (`https://e.top4top.io/p_39650apt91.png`) is rendered directly as a transparent PNG with subtle drop shadow.
- **Rationale**: Early iterations placed the crest inside arbitrary white rectangular boxes or mismatched circular frames that ruined visual harmony.
- **Constraint**: Do not wrap the crest in opaque white boxes or clipped circular borders.

### DEC-008: Hydration Mismatch Prevention in Unified Store (`src/lib/data/school-store.ts`)
- **Decision**: `getSchoolDataSync` returns deterministic seed data during initial synchronous component rendering, while `getStoredSchoolData` and `getSchoolData` read from `localStorage` and Supabase in asynchronous operations and `useEffect`.
- **Rationale**: Direct reads from `localStorage` during initial client render cause client-side HTML to diverge from server-side rendered HTML whenever local storage contains cached or updated values. This triggers Minified React Error #418 (hydration mismatch). Returning deterministic seed data synchronously guarantees 100% hydration matching, while `useEffect` cleanly revalidates and refreshes with the latest stored data without visual flicker or hydration warnings.
- **Constraint**: Never read `localStorage` directly in component render bodies or synchronous initializers. Always defer client-side storage reads to `useEffect`.

---

## 2. Troubleshooting & Recovery Protocols

| Symptom | Root Cause | Immediate Fix |
|---|---|---|
| `ENOENT: app-paths-manifest.json` during build | `.next` cache collision between parallel dev server and build runner | Execute `rm -rf .next` and re-run build |
| `Cannot find module './611.js'` | Webpack chunk overwritten while dev server was reloading | Run `rm -rf .next` then `compile_applet` |
| `Cannot set property fetch of #<Window>` | Chrome extension attempting to overwrite read-only fetch | Verify defensive script exists in `src/app/layout.tsx` |
| `Missing module: segment-explorer-node.js#SegmentViewNode` / `__webpack_modules__[id] is not a function` | `next build` overwrote `.next` with production manifests while `next dev` was running | Run `rm -rf .next` and restart dev server via `restart_dev_server` |
| `Minified React error #418` (hydration mismatch) | Synchronous `localStorage` or non-deterministic initial values (`Math.random()`, dynamic `Date`) during render | Use deterministic initial render data (via `getSchoolDataSync`) and defer dynamic reads to `useEffect` |
