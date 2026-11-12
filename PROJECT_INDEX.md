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
| Notices, board circulars, attachments | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/Noticeboard.tsx`, `src/components/NoticeTicker.tsx`, `src/lib/data/school-store.ts` |
| Online admission portal, form fields, tracking | `/docs/FEATURES.md`, `/docs/DATA_MODEL.md` | `src/components/AdmissionPortalView.tsx`, `supabase/migrations/002_student_admissions.sql` |
| Admin panel, auth, CRUD operations, hero photo selection | `/docs/FEATURES.md`, `/docs/TECHNICAL.md` | `src/app/admin/dashboard/page.tsx`, `src/app/admin/login/page.tsx`, `src/lib/data/school-store.ts` |
| Database schemas, migrations, Supabase RLS | `/docs/DATA_MODEL.md` | `supabase/migrations/*.sql`, `src/types/database.ts` |
| Next.js config, Vercel build, environment variables | `/docs/TECHNICAL.md`, `/docs/DECISIONS.md` | `next.config.ts`, `package.json`, `.env.example` |
| Bilingual localization (Bangla/English) | `/docs/DESIGN.md`, `/docs/TECHNICAL.md` | `src/lib/i18n/context.tsx`, `src/lib/i18n/dictionaries.ts` |

---

## 2. Verified Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Core Framework** | Next.js 15.5.29 (App Router) | App Router with TypeScript, server & client component boundary |
| **UI Library** | React 19.2.1 | Modern React hooks & concurrent rendering |
| **Styling** | Tailwind CSS 4.1.11 + PostCSS | Configured via `@tailwindcss/postcss`, custom `@keyframes marquee`, glassmorphic utilities |
| **Animation** | Motion 12.23.24 | Smooth transitions & entrance effects |
| **Icons** | Lucide React 0.553.0 | Modern SVG icon set |
| **Database & Auth** | Supabase (@supabase/supabase-js 2.119, @supabase/ssr 0.12) | PostgreSQL with RLS, Supabase Auth |
| **Local Store Engine** | Unified School Store (`school-store.ts`) | Offline-first localStorage fallback, cross-tab BroadcastChannel, optimistic UI |
| **Deployment Target** | Vercel / Node.js 20+ Container | Clean `next build` static export with allowedDevOrigins support |

---

## 3. Route & Page Map

| Route Path | Type | Purpose | Component Used |
|---|---|---|---|
| `/` | Public (Static) | Institutional homepage (Hero, Accreditation Rail, Notices, History, Academics, Admissions, Facilities, Faculty Highlights, Gallery, Downloads, Testimonials, CTA, Contact) | `src/app/page.tsx` assembling `/src/components/*` |
| `/about` | Public (Static) | 89-Year Institutional History, dual-founder historical integrity narrative | `src/components/AboutHeritage.tsx` |
| `/academics` | Public (Static) | Secondary classes 6–10 curriculum, 3 streams (Science, Business, Humanities) | `src/components/Academics.tsx` |
| `/admission-portal` | Public (Interactive) | Online student admission application form & tracking search | `src/components/AdmissionPortalView.tsx` |
| `/facilities` | Public (Static) | 4.50-acre campus facilities (Science Lab, ICT Lab, Library, Field, Minar) | `src/components/Facilities.tsx` |
| `/teachers` | Public (Interactive) | Full directory of 33 verified faculty & staff with live search & department filter | `src/components/TeachersSection.tsx` |
| `/administration` | Public (Static) | Governing body structure & anti-fabrication institutional transparency statement | `src/components/Administration.tsx` |
| `/notices` | Public (Interactive) | Official circulars with category filters, pin priority, and PDF gazette downloads | `src/components/Noticeboard.tsx` |
| `/gallery` | Public (Interactive) | Verified campus media gallery with category tabs and lightbox modal | `src/components/GallerySection.tsx` |
| `/downloads` | Public (Interactive) | Academic downloads (syllabi, class routines, admission forms) | `src/components/DownloadsCenter.tsx` |
| `/contact` | Public (Interactive) | Campus coordinates, hotline (01855-908201), contact inquiry form with honeypot bot defense, Google Maps embed | `src/components/ContactSection.tsx` |
| `/admin` | Redirect | Redirects to `/admin/dashboard` | Configured in `next.config.ts` |
| `/admin/login` | Protected/Auth | Secure administrative login screen | `src/app/admin/login/page.tsx` |
| `/admin/dashboard` | Protected (Interactive) | Super Admin Dashboard: live CRUD for Notices, Teachers, Gallery, Downloads, Hero Photo, News, Applications | `src/app/admin/dashboard/page.tsx` |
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
│   └── DECISIONS.md           # Architectural invariants & preserved solutions
├── src/
│   ├── app/                   # Next.js App Router pages, layout & global styles
│   ├── components/            # Reusable institutional UI components
│   ├── lib/
│   │   ├── data/              # Unified school store & offline-first persistence
│   │   ├── i18n/              # Bilingual (Bangla/English) context & dictionaries
│   │   ├── supabase/          # Supabase client, server & realtime adapters
│   │   └── utils.ts           # Tailwind cn() merge utility
│   └── types/                 # Database schema types & entity interfaces
├── supabase/
│   └── migrations/            # SQL migrations (001 to 006)
├── public/                    # Static assets, school crest, verified notices & MD docs
```
