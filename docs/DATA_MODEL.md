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
| `payment_status` | TEXT | CHECK IN (`unpaid`, `pending`, `paid`, `failed`, `refunded`) | Admission fee payment state (`pending` for unverified bKash/Nagad TrxID, `paid` once verified, `unpaid` for school office payment) |
| `payment_amount`, `payment_method`, `transaction_id`, `payment_sender_number`, `paid_at` | NUMERIC / TEXT / TIMESTAMPTZ | NULLABLE / DEFAULT `0` | MFS (`bkash`, `nagad`, `school_office`) & gateway metadata (`016_admission_mfs_payments.sql` adds `payment_sender_number`, `idx_unique_admission_mfs_trx_id`, and `trg_guard_public_admission_insert` anti-spoofing trigger) |
| `submission_date` | TIMESTAMPTZ | DEFAULT `NOW()` | Submission timestamp |

- **`admission_payments`** (`009_simple_admissions_and_payment_prep.sql`): Payment gateway & MFS verification ledger (`admission_id`, `application_no`, `gateway`, `amount`, `status`, `tran_id`, `val_id`, `gateway_payload`) secured via `is_school_admin()` RLS.

### 2.5 Supporting Tables & Storage
- **`school_settings`** (`008_school_settings.sql` & `016_admission_mfs_payments.sql`): Singleton institutional header, contact, and optional Admission MFS payment metadata (`school_name_bn`, `school_name_en`, `eiin`, `exam_center_code`, `exam_center_name_bn`, `exam_center_name_en`, `established_year`, `contact_phone`, `contact_email`, `address_bn`, `address_en`, `logo_url`, `admission_fee_enabled`, `admission_fee_amount`, `bkash_number`, `bkash_account_type`, `nagad_number`, `nagad_account_type`, `payment_instructions_bn`).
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
| `student_admissions`| INSERT (submit application), verified status via `lookup_admission_status()` RPC (no blanket anon SELECT) | Full CRUD (SELECT, INSERT, UPDATE, DELETE) |
| `contact_messages` | INSERT (with honeypot check) | Full CRUD (SELECT, UPDATE, DELETE) |
| `storage.objects` (`gallery`) | SELECT (public view), INSERT limited to `admissions/%` (`jpeg/png/webp/gif` only) | Full CRUD (`FOR ALL`) across `gallery/`, `teachers/`, `admissions/`, `branding/` |
| `storage.objects` (`documents`) | SELECT (public PDFs for `notices/`, `downloads/`, `homework/`), `student-docs/` restricted to `is_school_teacher()` (`018`) | Full CRUD across `notices/`, `downloads/`, `student-docs/`, `homework/` |

---

## 4. Complete School ERP + SIS Tables (`supabase/migrations/010_erp_sis_complete.sql`)

Migration `010_erp_sis_complete.sql` extends `user_roles` (`teacher`, `student`, `guardian`), introduces `can_access_student(UUID)` and `is_school_staff()`, removes blanket anonymous `SELECT` on `student_admissions` in favor of `lookup_admission_status(p_application_no, p_phone_or_birth_reg)`, and adds normalized ERP/SIS tables:

- **Academic Management**: `academic_sessions`, `school_classes`, `class_sections`, `subjects`, `teacher_assignments`, `grading_policies`.
- **Student Information System (SIS)**: `students` (permanent `student_code`, QR verification token, `user_id`), `student_enrollments` (preserves historical session, class, section, and roll numbers across promotions), `student_guardians` (links guardian auth accounts to students), `student_documents`.
- **Examination & Results**: `exams` (`mid_term`, `monthly`, `half_yearly`, `final`, `annual`, `pre_test`, `test`; workflow `draft` → `submitted` → `approved` → `published`), `exam_marks`, `exam_results_summary`.
- **Attendance**: `attendance_records` (unique per student + date), `attendance_corrections` (teacher request → admin approval).
- **Fee & Payment Ledger**: `fee_structures`, `fee_invoices`, `payment_transactions` (server-verified gateway IPN + bank counter receipts; immutable digital receipt numbers).
- **Operations & Communication**: `homework_assignments`, `student_certificates` (verifiable by `certificate_no` / `verification_code`), `portal_notifications`.
- **Phase 1 RBAC & Guardian Master Normalization (`011_phase1_rbac_and_guardians.sql`)**:
  - `guardians`: Normalized master guardian profiles (`user_id`, `full_name_bn`, `full_name_en`, `phone` UNIQUE, `email`, `nid_number`) linked to `student_guardians.guardian_id`.
  - `user_profiles`: 1:1 synchronized table with `profiles` via `trg_sync_profiles_to_user_profiles` trigger + own-role `SELECT` policy on `user_roles`.
  - `role_permissions` + `public.has_permission(TEXT)`: Granular RBAC matrix seeded across all 7 roles (`super_admin`, `admin`, `supervisor`, `editor`, `teacher`, `student`, `guardian`).
  - `public.generate_student_code(p_year INT)`: Atomic sequence-backed permanent Student ID generator (`MRHS-YYYY-NNNN`) + `public.classes` / `public.sections` SQL compatibility views.
