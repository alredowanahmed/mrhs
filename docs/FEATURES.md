# FEATURES.md - Verified Feature Inventory & Workflows

This document lists all verified features, user roles, public and administrative workflows implemented in the codebase.

---

## 1. Feature Status Summary

| Status | Definition |
|---|---|
| **IMPLEMENTED** | Verified in source code, fully functional, and tested. |
| **PARTIAL** | Core UI/logic exists, but depends on external credentials or optional flags. |
| **PLANNED** | Stated in requirements but not yet wired to active UI. |
| **UNKNOWN** | Not verified in codebase. |

---

## 2. Public Facing Features

### 2.1 Academic Hero & Institutional Monogram
- **Status**: IMPLEMENTED
- **Source**: `src/components/Hero.tsx`
- **Details**:
  - Full-width verified campus photograph with accessible gradient overlay.
  - Institutional badges: `Est. 1937`, `EIIN: 112380`, `Center Code: 848`.
  - Contrast editorial typography with serif accent moment (`font-serif italic text-amber-300`).
  - 4-metric glass bar: 1937 Est., Classes 6–10, 3 Streams, 4.50 Acre Campus.
  - Two streamlined primary action CTAs: Online Admissions & About Our School.
  - Floating crest card with transparent background, drop-shadow, and zero box artifacting.

### 2.2 Institutional Accreditation & Partner Rail
- **Status**: IMPLEMENTED
- **Source**: `src/components/AccreditationRail.tsx`
- **Details**:
  - Continuous sliding marquee ticker displaying BISE Dhaka, SSC Exam Center 848, DSHE Ministry of Education, NCTB, Digital & IT Lab, and Bangladesh Scouts.
  - Soft left and right edge gradient masks.

### 2.3 Smart Notice Search & Urgent Ticker
- **Status**: IMPLEMENTED
- **Source**: `src/components/Noticeboard.tsx`, `src/components/NoticeTicker.tsx`, `src/lib/data/use-header-data.ts`
- **Details**:
  - Thin notice ticker rendered below the main navigation bar across all public routes, synced in real time to the latest published/pinned circular in Supabase `notices` and linked directly to `/notices`.
  - Homepage renders concise `isHighlight` mode (top 3 notices + CTA to `/notices`); `/notices` renders full archive with keyword search (`title_bn`, `title_en`, `content_bn`, `content_en`, `file_name`), category filter tabs (`all`, `academic`, `exam`, `admission`, `administrative`, `emergency`), month dropdown, exact date filter, sort order (`newest`/`oldest`), and 6-per-page pagination.
  - Pinned notice prioritization with amber highlight, expand/collapse notice details, loading/error/empty states, and direct Supabase Storage PDF downloads via `resolveStorageUrl`.

### 2.4 History, Institutional Motto & Dual-Founder Heritage Narrative
- **Status**: IMPLEMENTED
- **Source**: `src/components/AboutHeritage.tsx`, `src/app/about/page.tsx`
- **Details**:
  - Homepage renders concise `isHighlight` overview (official motto `"মনুষ্যত্বের অর্জনের জন্য শিক্ষা"`, intro summary, 4 key metrics, and CTA to `/about`).
  - Dedicated `/about` route renders the complete chronological heritage timeline (`1930` → `1937` → `1971+` → present ~4,000 students, 20+ classrooms, 47 posts), dual historical narrative presentation (Alhaj Abdur Rahman Bhuiyan & Mohammad Israfil), annual magazine `"বাঙালির বাংলা"`, and Mission/Vision/Core Values.

### 2.5 Secondary Academics, Academic Calendar, Grading Scale & Examination Schedule
- **Status**: IMPLEMENTED
- **Source**: `src/components/Academics.tsx`, `src/components/AcademicCalendar.tsx`, `src/app/academics/page.tsx`
- **Details**:
  - Homepage renders concise `isHighlight` preview of the 3 academic streams (Science, Business Studies, Humanities) + 2026 achievement highlight & CTA to `/academics`, followed by the upcoming-events `AcademicCalendar` highlight (`isHighlight` mode).
  - Dedicated `/academics` route renders full subject breakdowns, internal & SSC examination schedule, official `eboardresults.com` tracking (`EIIN: 112380`), verified Dhaka Board PDF gazettes, 7-tier GPA scale (`A+ 5.00` through `F 0.00`), 2026 Chess achievement spotlight, and the full `AcademicCalendar` (interactive monthly grid + upcoming-events timeline with Exams/Holidays/Events filters driven by live Supabase `events` records).

