# PROJECT_INDEX.md - Project Overview & Task Lookup Guide

**Project**: Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়) Official Institutional Portal & Management System  
**EIIN**: 112380 | **BISE Dhaka Center Code**: 848 | **Est.**: 1937 AD | **Location**: Bandar, Narayanganj  
**Framework**: Next.js 15.5.29 (App Router) · React 19 · TypeScript 5.9.3 · Tailwind CSS v4 · Supabase SSR

---

## 1. Task-to-Document Lookup Guide

Use this matrix to jump directly to the documentation and code needed for any incoming task:

| If your task involves... | Read Documentation | Inspect Source Files |
|---|---|---|
| Updating UI, typography, colors, animations, glassmorphism | `/docs/DESIGN.md` | `src/app/globals.css`, `src/components/*` |
| Adding/modifying pages, routes, public navigation | `/docs/FEATURES.md` | `src/app/<route>/page.tsx`, `src/components/Navbar.tsx` |
| Teacher profiles, photos, faculty management | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/TeachersSection.tsx`, `src/lib/data/school-store.ts`, `src/app/admin/dashboard/page.tsx` |
| Notices, board circulars, smart search, attachments | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/Noticeboard.tsx`, `src/components/NoticeTicker.tsx`, `src/lib/data/school-store.ts` |
| Online admission portal, form fields, tracking | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/AdmissionPortalView.tsx`, `supabase/migrations/002_student_admissions.sql` |
| Academic calendar, parent testimonials, downloads | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/AcademicCalendar.tsx`, `src/components/TestimonialsSection.tsx`, `src/components/DownloadsCenter.tsx`, `src/lib/data/testimonials.ts` |
| Admin panel, auth, CRUD operations, hero photo selection | `/docs/FEATURES.md`, `/docs/TECHNICAL.md` | `src/app/admin/dashboard/page.tsx`, `src/app/admin/login/page.tsx`, `src/lib/data/school-store.ts` |
| Database schemas, migrations, Supabase RLS | `/docs/DATA_MODEL.md` | `supabase/migrations/*.sql`, `src/types/database.ts` |
| Next.js config, Vercel build, environment variables | `/docs/TECHNICAL.md`, `/docs/DECISIONS.md` | `next.config.ts`, `package.json`, `.env.example` |
| Bilingual localization (Bangla/English) | `/docs/DESIGN.md`, `/docs/TECHNICAL.md` | `src/lib/i18n/context.tsx`, `src/lib/i18n/dictionaries.ts` |
| Future online payment gateway / Direct MFS SMS auto-verify / BanglaQR | `/docs/PAYMENT_INTEGRATION.md`, `/docs/TECHNICAL.md` | `src/app/student-portal/payments/page.tsx`, `src/components/erp/AdminMfsSmsPanel.tsx`, `src/components/erp/AdminBanglaQrPanel.tsx`, `src/components/erp/StudentBanglaQrTab.tsx`, `src/lib/erp/mfs-sms.ts`, `src/lib/erp/banglaqr.ts`, `src/app/api/payments/*`, `src/app/api/erp/payments/*` |
| Adding new features safely in the future (zero breakage) | `/docs/ADDING_FEATURES.md`, `/AGENTS.md`, `/docs/DECISIONS.md` | `scripts/check-integrity.mjs` (`npm run verify:safe`) |
| Complete Digital School ERP + SIS (Students, Academics, Exams & Results, Attendance, Fees, Alerts, Guardian Notes, Portals, QR Verify) | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md`, `/docs/TECHNICAL.md` | `src/components/erp/*`, `src/app/portal/login/page.tsx`, `src/app/admin/dashboard/**/page.tsx`, `src/app/teacher-portal/**/page.tsx`, `src/app/student-portal/**/page.tsx`, `src/app/results/page.tsx`, `src/app/verify/page.tsx`, `src/app/api/erp/*`, `src/app/api/results/search/route.ts`, `src/app/api/payments/*` |

---

## 2. Verified Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Core Framework** | Next.js 15.5.29 (App Router) | App Router with TypeScript, server & client component boundary |
| **UI Library** | React 19.2.1 | Modern React hooks & concurrent rendering |
| **Styling** | Tailwind CSS 4.1.11 + PostCSS | Configured via `@tailwindcss/postcss`, custom `@keyframes marquee`, `.erp-portal` light SaaS tokens |
| **Animation** | Motion 12.23.24 | Smooth transitions & entrance effects |
| **Icons** | Lucide React 0.553.0 | Modern SVG icon set |
| **Database & Auth** | Supabase (@supabase/supabase-js 2.119, @supabase/ssr 0.12) | PostgreSQL with RLS (`is_school_admin()`), Supabase Auth (`super_admin`, `admin`, `supervisor`, `editor`), Storage (`gallery` bucket) |
| **Data & Sync Engine** | Unified School Store (`school-store.ts`) | Direct Supabase queries (zero seed/localStorage fallback), BroadcastChannel/CustomEvent sync, `/api/revalidate` |
| **Deployment Target** | Vercel / Node.js 20+ Container | Clean `next build` static export with allowedDevOrigins support |

---

## 3. Route & Page Map

| Route Path | Type | Purpose | Component Used |
|---|---|---|---|
| `/` | Public (Static) | Institutional homepage with concise `isHighlight` previews (Hero, Accreditation Rail, Notices, Heritage, Academics, Academic Calendar, Admissions, Facilities, Governance, Faculty, Gallery, Downloads, Parent Testimonials, CTA) linking to full subpages | `src/app/page.tsx` assembling `/src/components/*` |
| `/about` | Public (Static) | 89-Year Institutional History, milestones, dual-founder historical integrity narrative | `src/components/AboutHeritage.tsx` |
| `/academics` | Public (Static) | Secondary classes 6–10 curriculum, 3 streams, interactive monthly & upcoming Academic Calendar, 7-tier GPA scale | `src/components/Academics.tsx`, `src/components/AcademicCalendar.tsx` |
| `/admission-portal` | Public (Interactive) | Online student admission form & status tracking + full admission rules, uniform, stipends & FAQ | `src/components/AdmissionPortalView.tsx`, `src/components/Admissions.tsx` |
| `/facilities` | Public (Static) | 4.50-acre campus facilities (Science Lab, ICT Lab, Library, Field, Minar) | `src/components/Facilities.tsx` |
| `/teachers` | Public (Interactive) | Dynamic directory of active/published faculty & staff from Supabase | `src/components/TeachersSection.tsx` |
| `/administration` | Public (Static) | Governing body structure & anti-fabrication institutional transparency statement | `src/components/Administration.tsx` |
| `/notices` | Public (Interactive) | Smart Notice Search with keyword, category, month, date filters, pagination, pin priority & PDF downloads | `src/components/Noticeboard.tsx` |
| `/gallery` | Public (Interactive) | Live campus media gallery from Supabase Storage with category tabs and lightbox modal | `src/components/GallerySection.tsx` |
| `/downloads` | Public (Interactive) | Smart Download Center with live search, category counts & downloads from Supabase Storage | `src/components/DownloadsCenter.tsx` |
| `/contact` | Public (Interactive) | Campus coordinates, hotline (01855-908201), contact inquiry form with honeypot bot defense, Google Maps embed | `src/components/ContactSection.tsx` |
| `/admin` | Redirect | Redirects to `/admin/dashboard` | Configured in `next.config.ts` |
| `/admin/login` | Protected/Auth | Supabase Auth login verified against `user_roles` (Admin & Supervisor) | `src/app/admin/login/page.tsx` |
| `/admin/dashboard` (`+29 sub-routes`) | Protected (Interactive) | Light SaaS CMS & ERP Dashboard (`ErpShell` + `AdminPortalContext`) across dedicated sub-routes for overview, admissions, students, academics, exams, attendance, fees, refunds, users, certificates, gallery, CMS & settings | `src/app/admin/dashboard/layout.tsx`, `src/app/admin/dashboard/**/page.tsx`, `src/components/erp/Admin*` |
| `/portal/login` | Public / Auth | Unified role sign-in routing to Admin, Teacher, or Student/Guardian portals | `src/app/portal/login/page.tsx` |
| `/teacher-portal` (`+12 sub-routes`) | Protected (`teacher`) | Light SaaS Teacher portal (`ErpShell` + `TeacherPortalContext`): overview, profile, classes, subjects, students, routine, attendance, history, marks, results, homework, reports & performance | `src/app/teacher-portal/layout.tsx`, `src/app/teacher-portal/**/page.tsx` |
| `/student-portal` (`+13 sub-routes`) | Protected (`student` / `guardian`) | Light SaaS Student & Guardian portal (`ErpShell` + `StudentPortalContext`): overview, profile & QR ID card, QR scanner, results, exam history, marksheet & transcript, routine, homework, invoices, SSLCommerz payments, payment history, receipts, attendance, notices & signed documents | `src/app/student-portal/layout.tsx`, `src/app/student-portal/**/page.tsx` |
| `/results` | Public (Interactive) | Verified published exam result search (Session + Class + Exam + Roll/ID + DOB) with print-ready PDF marksheet | `src/app/results/page.tsx` |
| `/verify` | Public (Interactive) | QR Student ID & Certificate verification backed by `/api/verify/[code]` | `src/app/verify/page.tsx` |
| `/api/revalidate` | API Route (POST) | Admin-authenticated cache revalidation on CMS mutations | `src/app/api/revalidate/route.ts` |
| `/api/auth/*`, `/auth/reset-password` | API & Auth Pages | Rate-limited login, logout, and expiring password reset flow | `src/app/api/auth/*`, `src/app/auth/reset-password/page.tsx` |
| `/api/contact`, `/api/admissions/submit`, `/api/admissions/lookup`, `/api/admissions/upload-doc`, `/api/verify/[code]`, `/api/results/search` | API Routes (Public Rate-Limited & Validated) | Server-validated contact & admission submissions, PII-safe admission status tracking, magic-byte private uploads (`private-student-docs`), QR ID/certificate verification, and DOB-verified published result lookup | `src/app/api/contact/route.ts`, `src/app/api/admissions/*`, `src/app/api/verify/[code]/route.ts`, `src/app/api/results/search/route.ts` |
| `/api/erp/*`, `/api/payments/*` | API Routes (Server-Auth / Secret Verified) | Admission approval/rejection, bulk/item promotion, roll management (`/api/erp/rolls`), guardian multi-ward linking (`/api/erp/guardians`), student self-update (`/api/erp/students/me`), private signed URLs (`/api/erp/documents/signed-url`), Phase 3 exams/grading/marks/calculation/reports (`/api/erp/exams/*`), attendance corrections, automated alerts & SMS CSV queue (`/api/erp/alerts/*`), teacher-to-guardian notes (`/api/erp/guardian-notes`), user provisioning, audit logs, SSLCommerz init/IPN, Direct MFS `TrxID` submission (`/api/payments/mfs/submit`), Android SMS auto-verify webhook (`/api/payments/sms-webhook`), and admin MFS SMS logs (`/api/erp/payments/mfs-logs`) | `src/app/api/erp/*`, `src/app/api/payments/*` |
| `/_not-found` | System | Standard 404 handler with brand theme | `src/app/not-found.tsx` |

---

## 4. Key Directory Structure

```
├── AGENTS.md                  # Permanent agent operating guidelines
├── PROJECT_INDEX.md           # This index file
├── docs/                      # Architectural & feature documentation
│   ├── FEATURES.md            # Verified existing features & workflows
│   ├── DESIGN.md              # Design system, tokens, typography & components
│   ├── TECHNICAL.md           # Architecture, environment, APIs & deployment
│   ├── DATA_MODEL.md          # Tables, schemas, RLS & data flows
│   ├── DECISIONS.md           # Architectural invariants & preserved solutions
│   ├── ADDING_FEATURES.md     # Safe expansion playbook & AI prompt template
│   └── PAYMENT_INTEGRATION.md # Future bKash/Nagad/SSLCommerz gateway docs & schema
├── scripts/
│   └── check-integrity.mjs    # Automated anti-regression guard (`npm run verify:safe`)
├── src/
│   ├── app/                   # Next.js App Router pages, API routes & layout
│   ├── components/            # Reusable institutional UI components
│   ├── lib/
│   │   ├── data/              # Live Supabase unified store & revalidation trigger
│   │   ├── erp/               # ERP helpers (grading, audit, alerts, MFS SMS parser)
│   │   ├── i18n/              # Bilingual (Bangla/English) context & dictionaries
│   │   ├── security/          # CSRF, rate-limit, safe-url, file-validation, faculty auth
│   │   ├── supabase/          # Supabase client, server, auth, storage & realtime adapters
│   │   └── utils.ts           # Tailwind cn() merge utility
│   └── types/                 # Database schema types & entity interfaces
├── supabase/
│   └── migrations/            # Sequential SQL migrations (001 to 024_banglaqr_payment_option.sql)
├── public/                    # Static assets, school crest, verified notices & MD docs
```
