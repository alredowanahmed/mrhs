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
1. **Direct PostgreSQL Queries & Resilient Server Fallback**:
   - `getSchoolData()` uses a stateless anonymous `publicSupabase` client (`persistSession: false`) for public reads so expired `localStorage` auth sessions or iframe lock contention never block public `teachers`/`notices` queries, with automatic fallback to `GET /api/public-data` (`src/app/api/public-data/route.ts`).
   - Zero static seed arrays, demo records, or `localStorage` fallback shadows; empty tables return `[]` cleanly.
   - `saveSchoolRecord()`, `updateSchoolRecord()`, and `deleteSchoolRecord()` mutate Supabase directly, throw real errors on failure, enforce single-active hero banners, and clean up associated Storage files on delete.
2. **Supabase Storage Pipeline (`src/lib/supabase/storage.ts`)**:
   - `uploadImageToStorage()` uploads images into the public `gallery` bucket under structured folders (`gallery/`, `teachers/`, `admissions/`).
   - `resolveStorageUrl()` resolves both relative object keys and full `http(s)://` URLs safely for `next/image`.
3. **Real-Time & Next.js Revalidation**:
   - Mutations emit `CustomEvent` + `BroadcastChannel` (`mrhs_school_sync`) and trigger `POST /api/revalidate` (`src/app/api/revalidate/route.ts`), running `revalidatePath('/', 'layout')` and all public routes immediately alongside Supabase `postgres_changes`.

---

## 4. Authentication Architecture (`src/lib/supabase/auth.ts`)

- **Path**: `/admin/login` → `/admin/dashboard`
- **Method**: Supabase Email/Password Auth via `supabase.auth.signInWithPassword`.
- **Role Verification**: `getCurrentCmsSession()` verifies the authenticated user against `public.user_roles` (with signed `app_metadata.role` fallback), permitting `super_admin`, `admin`, `supervisor`, and `editor` full CMS dashboard access.
- **Session Guard**: `/admin/dashboard` verifies the session and CMS role on mount before loading or displaying administrative data, redirecting unauthorized visitors to `/admin/login`.

---

## 5. Environment Variables

All variables are declared in `.env.example`. **Never commit actual secret values.**

| Variable Name | Client/Server | Required | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client (Public) | Optional (for Cloud DB) | Supabase project URL (e.g., `https://<id>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client (Public) | Optional (for Cloud DB) | Supabase anonymous public API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Optional | Supabase service role key for administrative backend tasks |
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
- **`distDir` / Build Output**: Standard plain `NextConfig` object outputting directly to `.next` for reliable deployment artifact packaging.
- **`remotePatterns`**: Registered for `e.top4top.io`, `l.top4top.io`, `*.top4top.io`, `picsum.photos`, and `*.supabase.co` to support optimized image delivery via `next/image`.
- **`transpilePackages`**: Includes `motion` for proper Next.js 15 App Router compilation.
- **`redirects`**: Maps `/admin` → `/admin/dashboard`.
- **Fetch Defense (`layout.tsx`)**: Global defensive getter/setter wrapper on `window.fetch` to prevent Chrome extensions from crashing on read-only window properties.
