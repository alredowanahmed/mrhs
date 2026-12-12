# TECHNICAL.md - Architecture, State, APIs & Deployment

This document records the technical architecture, runtime environment, data store layers, build pipelines, and deployment parameters.

---

## 1. Architectural Overview

```
                      Browser Client
                            │
               ┌────────────┴────────────┐
               ▼                         ▼
      Public Next.js Pages     Admin Management Portal
       (/, /notices, ...)       (/admin/dashboard)
               │                         │
               ├─────────────────────────┤
               ▼                         ▼
   Unified School Store Engine (`src/lib/data/school-store.ts`)
   - Resilient in-memory + localStorage persistence
   - Cross-tab synchronization (BroadcastChannel / CustomEvent)
               │                         │
               ▼                         ▼
    Supabase Realtime Adapters    Supabase SSR Client
    (`lib/supabase/realtime.ts`)  (`lib/supabase/client.ts`)
               │                         │
               └────────────┬────────────┘
                            ▼
              Supabase PostgreSQL (Cloud)
             - Row Level Security (RLS)
             - `postgres_changes` stream
```

---

## 2. Verified Technology Versions

- **Runtime**: Node.js 20+
- **Next.js**: 15.5.29 (App Router)
- **React**: 19.2.1
- **TypeScript**: 5.9.3
- **Tailwind CSS**: 4.1.11 via `@tailwindcss/postcss`
- **Motion**: 12.23.24
- **Supabase JS**: `@supabase/supabase-js` 2.119.0, `@supabase/ssr` 0.12.7
- **PostCSS**: 8.5.6

---

## 3. Live Supabase Data Store, Storage & Revalidation Architecture

The application uses Supabase PostgreSQL & Supabase Storage as the single source of truth in `src/lib/data/school-store.ts`:
1. **Cached Public Reads & Direct Authenticated Queries**:
   - `getSchoolData()` serves anonymous public reads via Edge-cached `GET /api/public-data` (`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`, with `?fresh=1` bypass after local mutations) backed by a 60s in-memory deduplication cache (`publicDataCache`) and stateless `publicSupabase` fallback (`persistSession: false`). Admin/authenticated dashboards pass `{ bypassCache: true }` for fresh direct PostgreSQL reads.
   - Zero static seed arrays, demo records, or `localStorage` fallback shadows; empty tables return `[]` cleanly.
   - `saveSchoolRecord()`, `updateSchoolRecord()`, and `deleteSchoolRecord()` mutate Supabase directly, throw real errors on failure, invalidate local/cross-tab caches immediately, enforce single-active hero banners, and clean up associated Storage files on delete.
2. **Client-Side Auto Compression & Supabase Storage Pipeline (`src/lib/media/compress.ts`, `src/lib/supabase/storage.ts`)**:
   - Before upload, browser Canvas compression (`compressImageFile`) automatically shrinks gallery images (`1600px` WebP), teacher portraits (`900px` WebP), admission photos (`600px` WebP), branding logos (`512px` WebP/PNG preserving alpha), and scanned image documents (`1600px` JPEG/WebP) while leaving PDFs/SVGs/GIFs untouched.
   - `uploadImageToStorage()` and `uploadDocumentToStorage()` upload into the public `gallery` and `documents` buckets with `cacheControl: '31536000'` (1-year browser/CDN caching) so repeat views incur minimal Storage Egress.
   - `uploadPrivateStudentDoc()` + `POST /api/admissions/upload-doc` write sensitive student & admission documents (`birth_certificate`, `transfer_certificate`, `marksheet`) into the private `private-student-docs` bucket (`public = false`) with `cacheControl: '31536000'`, accessed strictly via `POST /api/erp/documents/signed-url` (60s signed URLs gated by `verifyServerAuth` + ownership/role checks).
   - `resolveStorageUrl()` resolves both relative object keys and full `http(s)://` URLs (including external hosts like `top4top.io`) safely for `next/image`.
