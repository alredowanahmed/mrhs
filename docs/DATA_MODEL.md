# DATA_MODEL.md - Database Schema, Entities & Access Policies

This document details the database architecture verified against Supabase SQL migrations (`/supabase/migrations/*.sql`) and TypeScript definitions (`/src/types/database.ts`).

---

## 1. Entity Relationship Overview

```
          ┌────────────────┐
          │  auth.users    │
          └───────┬────────┘
                  │ 1:1
          ┌───────▼────────┐       1:N      ┌───────────────┐
          │    profiles    ├───────────────►│  user_roles   │
          └───────┬────────┘                └───────────────┘
                  │
     ┌────────────┼───────────────────────────┬──────────────┐
     ▼            ▼                           ▼              ▼
┌─────────┐ ┌───────────┐               ┌───────────┐ ┌──────────────┐
│ notices │ │ teachers  │               │  gallery  │ │ student_     │
│         │ │           │               │  _media   │ │ admissions   │
└─────────┘ └───────────┘               └───────────┘ └──────────────┘
```

---

## 2. Table Specifications

### 2.1 `teachers` (`004_teachers_staff.sql` & `005_teachers_master_import.sql`)
Contains complete academic staff records for all 33 verified faculty members.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique teacher identifier |
| `serial_number` | INTEGER | UNIQUE, NOT NULL | Official gazette roster serial (1 to 33) |
| `name_bn` | TEXT | NOT NULL | Teacher full name in Bengali |
| `name_en` | TEXT | NOT NULL | Teacher full name in English |
| `designation_bn` | TEXT | NOT NULL | Bengali designation (e.g., প্রধান শিক্ষক) |
| `designation_en` | TEXT | NOT NULL | English designation (e.g., Headmaster) |
| `department` | TEXT | NOT NULL | Academic stream / department |
| `subject` | TEXT | NULLABLE | Primary teaching subject |
| `qualification_bn` | TEXT | NULLABLE | Bengali academic degrees (e.g., এম.এসসি, বি.এড) |
| `qualification_en` | TEXT | NULLABLE | English academic degrees |
| `photo_url` | TEXT | NULLABLE | Portrait image URL or storage path |
| `mobile_number` | TEXT | NULLABLE | Verified contact telephone number |
| `display_order` | INTEGER | DEFAULT 0 | Ordering index for directory rendering |
| `is_active` | BOOLEAN | DEFAULT TRUE | Active staff status |
| `is_published` | BOOLEAN | DEFAULT TRUE | Visibility in public directory |
| `created_at` | TIMESTAMPTZ | DEFAULT `NOW()` | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT `NOW()` | Last modification timestamp |

### 2.2 `notices` (`001_initial_schema.sql`)
Official administrative circulars, exam schedules, and board gazettes.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Notice ID |
| `title_bn` | TEXT | NOT NULL | Notice headline in Bengali |
| `title_en` | TEXT | NOT NULL | Notice headline in English |
| `content_bn` | TEXT | NOT NULL | Notice body in Bengali |
| `content_en` | TEXT | NOT NULL | Notice body in English |
| `category` | TEXT | CHECK IN (`academic`, `exam`, `admission`, `administrative`, `emergency`) | Category tag |
| `status` | TEXT | CHECK IN (`draft`, `published`, `archived`) | Publication status |
| `is_pinned` | BOOLEAN | DEFAULT FALSE | Highlight flag for top noticeboard priority |
| `file_url` | TEXT | NULLABLE | URL of attached PDF document |
| `file_name` | TEXT | NULLABLE | File name of attachment |
| `published_at` | TIMESTAMPTZ | DEFAULT `NOW()` | Publication date |

### 2.3 `gallery_media` (`003_gallery_media.sql` & `006_gallery_media_management.sql`)
Verified campus photography and media archives.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Image record ID |
| `image_id` | TEXT | UNIQUE | Human-readable asset ID |
| `title_bn` | TEXT | NOT NULL | Title in Bengali |
| `title_en` | TEXT | NOT NULL | Title in English |
| `category` | TEXT | NOT NULL | Category (e.g., `Campus`, `Academic`, `Events`) |
| `storage_path` | TEXT | NOT NULL | Asset file path or public image URL |
| `source_url` | TEXT | NULLABLE | Verified external citation (e.g., Google Maps listing) |
| `copyright_owner` | TEXT | NOT NULL | Legal copyright holder |
| `attribution` | TEXT | NOT NULL | Photographic credit line |
| `is_hero` | BOOLEAN | DEFAULT FALSE | Set to TRUE if chosen as primary homepage hero |
| `is_published` | BOOLEAN | DEFAULT TRUE | Visibility toggle |

