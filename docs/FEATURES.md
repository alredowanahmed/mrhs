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

### 2.3 Live Filterable Noticeboard & Urgent Ticker
- **Status**: IMPLEMENTED
- **Source**: `src/components/Noticeboard.tsx`, `src/components/NoticeTicker.tsx`, `src/lib/data/use-header-data.ts`
- **Details**:
  - Thin notice ticker rendered below the main navigation bar across all public routes, synced in real time to the latest published/pinned circular in Supabase `notices` and linked directly to `/notices`.
  - Tabbed category filter (`all`, `academic`, `exam`, `admission`, `administrative`).
  - Pinned notice prioritization with amber highlight.
  - Expand/collapse notice details and direct PDF downloads (Dhaka Board 2026 circulars, Center Code 848 gazette).
  - Wired to unified school store with live cross-tab and database sync.

### 2.4 History & Dual-Founder Heritage Narrative
- **Status**: IMPLEMENTED
- **Source**: `src/components/AboutHeritage.tsx`
- **Details**:
  - Documents the 1937 establishment in Bandar Upazila.
  - Dual historical narrative presentation (Honoring local patrons Alhaj Abdur Rahman & local community records) ensuring strict historical integrity without taking arbitrary unverified sides.
  - Institutional benchmarks (EIIN 112380, co-education, 4.50-acre land).

### 2.5 Secondary Academics & 3 Educational Streams
- **Status**: IMPLEMENTED
- **Source**: `src/components/Academics.tsx`
- **Details**:
  - Secondary scope: Classes 6 through 10 under National Curriculum (NCTB / BISE Dhaka).
  - Stream cards for Science (বিজ্ঞান), Business Studies (ব্যবসায় শিক্ষা), and Humanities (মানবিক) with core subject breakdowns and lab prerequisites.

### 2.6 Online Student Admission Application Portal
- **Status**: IMPLEMENTED
- **Source**: `src/components/AdmissionPortalView.tsx`, `src/app/admission-portal/page.tsx`
- **Details**:
  - Comprehensive student application form (Bangla & English names, birth reg. number, class selection 6–9, father/mother NID, guardian phone, previous GPA).
  - Student passport-size photo upload directly to Supabase Storage (`gallery` bucket `admissions/` folder), stored in `student_photo_url` and displayed on submission receipts and application tracking cards.
  - Generates unique application tracking number (e.g., `MRHS-2026-XXXX`).
  - Live application status search lookup by application number.
  - Link out to central government digital lottery portal (`gsa.teletalk.com.bd`).

### 2.7 Campus Facilities & School Co-Curricular Features
- **Status**: IMPLEMENTED
- **Source**: `src/components/Facilities.tsx`, `src/lib/i18n/dictionaries.ts`
- **Details**:
  - Core campus infrastructure grid covering 6 facilities: General Science Lab, Digital & IT Lab, Central Library, 4.5-Acre Sports Field, Shahid Minar & Cultural Yard, and Multimedia Classrooms.
  - Dedicated School Features & Co-curricular Activities section highlighting English Debating Class, Co-curricular Activities, English Olympiad, Math Olympiad, and Bangladesh Scouts.

### 2.8 Faculty & Staff Directory (Live Supabase Data)
- **Status**: IMPLEMENTED
- **Source**: `src/components/TeachersSection.tsx`, `src/app/teachers/page.tsx`
- **Details**:
  - Fetches active and published teachers dynamically from Supabase `teachers` table with zero static seed fallbacks.
  - Displays uploaded teacher portraits from Supabase Storage (`photo_url`), designation, department, and qualifications.
  - Live search by teacher name, department, or subject, plus department filter tabs.
  - Real-time updates and deletions from Admin/Supervisor Dashboard propagate immediately.

### 2.9 Verified Photographic Gallery & Media Archive
- **Status**: IMPLEMENTED
- **Source**: `src/components/GallerySection.tsx`, `src/app/gallery/page.tsx`
- **Details**:
  - Fetches approved & published imagery directly from Supabase `gallery_media` and Supabase Storage.
  - Category filter tabs and lightbox modal with zoom, copyright verification, and source attribution.

### 2.10 Public Downloads Center
- **Status**: IMPLEMENTED
- **Source**: `src/components/DownloadsCenter.tsx`, `src/app/downloads/page.tsx`
- **Details**:
  - Live query of `public_downloads` for Class Routines, Syllabi, Admission Criteria, Exam Notices, Academic Calendar.
  - Filter by category tab with direct download links and download counter.

### 2.11 Community Trust & Alumni Testimonials
- **Status**: IMPLEMENTED
- **Source**: `src/components/TestimonialsSection.tsx`
- **Details**:
  - 3-column designed testimonial cards featuring guardian representative, distinguished alumnus (Engr. Tanvir Ahmed, SSC 2011), and academic inspector.
  - Soft quotes, batch tags, and author chips.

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
  - **News & Events Management**: Full CRUD over `news_articles` and `events`.
  - **Contact Inquiries**: Read messages sent through the contact form, mark as read/unread, and delete.
  - **Header & Institutional Settings**: Edit school name (BN/EN), EIIN, exam center, establishment year, contact phone/email, address, and upload/select Header Logo (`school_settings` + `gallery_media` `SITE_LOGO` action) with instant realtime sync to the public Header.

---

## 4. User Roles & Access Control

| Role | Access Level | Permissions |
|---|---|---|
| **Public Visitor** | Anonymous | Read published public pages, submit admission applications (with passport photo), submit contact inquiries, search teachers and notices, download public files. |
| **Supervisor / Admin / Super Admin / Editor** | Authenticated (`user_roles`) | Full content-management CRUD across all CMS sections (Teachers, Notices, Multi-Image Gallery & Hero Banner, Downloads, Admissions, News & Events, Contact Messages, Storage Uploads). |