3. **Multiplexed Admin Real-Time & Next.js Revalidation**:
   - `subscribeToTable()` (`src/lib/supabase/realtime.ts`) shares a single multiplexed Supabase `postgres_changes` WebSocket channel (`sharedRemoteChannel`) strictly for callers passing `{ remote: true }` (Admin ERP), keeping public visitors at 0 remote Realtime WebSockets while still propagating instant cross-tab `BroadcastChannel` (`mrhs_database_sync`) and `CustomEvent` (`mrhs_db_update`) updates.
   - Mutations also trigger `POST /api/revalidate` (`src/app/api/revalidate/route.ts`), running `revalidatePath('/', 'layout')` and all public routes immediately.
4. **One-Click Database CSV Backup Export (`src/lib/erp/backup-export.ts`)**:
   - Admin Settings (`/admin/dashboard/settings`) provides on-demand UTF-8 BOM CSV exports (Bangla-safe in Microsoft Excel and Google Sheets, with formula-injection escaping) for Students, Admissions, Teachers, Fee Invoices, and Notices.

---

## 4. Authentication Architecture (`src/lib/supabase/auth.ts`)

- **Admin & CMS Path**: `/admin/login` → `/admin/dashboard`
- **Unified Portal Path**: `/portal/login` → `/admin/dashboard` | `/teacher-portal` | `/student-portal`
- **Method**: Supabase Email/Password Auth via `supabase.auth.signInWithPassword` (also accepting Permanent Student ID `MRHS-YYYY-NNNN` on `/portal/login`, normalized client-side to `${studentCode.toLowerCase()}@student.mrhs.edu.bd`). On Admin Admission Approval (`POST /api/erp/admissions/approve`), Admins can optionally trigger `autoGenerateCredentials` to provision the Student Auth account server-side using `crypto.randomBytes` and `SUPABASE_SERVICE_ROLE_KEY`, returning temporary credentials once in the response.
- **Role Verification**: `getCurrentCmsSession()` / `getCurrentPortalSession()` verifies authenticated users against `public.user_roles`, while backend API routes enforce `verifyServerAuth(req, allowedRoles)` (`src/lib/supabase/server-auth.ts`) using `SUPABASE_SERVICE_ROLE_KEY` (`src/lib/supabase/admin.ts`).
- **Rate Limiting & Audit Logging**: Public lookup routes (`/api/admissions/lookup`, `/api/verify/[code]`, `/api/results/search`) use IP rate limiting (`src/lib/security/rate-limit.ts`). ERP mutations record tamper-evident `audit_logs` (`src/lib/erp/audit.ts`), while exam/result actions write append-only `result_audit_logs` (`src/lib/erp/exam-helpers.ts`).
- **Server-Side Result Calculation & Access Guards**: Exam configuration (`/api/erp/exams`), grading scales (`/api/erp/exams/grading-scales`), teacher-guarded marks entry (`/api/erp/exams/marks`), approval/publishing/reopening/correction (`/api/erp/exams/calculate`), and tabulation/merit reports (`/api/erp/exams/reports`) execute all GPA, component-pass, optional bonus, rounding, and merit tie-breaking calculations exclusively on the server (`src/lib/erp/grading.ts`) without trusting client totals.
- **Server-Side Payment Verification**: `/api/payments/init` computes authoritative due balances from `fee_invoices`, `/api/payments/ipn` verifies SSLCommerz Validator API or HMAC before marking invoices paid, and `/api/payments/verify` supports admin-only bank counter receipts. For online admission fees, `/api/admissions/submit-payment` validates guardian identity and records optional `bKash`/`Nagad`/`Upay`/`Rocket` `TrxID` submissions (`pending`), while `/api/erp/admissions/verify-payment` enforces `verifyServerAuth(req, ADMIN_ROLES)`, logs `audit_logs`, upserts `admission_payments`, and marks admissions `paid`/`failed`/`unpaid`.