- **Phase 2 Student, Admission, Roll & Guardian Hardening (`012_phase2_student_admission_guardians.sql`)**:
  - `students`: Adds `'inactive'` status and `trg_guard_student_self_update` trigger + RLS policy permitting students to update ONLY permitted contact fields (`phone`, `present_address`, `permanent_address`, `blood_group`) while protecting `student_code`, `class`, `session`, `status`, and ownership.
  - `student_admissions` & `admission_applications` view: Adds `session_id`, `birth_certificate_url`, `extra_documents`, `applicant_user_id`, `student_id`; expands `status` CHECK to include `'payment_pending'` and `'enrolled'`; adds `idx_unique_active_admission_birth_reg` preventing duplicate non-rejected applications; expands `lookup_admission_status()` and adds applicant/guardian `SELECT` RLS.
  - `roll_settings` & `public.allocate_next_roll_number(...)`: Transaction-scoped advisory-lock (`pg_advisory_xact_lock`) allocator preventing concurrent roll collisions across `(session_id, class_id, section_id)` with configurable `starting_roll`.
  - `guardians` / `student_guardians` / `guardian_invitations`: Unique `(student_id, guardian_id)` link index, updated `can_access_student(UUID)` verifying both `student_guardians.guardian_user_id` and `guardians.user_id`, and Admin-managed `guardian_invitations`.
  - **Private Storage Bucket (`private-student-docs`)**: Private bucket (`public = false`) storing sensitive birth certificates and student documents, accessible exclusively via server-verified short-lived signed URLs (`/api/erp/documents/signed-url`).
