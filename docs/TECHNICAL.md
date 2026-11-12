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

## 3. State Management & Offline-First Dual Layer

The application implements a zero-data-loss architecture in `src/lib/data/school-store.ts`:
1. **Local Persistent Cache**:
   - Stores active teachers, notices, gallery items, downloads, and admissions in `localStorage` under `mrhs_data_<table_name>`.
   - Initialized with verified seed data (all 33 teachers, verified board notices, campus photos).
2. **Real-Time Cross-Tab Synchronization**:
   - Updates made in Admin Dashboard fire both a local `CustomEvent('mrhs_store_update')` and a native `BroadcastChannel('mrhs_school_sync')`.
   - Public pages update instantly across tabs without requiring a manual page refresh.
3. **Cloud Database Sync**:
   - When Supabase credentials are configured, the store asynchronously reads from and writes to Supabase PostgreSQL, subscribing via `supabase.channel('public:<table_name>')`.
   - If Supabase is unavailable or offline, the store operates seamlessly with 100% feature availability.

---

## 4. Authentication Architecture

- **Path**: `/admin/login` → `/admin/dashboard`
- **Method**: Supabase Email/Password Auth via `supabase.auth.signInWithPassword`.
- **Session Handling**: Supabase Auth session token stored in browser cookies/localStorage.
- **Emergency Local Mode**: Built-in fallback access when operating in environments without external Supabase connectivity.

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
- **`remotePatterns`**: Registered for `e.top4top.io`, `picsum.photos`, and `*.supabase.co` to support optimized image delivery via `next/image`.
- **`transpilePackages`**: Includes `motion` for proper Next.js 15 App Router compilation.
- **`redirects`**: Maps `/admin` → `/admin/dashboard`.
- **Fetch Defense (`layout.tsx`)**: Global defensive getter/setter wrapper on `window.fetch` to prevent Chrome extensions from crashing on read-only window properties.