---

## 5. Environment Variables

All variables are declared in `.env.example`. **Never commit actual secret values.**

| Variable Name | Client/Server | Required | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client (Public) | Optional (for Cloud DB) | Supabase project URL (e.g., `https://<id>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client (Public) | Optional (for Cloud DB) | Supabase anonymous public API key |
| `NEXT_PUBLIC_APP_URL` | Client (Public) | Optional | Base application URL used for SSLCommerz callbacks & QR links |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Required for ERP APIs | Supabase service role key for server-side ERP workflows |
| `SSLCZ_STORE_ID` | Server Only | Optional (Payments) | SSLCommerz Merchant Store ID |
| `SSLCZ_STORE_PASSWORD` | Server Only | Optional (Payments) | SSLCommerz Merchant Store Password |
| `SSLCZ_IS_SANDBOX` | Server Only | Optional (Payments) | `'true'` for SSLCommerz sandbox mode, `'false'` for production |
| `PAYMENT_WEBHOOK_SECRET` | Server Only | Optional (Payments) | HMAC secret verifying webhook signatures |
| `DISABLE_HMR` | Server/Dev | Optional | Set to `'true'` in AI Studio sandbox to prevent HMR WebSocket flickering |

---

## 6. Build Commands & Scripts (`package.json`)

```bash
# Run local development server
npm run dev

# Production build (standard Vercel / Next.js)
npm run build

# Start production server
npm run start

# Run ESLint validation
npm run lint

# Clean Next.js build cache
npm run clean
```

---

## 7. Next.js Configuration Highlights (`next.config.ts`)

- **`allowedDevOrigins`**: Configured for `*.run.app`, `localhost:3000` to prevent cross-origin dev server warnings and request drops in cloud preview environments.
- **`distDir` & Build Memory Optimization**: Uses phase-separated `distDir` (`.next-dev` for `next dev`, `.next` for `next build`) alongside `experimental.webpackBuildWorker: true` and `experimental.webpackMemoryOptimizations: true` so the Webpack compiler runs in a dedicated short-lived worker and releases memory before TypeScript validation and static generation (preventing container OOM when `next.config.ts` customizes `webpack` for `DISABLE_HMR`).
- **`remotePatterns`**: Registered for `e.top4top.io`, `l.top4top.io`, `*.top4top.io`, `picsum.photos`, and `*.supabase.co` to support optimized image delivery via `next/image`.
- **`transpilePackages`**: Includes `motion` for proper Next.js 15 App Router compilation.
- **`redirects`**: Maps `/admin` → `/admin/dashboard`.
- **`next/font/local` Self-Hosted Fonts (`src/app/fonts/`)**: `Inter`, `Noto Sans Bengali`, and `JetBrains Mono` variable WOFF2 files are self-hosted via `next/font/local` in `src/app/layout.tsx`, eliminating build-time `fonts.googleapis.com` network fetches that can fail on regional CDN URL variations.
- **Fetch Defense (`layout.tsx`)**: Synchronous inline `<head>` script (`#fetch-guard`) installing a defensive getter/setter wrapper on `window.fetch` (handling own, inherited `Window.prototype`, getter-only, and read-only descriptors) before Next.js hydration or Chrome extension executors run, preventing `Cannot set property fetch of #<Window> which has only a getter`.
- **Faculty Profile Verification APIs (`/api/faculty-update/*`, `/api/erp/teachers/submissions`)**: Rate-limited Group PIN verification (`scrypt` hash in `faculty_update_config` or `FACULTY_UPDATE_PIN` server env override), short-lived HMAC-SHA256 bearer tokens held solely in client memory (`src/lib/security/faculty-update-auth.ts`), magic-byte-validated portrait uploads via service-role Storage (`gallery/teachers/`), and Admin-authenticated diff review/approval with `revalidatePath` + `audit_logs`.
