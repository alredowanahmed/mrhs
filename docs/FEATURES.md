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
  - Dedicated `/admission-portal` route hosts the direct Online Admission Form (Student Name BN/EN, Class 6–9, Male/Female gender, 17-digit Birth Registration duplicate guard, Father & Mother names, Guardian phone, Present Address/location, optional Previous School & GPA, passport photo upload, an always-visible **Payment Preference Toggle** allowing guardians to choose **Online Payment (bKash / Nagad / Upay / Rocket)** with sender number & `TrxID` or **School-Counter Cash Payment** — with an alert & 1-click fallback if online MFS numbers are not configured — plus an always-visible **`অভিভাবকদের জন্য পেমেন্ট নির্দেশনা`** callout displaying admin-configured instructions), instant `MRHS-2026-XXXX` Tracking ID, Printable Admission Receipt (`window.print()` / PDF showing `Verified Paid`, `Pending Verification`, or `Unpaid — Payable at School Counter`), Status Lookup with optional inline `TrxID` submission/resubmission (`POST /api/admissions/submit-payment`), and full admissions policies (Dress Code, MPO stipends, and FAQ).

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

### 2.8 Faculty & Staff Showcase & Directory (Live Supabase Data)
- **Status**: IMPLEMENTED
- **Source**: `src/components/TeachersSection.tsx`, `src/lib/data/teacher-profile.ts`, `src/app/teachers/page.tsx`, `src/app/api/public-data/route.ts`, `src/components/erp/cms/AdminCmsModals.tsx`
- **Details**:
  - Fetches active and published teachers dynamically from Supabase `teachers` table (`is_active !== false && is_published !== false`) ordered by `display_order` and `serial_number`, with zero hardcoded teachers or stock photos.
  - Renders a clean 2-column editorial Faculty Spotlight (`#teachers-showcase`, strict `4:5` portrait framing with zero text overlaid on faces, zero mobile name/CTA duplication, prioritizing photo-backed profiles in the switcher rail while allowing any directory member to be spotlighted).
  - Enriches teachers server-side via `/api/public-data?table=teachers` with non-PII current-session `assigned_classes` & subjects when service-role credentials are available, while stripping personal phone numbers (`phone`, `mobile_number`) and `user_id` from all public responses.
  - On `/teachers` (`isHighlight={false}`), renders an elevated Head Teacher feature banner alongside a uniform compact portrait-thumbnail directory grid (replacing tall empty boxes with crisp monogram/portrait frames) plus an overflow-proof scrollable Detail Modal (`max-h-[88vh]`) with collapsible `"পুরো বায়ো পড়ুন"` toggle for long biographies.
  - Admin CMS Add/Edit Teacher modals and `/faculty-update` enforce a `320`-character biography budget (`TEACHER_BIO_MAX_LENGTH`) with live character counters alongside experience, joining year, qualifications, and instant realtime sync.

### 2.9 Verified Photographic Gallery & Media Archive
- **Status**: IMPLEMENTED
- **Source**: `src/components/GallerySection.tsx`, `src/app/gallery/page.tsx`
- **Details**:
  - Fetches approved & published imagery directly from Supabase `gallery_media` and Supabase Storage, prioritizing `is_hero` featured images first and falling back gracefully on image errors.
  - Homepage renders an asymmetric 3-photo highlight spread (`isHighlight`) linking to `/gallery`; `/gallery` opens with an institutional navy exhibition header, bilingual category filter tabs restricted to populated categories (with live photo counts), and a 3-tier magazine layout (Lead horizontal split -> 2-column -> 3-column grid) that avoids orphan rows.
  - Opens an overflow-proof `#07162B` studio lightbox (`max-h-[90vh]`) with keyboard/button Prev-Next navigation, original download link, collapsible `"পুরো বিবরণ পড়ুন"` toggle for long historical captions, and clean institutional attribution.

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
  - Mobile-friendly login layout with `min-h-[44px]` touch targets and iOS zoom-safe input sizing.

