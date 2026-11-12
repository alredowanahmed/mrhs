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
  - Continuous sliding marquee ticker displaying BISE Dhaka, SSC Exam Center 848, DSHE Ministry of Education, NCTB, Sheikh Russel Digital Lab, and Bangladesh Scouts.
  - Soft left and right edge gradient masks.

### 2.3 Live Filterable Noticeboard & Urgent Ticker
- **Status**: IMPLEMENTED
- **Source**: `src/components/Noticeboard.tsx`, `src/components/NoticeTicker.tsx`
- **Details**:
  - Urgent notice top marquee synced to latest published circular.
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
  - Generates unique application tracking number (e.g., `MRHS-2026-XXXX`).
  - Live application status search lookup by application number.
  - Link out to central government digital lottery portal (`gsa.teletalk.com.bd`).

### 2.7 Campus Facilities & Modern Infrastructure
- **Status**: IMPLEMENTED
- **Source**: `src/components/Facilities.tsx`
- **Details**:
  - Grid covering 6 facilities: General Science Lab, ICT Computer Lab, Library, 4.5-Acre Sports Field, Shahid Minar & Cultural Yard, Multimedia Classrooms.

### 2.8 Faculty & Staff Directory (33 Verified Members)
- **Status**: IMPLEMENTED
- **Source**: `src/components/TeachersSection.tsx`, `src/app/teachers/page.tsx`
- **Details**:
  - Complete list of all 33 verified teachers and staff drawn from official school gazette data.
  - Headmaster, Assistant Headmaster, senior teachers, subject teachers, and office staff.
  - Live search by teacher name, department, or subject.
  - Filter by department tabs (`all`, `administrative`, `science`, `humanities`, `business`, `language`, `general`).
  - Active profile modal with qualifications, mobile number, and verified badges.
  - Real-time updates from Admin Dashboard propagate immediately to this directory.

### 2.9 Verified Photographic Gallery & Media Archive
- **Status**: IMPLEMENTED
- **Source**: `src/components/GallerySection.tsx`, `src/app/gallery/page.tsx`
- **Details**:
  - Authentic campus imagery categorized into Campus, Academic, Sports, Events, Facilities.
  - Category filter tabs.
  - Lightbox modal with zoom, copyright verification, and source attribution.

### 2.10 Public Downloads Center
- **Status**: IMPLEMENTED
- **Source**: `src/components/DownloadsCenter.tsx`, `src/app/downloads/page.tsx`
- **Details**:
  - Downloadable PDFs and markdown files for Class Routines, Syllabi, Admission Criteria, Exam Notices, Academic Calendar.
  - Filter by category tab with direct download links.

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

### 2.14 Accessibility Toolbar & Language Switcher
- **Status**: IMPLEMENTED
- **Source**: `src/components/AccessibilityBar.tsx`, `src/lib/i18n/context.tsx`
- **Details**:
  - Dual-language toggle (Bangla / English / Bilingual mode).
  - High-contrast mode toggle (`.contrast-high` WCAG 2.2 AA compliant).
  - Font scaler (`normal`, `large`, `extra-large`).
  - Skip to main content keyboard anchor.

---

## 3. Administrative Features (Super Admin)

### 3.1 Admin Authentication
- **Status**: IMPLEMENTED
- **Source**: `src/app/admin/login/page.tsx`
- **Details**:
  - Secure credential sign-in via Supabase Auth.
  - Local administrator emergency access mode when offline or testing without Supabase keys.
  - Automatic redirect to `/admin/dashboard` upon authenticated state.

### 3.2 Super Admin Management Dashboard
- **Status**: IMPLEMENTED
- **Source**: `src/app/admin/dashboard/page.tsx`
- **Details**:
  - **Notice Management**: Create new notice, edit existing, pin/unpin, and delete. Immediate store update and real-time broadcast.
  - **Teacher Management**: Edit designation, qualifications, mobile number, active status, and upload/update teacher photos.
  - **Gallery & Hero Banner Management**: Upload new images, delete items, and set any gallery image as the primary homepage Hero image with one click.
  - **Downloads Management**: Add, update, and remove public academic files and routine links.
  - **Admission Applications**: Review incoming student applications, update review status (`pending`, `verified`, `approved`, `rejected`), filter by class.
  - **Contact Inquiries**: Read messages sent through the contact form, mark as read/responded.
  - **Export / Backup**: Local JSON backup of active school data.

---

## 4. User Roles & Access Control

| Role | Access Level | Permissions |
|---|---|---|
| **Public Visitor** | Anonymous | Read all public pages, submit admission applications, submit contact inquiries, search teachers and notices, download public PDFs. |
| **Editor / Staff** | Authenticated | Create and update notices, download applicant lists. |
| **Super Admin** | Authenticated (Admin) | Full CRUD over teachers, notices, gallery, hero banner, downloads, admissions, and system settings. |