### 2.6 Admissions Guidelines, Simple Form, Printable Receipt & Online Portal
- **Status**: IMPLEMENTED
- **Source**: `src/components/Admissions.tsx`, `src/components/AdmissionPortalView.tsx`, `src/components/AdmissionReceipt.tsx`, `src/app/admission-portal/page.tsx`
- **Details**:
  - Homepage renders concise `isHighlight` preview (Direct Online School Admission banner + 3-step summary + CTA to `/admission-portal#admission-form`).
  - Dedicated `/admission-portal` route hosts the direct Online Admission Form (Student Name BN/EN, Class 6–9, Male/Female gender, 17-digit Birth Registration duplicate guard, Father & Mother names, Guardian phone, Present Address/location, optional Previous School & GPA, passport photo upload), instant `MRHS-2026-XXXX` Tracking ID, Printable Admission Receipt (`window.print()` / PDF), Status Lookup with receipt preview, and full admissions policies (Dress Code, MPO stipends, and FAQ).

### 2.7 Campus Facilities, WASH & School Co-Curricular Features
- **Status**: IMPLEMENTED
- **Source**: `src/components/Facilities.tsx`, `src/app/facilities/page.tsx`, `src/lib/i18n/dictionaries.ts`
- **Details**:
  - Homepage renders concise `isHighlight` preview (4 core campus facilities + co-curricular highlight strip + CTA to `/facilities`).
  - Dedicated `/facilities` route renders all 8 campus facilities (including 20+ Academic Classrooms and Clean Drinking Water & WASH), 5 detailed co-curricular feature cards (English Debating Class, Co-curricular Activities, English Olympiad, Math Olympiad, Bangladesh Scouts), and 12 sports/cultural disciplines.

### 2.7b Administration & Managing Committee Governance
- **Status**: IMPLEMENTED
- **Source**: `src/components/Administration.tsx`, `src/app/administration/page.tsx`
- **Details**:
  - Homepage renders concise `isHighlight` preview of Head Teacher's Office and Managing Committee + CTA to `/administration`.
  - Dedicated `/administration` route renders the complete zero-fabrication transparency policy, 6-role statutory Managing Committee composition, NTRCA recruitment standard (47 posts), and 5 administrative wings.

### 2.8 Faculty & Staff Directory (Live Supabase Data)
- **Status**: IMPLEMENTED
- **Source**: `src/components/TeachersSection.tsx`, `src/app/teachers/page.tsx`, `src/app/api/public-data/route.ts`
- **Details**:
  - Fetches active and published teachers dynamically from Supabase `teachers` table with zero static seed fallbacks.
  - Homepage renders concise `isHighlight` preview (Head Teacher spotlight + 3 assistant cards + CTA to `/teachers`); `/teachers` displays the full 3-column desktop grid (`lg:grid-cols-3`) with large, crisp portrait frames (`object-cover object-top`).
  - Automatically renders each teacher's teaching subject (`subject` / `subject_bn` / `subject_en`) on both Head Teacher and Assistant Teacher cards as soon as populated in Supabase or edited in Admin Dashboard.
  - Strips personal phone numbers (`phone`, `mobile_number`) from public API/store reads and never displays teacher phone numbers on public pages (kept Admin-only).
  - Live search by teacher name, designation, department, or subject, plus designation filter tabs and instant realtime Admin/Supervisor sync.

### 2.9 Verified Photographic Gallery & Media Archive
- **Status**: IMPLEMENTED
- **Source**: `src/components/GallerySection.tsx`, `src/app/gallery/page.tsx`
- **Details**:
  - Fetches approved & published imagery directly from Supabase `gallery_media` and Supabase Storage.
  - Homepage renders concise `isHighlight` preview (top 3 photos + CTA to `/gallery`); `/gallery` renders full category filter tabs and an editorial lightbox modal featuring ambient blurred backdrop framing, keyboard/button Prev-Next navigation, original download button, and clean institutional captioning (without exposing internal DB status enums).

### 2.10 Smart Download Center
- **Status**: IMPLEMENTED
- **Source**: `src/components/DownloadsCenter.tsx`, `src/app/downloads/page.tsx`
- **Details**:
  - Live query of `public_downloads` for Class Routines, Syllabi, Admission Forms & Criteria, Academic Calendar, and General documents with Supabase Storage links resolved via `resolveStorageUrl`.
  - Homepage renders concise `isHighlight` preview (top 4 files + CTA to `/downloads`); `/downloads` renders keyword search, live category counts (`all`, `syllabus`, `routine`, `forms`, `calendar`, `general`), loading/error/empty states, and tabular file size formatting.

### 2.11 Parent Testimonials (Admin-Controlled Live CMS)
- **Status**: IMPLEMENTED
- **Source**: `src/components/TestimonialsSection.tsx`, `src/lib/data/testimonials.ts`, `src/app/admin/dashboard/page.tsx`
- **Details**:
  - Fetches genuine, published parent reviews stored in Supabase `news_articles` (tagged via `__MRHS_TESTIMONIAL__:` metadata prefix in `summary_en`) with instant realtime updates and zero hardcoded/fabricated reviews.
  - Supports CMS publish/draft control and display ordering (`Move Up` / `Move Down`), plus clean empty, loading, and retryable error states.