### 2.4 `student_admissions` (`002_student_admissions.sql` & `009_simple_admissions_and_payment_prep.sql`)
Incoming simple student admission portal applications with future payment readiness.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Application ID |
| `application_no` | TEXT | UNIQUE, NOT NULL | Tracking code (e.g., `MRHS-2026-XXXX`) |
| `academic_year` | INTEGER | DEFAULT `2026`, NOT NULL | Target admission session year |
| `student_name_bn` | TEXT | NOT NULL | Student name in Bengali |
| `student_name_en` | TEXT | NOT NULL | Student name in English |
| `gender` | TEXT | NOT NULL | Gender (`male`, `female`, `other`) |
| `date_of_birth` | DATE | NOT NULL | Birth date |
| `birth_registration_no` | TEXT | NOT NULL | 10–17 digit digital birth certificate number |
| `applying_for_class`| TEXT | NOT NULL | Target class (`Class 6`, `Class 7`, `Class 8`, `Class 9`) |
| `desired_stream` | TEXT | NULLABLE | Preferred stream (for Class 9) |
| `guardian_name` | TEXT | NULLABLE | Primary parent/guardian name (replaces mandatory split fields in simple form) |
| `father_name`, `mother_name`, `present_address` | TEXT | NULLABLE | Optional legacy fields relaxed in `009` |
| `guardian_phone` | TEXT | NOT NULL | Guardian 11-digit BD mobile number |
| `student_photo_url`| TEXT | NULLABLE | Uploaded student passport photo URL in Supabase Storage (`admissions/` folder) |
| `status` | TEXT | CHECK IN (`submitted`, `under_review`, `verified`, `approved`, `rejected`) | Processing status |
| `payment_status` | TEXT | CHECK IN (`unpaid`, `pending`, `paid`, `failed`, `refunded`) | Admission fee payment state (ready for bKash/Nagad/SSLCommerz) |
| `payment_amount`, `payment_method`, `transaction_id`, `paid_at` | NUMERIC / TEXT / TIMESTAMPTZ | NULLABLE / DEFAULT `0` | Future gateway payment metadata |
| `submission_date` | TIMESTAMPTZ | DEFAULT `NOW()` | Submission timestamp |

- **`admission_payments`** (`009_simple_admissions_and_payment_prep.sql`): Payment gateway ledger (`admission_id`, `application_no`, `gateway`, `amount`, `status`, `tran_id`, `val_id`, `gateway_payload`) secured via `is_school_admin()` RLS.

### 2.5 Supporting Tables & Storage
- **`school_settings`** (`008_school_settings.sql`): Singleton institutional header & contact metadata (`school_name_bn`, `school_name_en`, `eiin`, `exam_center_code`, `exam_center_name_bn`, `exam_center_name_en`, `established_year`, `contact_phone`, `contact_email`, `address_bn`, `address_en`, `logo_url`).
- **`public_downloads`**: Academic files, class routines, and forms (`category`, `file_url`, `download_count`).
- **`contact_messages`**: Inbound inquiry submissions (`sender_name`, `sender_email`, `subject`, `message`, `status`).
- **`news_articles`** & **`events`**: School news releases, Academic Calendar events, and CMS-controlled Parent Testimonials (stored in `news_articles` using the `__MRHS_TESTIMONIAL__:` metadata prefix in `summary_en` parsed via `src/lib/data/testimonials.ts` for ordering and guardian role/student relation without altering table schema).
- **`profiles`** & **`user_roles`**: Administrative user profiles linked to Supabase Auth (`super_admin`, `admin`, `supervisor`, `editor` — `supervisor` added in `007_supervisor_role_rls_and_storage.sql`).
- **`audit_logs`**: System event tracking for administrative actions.
- **Storage Bucket (`gallery`)**: Public-read bucket (`10MB` max, `jpeg/png/webp/gif`) storing `gallery/`, `teachers/`, `admissions/`, and `branding/` media via `src/lib/supabase/storage.ts`.

---

## 3. Row Level Security (RLS) Policies (`007_supervisor_role_rls_and_storage.sql` & `008_school_settings.sql`)

All tables in `public` schema and `storage.objects` have Row Level Security enabled. `public.is_school_admin()` grants full CMS access to `'super_admin'`, `'admin'`, `'supervisor'`, and `'editor'`:

| Table / Bucket | Public Access (Anonymous) | Authenticated Admin & Supervisor Access (`is_school_admin()`) |
|---|---|---|
| `school_settings` | SELECT (public institutional metadata & logo) | Full CRUD |
| `teachers` | SELECT (where `is_active = true AND is_published = true`) | SELECT, INSERT, UPDATE, DELETE (Full CRUD) |
| `notices` | SELECT (where `status = 'published'`) | Full CRUD |
| `gallery_media` | SELECT (where `is_published = true AND approval_status = 'approved'`) | Full CRUD |
| `public_downloads` | SELECT (public reads) | Full CRUD |
| `news_articles` | SELECT (where `status = 'published'`) | Full CRUD |
| `events` | SELECT (public reads) | Full CRUD |
| `student_admissions`| INSERT (submit application), SELECT (status lookup) | Full CRUD (SELECT, INSERT, UPDATE, DELETE) |
| `contact_messages` | INSERT (with honeypot check) | Full CRUD (SELECT, UPDATE, DELETE) |
| `storage.objects` (`gallery`) | SELECT (public view), INSERT limited to `admissions/%` | Full CRUD (`FOR ALL`) across `gallery/`, `teachers/`, `admissions/`, `branding/` |
