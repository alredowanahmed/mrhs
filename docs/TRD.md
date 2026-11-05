# Technical Requirements Document (TRD)
## Madanpur Rahmania High School Digital Platform

---

### 1. Technology Stack Architecture
- **Framework:** Next.js 15+ (App Router)
- **Runtime:** Node.js 20+
- **Language:** TypeScript 5.9+ (Strict Mode enabled)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) with container-first layout rules
- **Icons:** `lucide-react` exclusively
- **Animations:** `motion/react`
- **Database & Authentication:** Supabase (PostgreSQL 15+, Supabase Auth, Row Level Security)
- **Client Libraries:** `@supabase/supabase-js`, `@supabase/ssr`
- **Form Validation:** `zod`
- **SEO & Structured Data:** OpenGraph, Twitter Cards, Schema.org `EducationalOrganization` JSON-LD

---

### 2. System Architecture & Component Hierarchy
```
src/
├── app/
│   ├── layout.tsx                # Root layout with HTML Lang, fonts & metadata
│   ├── page.tsx                  # Public Portal Root (Bilingual SPA + SSR sections)
│   ├── admin/
│   │   ├── layout.tsx            # Admin dashboard layout
│   │   ├── page.tsx              # Admin overview dashboard
│   │   ├── login/
│   │   │   └── page.tsx          # Supabase Admin login
│   │   ├── notices/
│   │   │   └── page.tsx          # Notices & Circulars CRUD
│   │   ├── news/
│   │   │   └── page.tsx          # News & Events CRUD
│   │   ├── gallery/
│   │   │   └── page.tsx          # Media assets manager
│   │   ├── downloads/
│   │   │   └── page.tsx          # Forms & circular downloads manager
│   │   └── messages/
│   │       └── page.tsx          # Inquiries and contact submissions
│   ├── api/
│   │   ├── notices/route.ts      # REST handler for public notices
│   │   ├── contact/route.ts      # Rate-limited contact message handler
│   │   └── health/route.ts       # Healthcheck endpoint
├── components/
│   ├── Navbar.tsx                # 3-Zone Top-Bar contract navigation
│   ├── Hero.tsx                  # Institutional crest, EIIN badge, core headline
│   ├── NoticeTicker.tsx          # Real-time urgent notice marquee/ticker
│   ├── Noticeboard.tsx           # Filterable noticeboard with category pills
│   ├── AboutHeritage.tsx         # School history (1937, dual narratives)
│   ├── Academics.tsx             # Classes 6-10 curriculum & group streams
│   ├── Admissions.tsx            # Admission process, lottery guidelines
│   ├── Facilities.tsx            # Campus infrastructure overview
│   ├── Administration.tsx        # Committee & leadership (anti-fabrication states)
│   ├── GallerySection.tsx        # Photo & event albums
│   ├── DownloadsCenter.tsx       # Syllabus, routine & form downloads
│   ├── ContactSection.tsx        # Address, interactive map, validated form
│   ├── Footer.tsx                # Institutional footer, EIIN, Board code, links
│   ├── LanguageSwitcher.tsx      # BN / EN toggle button
│   ├── AccessibilityBar.tsx      # Font scaling (+ / -) and contrast controls
│   └── Admin/                    # Reusable admin data tables & modal forms
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser-side Supabase client
│   │   ├── server.ts             # Server-side Supabase SSR client
│   │   └── admin.ts              # Service-role helper for privileged tasks
│   ├── i18n/
│   │   ├── dictionaries.ts       # Bengali & English complete institutional dictionaries
│   │   └── context.tsx           # React I18n Context & Hook
│   └── utils.ts                  # Classname merging and formatting utilities
├── types/
│   └── database.ts               # Generated & verified Supabase PostgreSQL types
```

---

### 3. Environment Configuration & Security Variables
| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client) | Supabase anonymous API key for public queries |
| `SUPABASE_SERVICE_ROLE_KEY` | Private (Server only) | Supabase privileged key for administrative operations |
| `NEXT_PUBLIC_SCHOOL_EIIN` | Public | Institutional EIIN (`112380`) |
| `NEXT_PUBLIC_BOARD_CODE` | Public | Dhaka Education Board Center Code (`848`) |

---

### 4. Performance & Scalability Targets
- All static assets (including official crest) cached with immutable headers.
- Zero client bundle bloat; maximum modular imports from Lucide.
- Revalidation strategy: Next.js Incremental Static Regeneration (ISR) / Server Actions for admin mutations.
- Mobile responsive breakpoint: optimized for 320px up to 4K displays.