### 2.12 Final Admissions Call to Action & Verification Strip
- **Status**: IMPLEMENTED
- **Source**: `src/components/CallToAction.tsx`
- **Details**:
  - 2026 Admissions call to action banner with quick links, telephone hotline (`01855-908201`), and campus address.

### 2.13 Campus Location & Contact Form
- **Status**: IMPLEMENTED
- **Source**: `src/components/ContactSection.tsx`, `src/app/contact/page.tsx`
- **Details**:
  - Interactive contact form with honeypot bot trap to filter spam.
  - Official school coordinates, telephone, email (`mrhs1123800@gmail.com`), and Facebook page link.
  - Embedded responsive Google Map pinpointing Madanpur Bus Stand Adjacent campus location.

### 2.14 Dynamic Institutional Header, Accessibility Toolbar & Language Switcher
- **Status**: IMPLEMENTED
- **Source**: `src/components/AccessibilityBar.tsx`, `src/components/Navbar.tsx`, `src/components/NoticeTicker.tsx`, `src/lib/data/use-header-data.ts`, `src/lib/i18n/context.tsx`
- **Details**:
  - Three-band institutional header: compact `#0F2C59` top notification & utility bar (EIIN, exam center, establishment year, address, phone, language switcher, `A / A+ / A++` text scaler, contrast toggle), sticky `bg-white` branding band (school crest logo, institutional title, subtitle, search modal trigger, and quick action buttons), and `bg-slate-50` horizontal global navigation bar (`<NoticeTicker />` directly underneath).
  - Fetches school name, EIIN, exam center, establishment year, contact details, school logo, and latest notices dynamically from Supabase (`school_settings`, `gallery_media`, `notices`, `teachers`) with graceful omission when fields are empty and instant realtime reflection on Admin updates.
  - Dual-language toggle (Bangla / English / Bilingual mode) with navigation labels wired to `src/lib/i18n/dictionaries.ts`.
  - High-contrast mode toggle (`.contrast-high` WCAG 2.2 AA compliant) and font scaler (`normal`, `large`, `xlarge`).
  - Responsive mobile navigation drawer and site-wide directory search modal.
  - Skip to main content keyboard anchor.

---

## 3. Administrative Features (Admin & Supervisor CMS)

### 3.1 Admin & Supervisor Authentication
- **Status**: IMPLEMENTED
- **Source**: `src/app/admin/login/page.tsx`, `src/lib/supabase/auth.ts`
- **Details**:
  - Enforces real Supabase Auth sign-in via `supabase.auth.signInWithPassword` and role verification against `public.user_roles` (`super_admin`, `admin`, `supervisor`, `editor`).
  - Rejects unauthenticated users or users without an authorized CMS role.

### 3.2 Full-Access CMS Management Dashboard
- **Status**: IMPLEMENTED
- **Source**: `src/app/admin/dashboard/page.tsx`
- **Details**:
  - **Notice Management**: Create new notice, edit existing, publish/draft toggle, pin/unpin, and delete in Supabase.
  - **Teacher Management**: Full CRUD over teacher profiles, active/published toggles, and portrait uploads to Supabase Storage (`teachers/` folder).
  - **Multi-Image Gallery & Hero Banner Management**: Upload single or multiple images simultaneously to Supabase Storage (`gallery/` folder), replace existing images on edit, toggle publish status, delete items (cleaning up storage objects), and set any gallery image as the primary homepage Hero image.
  - **Downloads Management**: Add, update, and remove public academic files and routine links.
  - **Admission Applications**: View applicant passport photos (`student_photo_url`), review incoming applications, update review status (`submitted`, `verified`, `approved`, `rejected`), save review notes, and delete applications.
  - **News, Events & Parent Testimonials Management**: Full CRUD over `news_articles`, Academic Calendar `events` (including bilingual titles and schedule status), and CMS-controlled Parent Testimonials (Add, Edit, Delete, Publish/Draft toggle, and Up/Down display ordering) inside the `news_events` tab.
  - **Contact Inquiries**: Read messages sent through the contact form, mark as read/unread, and delete.
  - **Header & Institutional Settings**: Edit school name (BN/EN), EIIN, exam center, establishment year, contact phone/email, address, and upload/select Header Logo (`school_settings` + `gallery_media` `SITE_LOGO` action) with instant realtime sync to the public Header.

---

## 4. User Roles & Access Control

| Role | Access Level | Permissions |
|---|---|---|
| **Public Visitor** | Anonymous | Read published public pages, submit admission applications (with passport photo), submit contact inquiries, search teachers and notices, download public files. |
| **Supervisor / Admin / Super Admin / Editor** | Authenticated (`user_roles`) | Full content-management CRUD across all CMS sections (Teachers, Notices, Multi-Image Gallery & Hero Banner, Downloads, Admissions, News & Events, Contact Messages, Storage Uploads). |