### 3.2 Full-Access CMS & ERP Management Dashboard (`/admin/dashboard/*`)
- **Status**: IMPLEMENTED
- **Source**: `src/app/admin/dashboard/layout.tsx`, `src/app/admin/dashboard/page.tsx`, `src/app/admin/dashboard/*/page.tsx`, `src/components/erp/AdminPortalContext.tsx`, `src/components/erp/cms/*`
- **Details**:
  - **SaaS Application Shell**: Fixed collapsible left sidebar (`252px` / `72px` icon mode), mobile off-canvas drawer, sticky top bar with quick module search, live notifications popover, breadcrumbs, and dedicated sub-routes (zero horizontal navigation tabs).
  - **Overview Dashboard (`/admin/dashboard`)**: Real-time KPI cards, `SimpleBarChart` analytics for class distribution & monthly fee collection, pending action queue (admissions, attendance corrections, unread messages), and recent audit logs.
  - **Dedicated Sub-Routes**: `/admissions`, `/students`, `/classes`, `/sessions`, `/subjects`, `/enrollments`, `/exams`, `/marks`, `/result-approval`, `/published-results`, `/merit-lists`, `/grading`, `/attendance`, `/fee-structures`, `/invoices`, `/payments`, `/refunds`, `/teachers`, `/guardians`, `/users`, `/homework`, `/notices`, `/events`, `/certificates`, `/gallery`, `/reports`, `/audit-logs`, `/cms`, `/settings`.
  - **User & Role Management (`/admin/dashboard/users`)**: View portal user roles (`user_roles`) and provision new accounts via `/api/erp/users`.
  - **Automatic Media Optimization & 1-Click CSV Backup (`/admin/dashboard/settings`)**: Automatically shrinks uploaded gallery photos, teacher portraits, admission photos, logos, and scanned image documents in-browser before Storage upload (`src/lib/media/compress.ts`), supports external logo URLs (`top4top.io`), and includes 1-click UTF-8 BOM CSV database backup downloads for Students, Admissions, Teachers, Fee Invoices, and Notices (`src/lib/erp/backup-export.ts`).

---

## 4. User Roles & Access Control

| Role | Access Level | Permissions |
|---|---|---|
| **Public Visitor** | Anonymous | Read published public pages, submit admission applications (with passport photo), track application status via phone/birth-reg verification, submit contact inquiries, verify QR Student IDs & Certificates (`/verify`), download public files. |
| **Student / Guardian** | Authenticated (`student` / `guardian` in `user_roles`) | Sign in at `/portal/login` → `/student-portal`; view historical enrollments, published results & PDF marksheets, attendance, fee invoices, server-verified payment receipts, homework, signed documents & certificates, and notifications. |
| **Teacher** | Authenticated (`teacher` in `user_roles`) | Sign in at `/portal/login` → `/teacher-portal`; manage assigned classes, daily attendance & correction requests, exam marks entry, homework assignments, routines & reports. |
| **Supervisor / Admin / Super Admin / Editor** | Authenticated (`user_roles`) | Full CMS + ERP CRUD across all sub-routes (`/admin/dashboard/*`): Teachers, Notices (with PDF upload), Gallery, Downloads (with PDF upload), Admissions Approval, Students & Promotions, Academics, Exams & Merit Ranking, Attendance Corrections, Fees, Refunds & Bank Counter Receipts, Homework, Certificates, User Roles, Notifications & Audit Logs. |

---

## 5. Complete Digital School ERP + SIS Modules

- **Unified Portal Login (`/portal/login`)**: Clean light SaaS role sign-in routing to `/admin/dashboard`, `/teacher-portal`, or `/student-portal`. Supports signing in with Email OR Permanent Student ID (`MRHS-YYYY-NNNN` normalized to `${studentCode}@student.mrhs.edu.bd`).
- **Shift- & Gender-Aware Academics and Fee Structures (`/admin/dashboard/academics`, `/admin/dashboard/fees`)**: Supports `morning` (প্রভাতি), `day` (দিবা), and `combined` shifts alongside `boys` (ছাত্র), `girls` (ছাত্রী), and `combined` gender sections per class, plus fee frequency scheduling (`annual` for Session Fee, `monthly` for Tuition Fee, `annual` or `per_exam` for Exam Fee, `one_time` for Admission Fee).
- **Teacher Portal (`/teacher-portal` + 12 sub-routes)**: Overview dashboard plus `/profile`, `/classes`, `/subjects`, `/students`, `/routine`, `/attendance`, `/attendance-history`, `/marks` (assigned subjects, historical rolls, dynamic components, CSV export/import, debounced auto-save draft, submit & lock), `/results`, `/homework`, `/reports`, and `/performance`.
- **Student & Guardian Portal (`/student-portal` + 13 sub-routes)**: Guardian multi-ward switcher in top header, **QR Code Scanner Modal** (`QrCodeScannerModal`), Overview plus `/profile` (with QR ID Card & permitted contact updates), `/results`, `/exam-history`, `/marksheet` (individual PDF Marksheet + cumulative Transcript), `/routine`, `/homework`, `/invoices`, `/payments` (SSLCommerz checkout), `/payment-history`, `/receipts` (Digital Receipt PDF), `/attendance`, `/notices`, and `/documents` (signed private docs & verifiable certificates).
- **Public Result Search (`/results`)**: Rate-limited public search backed by `/api/results/search` (`GET` metadata + `POST` DOB-verified `lookup_published_result()` RPC).
- **Public QR Verification (`/verify`)**: Rate-limited non-PII verification lookup via `/api/verify/[code]` for Student ID cards and school certificates (requires second-factor verification and omits sensitive health fields like `blood_group`).
- **Teacher & Guardian Mobile-First Quick Action Grids (`/teacher-portal`, `/student-portal`)**: 4-tile touch-friendly dashboards for senior teachers and guardians — teachers jump directly to Attendance, Marks Entry, Homework, or Guardian Note modal; guardians jump directly to Results/Marksheet, Attendance, Fees/Payments, or Alerts & Notices.
- **Teacher-to-Guardian Feedback Notes (`/api/erp/guardian-notes`, `TeacherGuardianNoteModal`)**: Staff can post categorized Bangla feedback notes directly to a student's linked guardian; saving a note automatically creates an in-app `portal_notifications` alert and enqueues an SMS-ready alert row. Guardians view notes live inside `/student-portal`.
- **Automated In-App Alerts & SMS-Ready Queue (`/api/erp/alerts/send`, `/api/erp/alerts/queue`, `AdminSmsQueuePanel`)**:
  - Automatically fires in-app alerts and queues SMS-ready rows for all 5 events: student marked absent, exam results published, fee invoice due reminder (1-click trigger in Admin), new homework or class notice posted, and teacher feedback note.
  - Admin panel (`/admin/dashboard` notifications view) provides status filter pills, mark-sent/cancel controls, formula-injection-safe CSV export for bulk SMS portals, and optional server-only webhook dispatch when `SMS_GATEWAY_WEBHOOK_URL` is configured.