- **Phase 3 Advanced Examination & Result Management (`013_phase3_exams_and_results.sql`)**:
  - `grading_scales` & `grade_rules` (synchronized with `grading_policies`): Configurable grading scales (`max_gpa`, `rounding_mode`: `half_up | floor | ceil | two_decimal`, `marks_rounding`, `optional_subject_rule`: `bise_bonus_above_2 | exclude_from_gpa | include_as_regular`, `optional_bonus_threshold`, `fail_on_any_compulsory`, `pass_requires_component_pass`, `tie_breaker_rule`) and percentage-band grade rules (`grade_letter`, `min_percentage`, `max_percentage`, `grade_point`, `is_passing`).
  - `exams` (extended): Supports 8 exam types (`class_test`, `monthly`, `mid_term`, `half_yearly`, `pre_test`, `test`, `final`, `annual`), section scope (`section_id`), `grading_scale_id`, `result_publication_date`, `scheduled_publish_at`, `marks_deadline`, `is_locked`, `reviewed_by/at`, `withdrawn_at/withdrawal_reason`, full status workflow (`draft → marks_entry → submitted_for_approval → reviewed → approved → published | withdrawn | archived`), and partial unique active index `idx_unique_active_exam`.
  - `exam_subjects` & `exam_assessment_components`: Subject-level full/pass marks, assigned subject teacher (`teacher_id`), `marks_status` (`pending | draft | submitted | locked | reopened | approved`), and per-subject assessment components (`written`, `theory`, `mcq`, `practical`, `assignment`, `viva`, `other`) with individual full/pass/weight settings.
  - `exam_marks` (extended) & `public.can_teacher_enter_marks(UUID, UUID)`: Adds `exam_subject_id`, `component_scores` JSONB, `attendance_status` (`present | absent | exempted | withheld`), `is_exempted`, `is_locked`, `is_draft`, `submitted_at`; enforces teacher assignment and lock guards directly in RLS (`INSERT`/`UPDATE`).
  - `exam_results_summary` (extended) + `public.results` view: Adds `section_id`, `optional_bonus_gpa`, `passed_subject_count`, `failed_subject_count`, `absent_subject_count`, `exempted_subject_count`, `correction_reason`, `corrected_by`, `corrected_at`, and expanded `approval_status` (`pending | submitted | reviewed | approved | published | withdrawn`).
  - `result_publications`: Scheduled/published/withdrawn result announcements per exam/session/class.
  - `result_audit_logs`: Append-only immutable audit trail (`prevent_result_audit_mutation()` trigger updated in `014_fix_result_audit_fk_cascade.sql` to permit internal PostgreSQL `ON DELETE SET NULL` FK cascades at `pg_trigger_depth() > 1` when referenced subjects/students/exams/users are deleted, while strictly blocking all direct `UPDATE` and `DELETE` mutations) tracking exam configuration changes, marks drafts/submissions, reopening, approval, publishing, withdrawal, and post-publish corrections with reasons and before/after snapshots.
  - `public.lookup_published_result(p_session_id, p_class_id, p_exam_id, p_identifier, p_date_of_birth)`: `SECURITY DEFINER` RPC for `/api/results/search` returning only approved & published marksheet JSON after DOB verification, strictly omitting all guardian/contact/document PII.
- **Unlisted Teacher Profile Verification & Approval Queue (`015_teacher_profile_submissions.sql`)**:
  - `faculty_update_config`: Restricted singleton configuration table storing `scrypt`-hashed Faculty Group PIN (`pin_hash`) with RLS enabled exclusively for `is_school_admin()` (zero anonymous read access).
  - `teacher_profile_submissions`: Stores teacher-submitted profile verification proposals (`submitted_*` columns, `teacher_note`, `previous_snapshot` JSONB, `status` in `pending | approved | rejected`, `reviewed_by`, `reviewed_at`, `admin_note`). Protected by `is_school_admin()` RLS so unauthenticated visitors can neither browse submissions nor bypass admin approval to mutate `public.teachers`.
- **Admission MFS Payment Configuration & Verification (`016_admission_mfs_payments.sql`)**:
  - `school_settings` (extended): Adds `admission_fee_enabled`, `admission_fee_amount`, `bkash_number`, `bkash_account_type`, `nagad_number`, `nagad_account_type`, and `payment_instructions_bn`.
  - `student_admissions` (extended): Adds `payment_sender_number`, partial unique index `idx_unique_admission_mfs_trx_id` blocking reuse of active `transaction_id` values across non-rejected `pending`/`paid` applications, `trg_guard_public_admission_insert` BEFORE INSERT trigger preventing anonymous clients from forging `paid`/`approved`/`enrolled`, and refreshed `lookup_admission_status(TEXT, TEXT)` RPC returning payment metadata (`payment_method`, `transaction_id`, `payment_sender_number`, `paid_at`).
- **Shifts, Gender Sections, Exam Fee Frequency & Upay/Rocket Wallets (`017_shifts_upay_rocket_and_fee_updates.sql`)**:
  - `class_sections` (extended): Adds `shift` (`morning | day | combined`, default `'day'`) and `gender_group` (`boys | girls | combined`, default `'combined'`), and replaces `unique_class_section` with `(class_id, shift, gender_group, name_en, stream)` so Morning Boys/Girls and Day Boys/Girls sections coexist cleanly per class.
  - `fee_structures` (extended): Expands `fee_structures_frequency_check` to allow `'per_exam'` alongside `'monthly'`, `'quarterly'`, `'annual'`, `'one_time'`.
  - `school_settings`, `admission_payments`, `payment_transactions`, and `guard_public_admission_insert()`: Adds `upay_number`, `upay_account_type`, `rocket_number`, `rocket_account_type` on `school_settings`, and extends gateway CHECK constraints + trigger allowlists to support `'upay'` and `'rocket'` alongside `'bkash'` and `'nagad'`.
