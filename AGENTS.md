# AGENTS.md - Permanent Operating Instructions for AI Agents

> **CRITICAL DIRECTIVE**: Every AI model and developer MUST follow this protocol on every session. Do NOT scan the whole repository blindly, and NEVER delete or break existing features when adding new ones.

---

## 1. Mandatory Fast-Path Workflow

```
Step 1: Read /AGENTS.md & /PROJECT_INDEX.md
           ↓
Step 2: Lookup Target Area in PROJECT_INDEX.md Task-to-Doc Matrix
           ↓
Step 3: Read ONLY the relevant /docs/... file(s) and exact 1–3 source files
           ↓
Step 4: Build additively with surgical edits (DO NOT rewrite unrelated files)
           ↓
Step 5: Run verification (`npm run verify:safe` + `compile_applet` + `lint_applet`)
           ↓
Step 6: Update affected /docs/* file(s) and /PROJECT_INDEX.md in the same turn
```

---

## 2. Anti-Regression & Non-Destructive Rules (MUST NEVER VIOLATE)

1. **Additive-First, Surgical Edits Only**:
   - When adding a new feature, create a new modular component/route/helper instead of bloating or rewriting existing pages or contexts.
   - Use targeted surgical edits (`replace` / patch) on pre-existing files—NEVER overwrite an entire dashboard, context, or layout just to add one button or section.
   - Never delete, rename, or break existing routes, exported helper functions, context fields, or API response keys unless explicitly requested.
2. **Strict Portal Isolation (Do Not Cross-Break Portals)**:
   - **Public Website**: `src/app/{about,academics,administration,admission-portal,contact,downloads,facilities,gallery,notices,results,teachers,verify}/` & `src/components/*`.
   - **Admin Portal**: `src/app/admin/**` & `src/components/erp/Admin*`.
   - **Teacher Portal**: `src/app/teacher-portal/**` & `src/components/erp/Teacher*`.
   - **Student / Guardian Portal**: `src/app/student-portal/**` & `src/components/erp/Student*`.
   - **Shared Core (edit with extreme care)**: `src/components/erp/ui/*`, `src/lib/data/school-store.ts`, `src/lib/supabase/*`, `src/lib/security/*`, `src/app/layout.tsx`, `src/middleware.ts`, `next.config.ts`, `package.json`.
   - Rule: A task for **one** portal must NOT modify or remove features in another portal unless explicitly asked.
3. **Database & Migration Safety**:
   - **Supabase PostgreSQL is the single source of truth** (never add hardcoded `SEED_*` arrays or `localStorage` data fallbacks; see `DEC-005` / `DEC-009`).
   - Every schema change MUST be a **new sequential, idempotent SQL migration** in `/supabase/migrations/` (never edit an already-run migration file).
   - Always use `IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`, never `DROP TABLE` / `DROP COLUMN` casually.
   - Every new table MUST have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`, explicit least-privilege policies, `REVOKE ALL FROM anon;` (unless intentionally public non-PII), and end with `NOTIFY pgrst, 'reload schema';`.
   - Never create `SECURITY DEFINER` views (use `security_invoker = true`).
4. **Security & Privacy Invariants**:
   - Never expose `SUPABASE_SERVICE_ROLE_KEY`, `SMS_WEBHOOK_SECRET`, `SMS_GATEWAY_API_KEY`, `SSLCZ_STORE_PASSWORD`, or `PAYMENT_WEBHOOK_SECRET` in client code or with `NEXT_PUBLIC_`.
   - Public APIs must omit personal PII (phone numbers, emails, `blood_group`, birth certs). Keep `public.teachers` public responses strictly non-PII via `/api/public-data`.
   - Keep `src/middleware.ts` CSRF protection active on all browser `/api/*` routes; only secret-verified server-to-server webhooks (`/api/payments/ipn`, `/api/payments/sms-webhook`) bypass origin checks.
5. **Preserve Build & Architecture Invariants (`/docs/DECISIONS.md`)**:
   - Keep `env -u NODE_ENV next build` in `package.json` (`DEC-001`).
   - Keep `src/app/not-found.tsx` (`DEC-002`).
   - Keep `#fetch-guard` script in `src/app/layout.tsx` (`DEC-003`).
   - Keep `*.run.app` in `allowedDevOrigins` and `.next-dev` vs `.next` isolation in `next.config.ts` (`DEC-004`, `DEC-010`).
   - Never add duplicate dependencies or alter `school_settings` / `user_roles` contracts without updating all consumers.
6. **Zero Full-Repo Scans**:
   - Use `/PROJECT_INDEX.md` to jump directly to exact files instead of unbounded recursive searches.
7. **Preserve Institutional Truth**:
   - Madanpur Rahmania High School (EIIN: 112380, BISE Dhaka Center Code: 848, Est. 1937, Bandar, Narayanganj).
   - Never fabricate staff, founders, board affiliations, or fake phone numbers.
8. **Verification & Documentation Sync (Required Before Finishing)**:
   - Run `npm run verify:safe` (integrity guard), `compile_applet`, and `lint_applet` before finishing any feature or edit.
   - Update the matching `/docs/*.md` file(s) and `/PROJECT_INDEX.md` during the same turn whenever routes, tables, env vars, or features change.
9. **Concise Communication**:
   - Keep final summaries clear, concise, and user-focused.

---

## 3. Documentation Map

| Area / Question | Authoritative File |
|---|---|
| Step-by-Step Guide to Adding New Features Safely | `/docs/ADDING_FEATURES.md` |
| Project Architecture, APIs & Environment Vars | `/docs/TECHNICAL.md` |
| Features, Routes & User Workflows | `/docs/FEATURES.md` |
| Design Tokens, Typography & UI Rules | `/docs/DESIGN.md` |
| Database Tables, RLS & Migrations (`001–023+`) | `/docs/DATA_MODEL.md` |
| Architectural Decisions & Fixed Invariants | `/docs/DECISIONS.md` |
| Project Map & Task Lookup Matrix | `/PROJECT_INDEX.md` |
| Automated Integrity Guard Script | `/scripts/check-integrity.mjs` (`npm run verify:safe`) |