- **Direct MFS (bKash/Nagad/Upay/Rocket) SMS Auto-Verification & Unified MRHS Pay Checkout**:
  - Split-screen multi-tab checkout at `/student-portal/payments` inspired by modern Bangladesh gateways across 4 engines: (1) Official **bKash Tokenized Checkout v1.2.0-beta** (`/api/payments/bkash/init`, `/api/payments/bkash/callback`, `src/lib/erp/bkash.ts`) for real bKash OTP + PIN payments exclusively on bKash's hosted page; (2) **Direct MFS + Android SMS Auto-Verify** (0% fee, `/api/payments/sms-webhook`, `/api/payments/mfs/submit`, `incoming_mfs_sms`); (3) **BanglaQR (EMVCo Dynamic / Static QR)** (`/api/payments/banglaqr/qr`, `/api/payments/banglaqr/submit`, `/api/erp/payments/banglaqr-settings`, `src/lib/erp/banglaqr.ts`, `StudentBanglaQrTab`, `AdminBanglaQrPanel`) generating invoice amount-locked QR codes with CRC-16 validation for bKash, Nagad, Rocket, CellFin, Citytouch, BRAC Astha, Upay, and Pathao Pay (queued into Admin verification); and (4) **SSLCommerz Cards & Net Banking** (Visa, Mastercard, Amex, DBBL Nexus, BRAC, City, EBL, etc.) + School Office/Bank Counter tab.
  - Non-sensitive capability discovery (`GET /api/payments/methods`) exposes boolean status flags to both checkout and Admin (`AdminPaymentGatewaysCard`, `AdminBanglaQrPanel`, `AdminMfsSmsPanel` inside `/admin/dashboard/payments`). Zero secrets, raw PINs/OTPs, raw EMV payloads, or raw card numbers are ever exposed publicly.
- **SEO & Crawler Alignment (`src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/layout.tsx`)**: Dynamic `robots.txt` (disallowing `/admin/`, `/api/`, `/portal/`, `/faculty-update`), public `sitemap.xml`, and env-driven canonical/OpenGraph/JSON-LD `SITE_URL` defaulting to `https://mrhsedubd.vercel.app`.
- **Public Online Admission (`/admission-portal`) & Optional Auto Student Login**: Session-aware application form with duplicate birth-registration prevention, private document upload (`/api/admissions/upload-doc`), flexible optional bKash/Nagad/Upay/Rocket MFS `TrxID` submission vs school office payment (`/api/admissions/submit-payment`), Admin `TrxID` verification (`/api/erp/admissions/verify-payment` via `/admin/dashboard/admissions` & `/admin/dashboard/settings`), printable receipt, status lookup, and optional Admin-triggered one-click automatic Student ID + temporary password provisioning on Admission Approval (`/api/erp/admissions/approve`).
- **Unlisted Teacher Profile Verification Form (`/faculty-update`) & Admin Approval Queue (`/admin/dashboard/teachers`)**:
  - Unlisted (`noindex, nofollow`, hidden from public navigation) Group-PIN-protected workflow shareable by the Head Teacher in the Teachers' group.
  - Pre-fills existing teacher data from `public.teachers` with visual filled-vs-missing badges, supports direct portrait photo upload to `gallery/teachers/`, omits `display_order` (Admin-only), and routes submissions into `teacher_profile_submissions` (`pending`).
  - Super Admin / Admin / Supervisor reviews side-by-side diffs (`বর্তমান তথ্য` vs `নতুন প্রস্তাবিত তথ্য` and portrait photo comparison) in `/admin/dashboard/teachers`, configures/rotates the Faculty Group PIN, and clicks **Approve & Apply** to update `public.teachers` with audit logging and cache revalidation.