- **Pre-Launch RLS & Storage Hardening (`018_security_hardening_rls.sql`)**:
  - Drops any surviving legacy `"Applicants can lookup admission application by application_no"` policy, enforces strict field length/format `WITH CHECK` policies on `student_admissions` and `contact_messages` inserts, restricts `storage.objects` `documents` `student-docs/%` reads to `public.is_school_teacher()`, and restricts bucket `allowed_mime_types` to safe non-SVG formats.
- **Compatibility View Invoker Hardening (`019_security_invoker_views.sql`)**:
  - Sets `security_invoker = true` on `public.classes`, `public.sections`, `public.admission_applications`, and `public.results` so PostgreSQL enforces querying users' RLS policies instead of view creator permissions, and revokes anonymous `SELECT` on `public.admission_applications` and `public.results`.
- **Pentest Remediation & Distributed Rate Limiting (`020_pentest_remediation.sql`)**:
  - Restricts `anon` privileges on `public.teachers` to non-PII public columns only (`mobile_number`, `phone`, `email`, `user_id` revoked from `anon`), tightens `school_settings` and RLS policies, and creates `public.api_rate_limits` plus atomic `public.consume_rate_limit(p_bucket, p_limit, p_window_seconds)` RPC (`SECURITY DEFINER`, revoked from `anon`/`authenticated`) for Vercel-safe per-IP rate limiting.
- **Public Teachers Directory Read Compatibility (`021_fix_public_teachers_read.sql`)**:
  - Ensures `anon` holds explicit column-level `SELECT` on safe public `public.teachers` directory columns, maintains active/published row visibility policy without exposing personal phone/email/user identifiers, and triggers `NOTIFY pgrst, 'reload schema'`.
- **In-App Alerts, SMS-Ready Queue & Teacher-to-Guardian Notes (`022_alerts_sms_queue_and_notes.sql`)**:
  - `sms_alert_queue`: Stores queued outbound SMS alerts across 5 events (`absence`, `result_published`, `fee_due`, `homework`, `notice`, `guardian_note`), with phone normalization, status (`queued`, `sent`, `failed`, `cancelled`), gateway response metadata, admin-only full management via `is_school_admin()`, teacher insert capability, and `REVOKE ALL FROM anon`.
  - `guardian_teacher_notes`: Stores categorized Bangla teacher feedback notes (`academic`, `attendance`, `behavior`, `appreciation`, `reminder`) scoped to `student_id`, guarded by `is_school_teacher()` for authoring and `can_access_student(student_id)` for guardian/student read access, with `REVOKE ALL FROM anon` and `NOTIFY pgrst, 'reload schema'`.
- **Direct MFS SMS Auto-Verification (`023_direct_mfs_sms_verify.sql`)**:
  - `incoming_mfs_sms`: Stores parsed incoming bKash, Nagad, Upay, and Rocket credit SMS records (`provider`, `sms_sender`, `trx_id`, `amount`, `sender_phone`, `match_status` in `unmatched | matched_admission | matched_invoice | duplicate | ignored`, `matched_entity_type`, `matched_entity_id`, `matched_at`). Enforces unique `(provider, upper(trx_id))` replay prevention, strict `is_school_admin()` RLS (`REVOKE ALL FROM anon`), and `NOTIFY pgrst, 'reload schema'`.
- **BanglaQR Payment Option (`024_banglaqr_payment_option.sql`)**:
  - `school_settings` (extended): Adds `banglaqr_enabled`, `banglaqr_merchant_name`, `banglaqr_bank_name`, `banglaqr_payload` (EMVCo merchant QR string), and `banglaqr_image_url` (optional HTTPS static QR fallback).
  - `payment_transactions` & `admission_payments` (extended): Expands `gateway` CHECK constraints to allow `'banglaqr'`, with `NOTIFY pgrst, 'reload schema'`.
- **Type Definitions**: Synchronized across `/src/types/database.ts` and `/src/types/erp.ts`.
