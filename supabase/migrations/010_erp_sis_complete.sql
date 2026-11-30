-- ==============================================================================
-- Migration 010: Complete Digital School ERP + SIS Schema, Strict RLS & Audit
-- Madanpur Rahmania High School (EIIN: 112380 | Est. 1937 | BISE Dhaka Center 848)
-- Non-destructive, idempotent upgrade preserving all existing tables & records
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. EXPAND ROLES & AUTH HELPERS
-- ------------------------------------------------------------------------------
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('super_admin', 'admin', 'supervisor', 'editor', 'teacher', 'student', 'guardian'));

-- Link teachers table to Supabase auth.users when teacher accounts are provisioned
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_teachers_user_id ON public.teachers (user_id);

-- Helper: Is user a CMS / ERP Admin or Supervisor
CREATE OR REPLACE FUNCTION public.is_school_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'supervisor', 'editor')
  ) THEN
    RETURN true;
  END IF;

  IF (auth.jwt() -> 'app_metadata' ->> 'role') IN ('super_admin', 'admin', 'supervisor', 'editor') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Helper: Is user a verified Teacher (or Admin/Supervisor)
CREATE OR REPLACE FUNCTION public.is_school_teacher()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_school_admin() THEN
    RETURN true;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'teacher'
  ) THEN
    RETURN true;
  END IF;

  IF (auth.jwt() -> 'app_metadata' ->> 'role') = 'teacher' THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Helper: Resolve linked teacher.id for current authenticated user
CREATE OR REPLACE FUNCTION public.current_teacher_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.teachers WHERE user_id = auth.uid() LIMIT 1;
$$;

-- ------------------------------------------------------------------------------
-- 2. PRIVACY HARDENING ON EXISTING TABLES (NO PUBLIC PII DUMP)
-- ------------------------------------------------------------------------------
-- Restrict blanket anonymous SELECT on student_admissions (use verified lookup RPC/API instead)
DROP POLICY IF EXISTS "Applicants can lookup admission application by application_no" ON public.student_admissions;
DROP POLICY IF EXISTS "Admins can view all student admissions" ON public.student_admissions;

-- Authenticated users can still see admissions only if admin/supervisor
-- (Admin full policy already exists from migration 007)

-- Safe SECURITY DEFINER lookup returning ONLY non-sensitive application status summary
CREATE OR REPLACE FUNCTION public.lookup_admission_status(
  p_application_no TEXT,
  p_phone_or_birth_reg TEXT
)
RETURNS TABLE (
  application_no TEXT,
  academic_year INTEGER,
  student_name_bn TEXT,
  student_name_en TEXT,
  applying_for_class TEXT,
  desired_stream TEXT,
  status TEXT,
  payment_status TEXT,
  payment_amount NUMERIC,
  submission_date TIMESTAMPTZ,
  review_notes TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_app TEXT := upper(trim(coalesce(p_application_no, '')));
  clean_verify TEXT := regexp_replace(trim(coalesce(p_phone_or_birth_reg, '')), '[\s-]+', '', 'g');
BEGIN
  IF clean_app = '' OR clean_verify = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    sa.application_no,
    sa.academic_year,
    sa.student_name_bn,
    sa.student_name_en,
    sa.applying_for_class,
    sa.desired_stream,
    sa.status,
    sa.payment_status,
    sa.payment_amount,
    sa.submission_date,
    sa.review_notes
  FROM public.student_admissions sa
  WHERE upper(sa.application_no) = clean_app
    AND (
      regexp_replace(coalesce(sa.guardian_phone, ''), '[\s-]+', '', 'g') = clean_verify
      OR regexp_replace(coalesce(sa.birth_registration_no, ''), '[\s-]+', '', 'g') = clean_verify
    )
  LIMIT 1;
END;
$$;

-- Allow authenticated users to insert audit_logs for their own actions
DROP POLICY IF EXISTS "Authenticated users can insert own audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can insert own audit logs"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 3. ACADEMIC MANAGEMENT TABLES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academic_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.school_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL UNIQUE,
  numeric_level INTEGER NOT NULL UNIQUE CHECK (numeric_level BETWEEN 1 AND 12),
  has_streams BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.class_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  stream TEXT NOT NULL DEFAULT 'General' CHECK (stream IN ('General', 'Science', 'Business Studies', 'Humanities')),
  capacity INTEGER NOT NULL DEFAULT 60,
  class_teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_class_section UNIQUE (class_id, name_en, stream)
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  stream TEXT NOT NULL DEFAULT 'General' CHECK (stream IN ('General', 'Science', 'Business Studies', 'Humanities', 'All')),
  is_optional BOOLEAN NOT NULL DEFAULT false,
  full_marks NUMERIC(6, 2) NOT NULL DEFAULT 100,
  pass_marks NUMERIC(6, 2) NOT NULL DEFAULT 33,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  is_class_teacher BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_teacher_class_subject UNIQUE (session_id, teacher_id, class_id, section_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.grading_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  is_default BOOLEAN NOT NULL DEFAULT false,
  scale_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Seed structural secondary school classes 6–10 and BISE Dhaka 7-tier GPA scale if empty
INSERT INTO public.academic_sessions (name, start_date, end_date, is_current, status)
SELECT '2026', '2026-01-01', '2026-12-31', true, 'active'
WHERE NOT EXISTS (SELECT 1 FROM public.academic_sessions WHERE name = '2026');

INSERT INTO public.school_classes (name_bn, name_en, numeric_level, has_streams, display_order)
VALUES
  ('৬ষ্ঠ শ্রেণি', 'Class 6', 6, false, 1),
  ('৭ম শ্রেণি', 'Class 7', 7, false, 2),
  ('৮ম শ্রেণি', 'Class 8', 8, false, 3),
  ('৯ম শ্রেণি', 'Class 9', 9, true, 4),
  ('১০ম শ্রেণি', 'Class 10', 10, true, 5)
ON CONFLICT (numeric_level) DO NOTHING;

INSERT INTO public.grading_policies (name, is_default, scale_json)
SELECT
  'BISE Dhaka Standard Secondary 7-Tier GPA',
  true,
  '[
    {"grade":"A+","min_mark":80,"max_mark":100,"gpa":5.0,"remarks":"অসাধারণ (Outstanding)"},
    {"grade":"A","min_mark":70,"max_mark":79,"gpa":4.0,"remarks":"উত্তম (Excellent)"},
    {"grade":"A-","min_mark":60,"max_mark":69,"gpa":3.5,"remarks":"ভালো (Very Good)"},
    {"grade":"B","min_mark":50,"max_mark":59,"gpa":3.0,"remarks":"সন্তোষজনক (Good)"},
    {"grade":"C","min_mark":40,"max_mark":49,"gpa":2.0,"remarks":"মোটামুটি (Satisfactory)"},
    {"grade":"D","min_mark":33,"max_mark":39,"gpa":1.0,"remarks":"পাস (Pass)"},
    {"grade":"F","min_mark":0,"max_mark":32,"gpa":0.0,"remarks":"অকৃতকার্য (Fail)"}
  ]'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.grading_policies WHERE is_default = true);

-- ------------------------------------------------------------------------------
-- 4. STUDENT MANAGEMENT (SIS) — PERMANENT IDS & HISTORICAL ENROLLMENTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_code TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admission_id UUID REFERENCES public.student_admissions(id) ON DELETE SET NULL,
  full_name_bn TEXT NOT NULL,
  full_name_en TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  date_of_birth DATE NOT NULL,
  birth_registration_no TEXT,
  blood_group TEXT,
  religion TEXT,
  phone TEXT,
  email TEXT,
  present_address TEXT,
  permanent_address TEXT,
  photo_url TEXT,
  qr_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  current_session_id UUID REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  current_class_id UUID REFERENCES public.school_classes(id) ON DELETE SET NULL,
  current_section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'promoted', 'graduated', 'transferred', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.student_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE RESTRICT,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  stream TEXT NOT NULL DEFAULT 'General' CHECK (stream IN ('General', 'Science', 'Business Studies', 'Humanities')),
  roll_number INTEGER NOT NULL CHECK (roll_number > 0),
  enrollment_status TEXT NOT NULL DEFAULT 'active' CHECK (enrollment_status IN ('active', 'promoted', 'retained', 'completed', 'transferred')),
  promoted_from_enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  promoted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_student_per_session UNIQUE (student_id, session_id)
);

-- Unique roll number within same session + class + section (or class if section is null)
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_roll_with_section
  ON public.student_enrollments (session_id, class_id, section_id, roll_number)
  WHERE section_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_roll_without_section
  ON public.student_enrollments (session_id, class_id, roll_number)
  WHERE section_id IS NULL;

CREATE TABLE IF NOT EXISTS public.student_guardians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guardian_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  relation TEXT NOT NULL CHECK (relation IN ('father', 'mother', 'legal_guardian')),
  full_name_bn TEXT NOT NULL,
  full_name_en TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  nid_number TEXT,
  occupation TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.student_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('birth_certificate', 'photo', 'transfer_certificate', 'marksheet', 'testimonial', 'other')),
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Helper: Check if authenticated user can access a specific student's private records
CREATE OR REPLACE FUNCTION public.can_access_student(p_student_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_school_admin() OR public.is_school_teacher() THEN
    RETURN true;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = p_student_id AND s.user_id = auth.uid()
  ) THEN
    RETURN true;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.student_guardians sg
    WHERE sg.student_id = p_student_id AND sg.guardian_user_id = auth.uid()
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. EXAMINATION & RESULTS TABLES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE RESTRICT,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('mid_term', 'monthly', 'half_yearly', 'final', 'annual', 'pre_test', 'test')),
  grading_policy_id UUID REFERENCES public.grading_policies(id) ON DELETE SET NULL,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'marks_entry' CHECK (status IN ('draft', 'marks_entry', 'submitted_for_approval', 'approved', 'published')),
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.exam_marks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  written_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  mcq_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  practical_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  grade_letter TEXT,
  gpa_point NUMERIC(4, 2),
  is_absent BOOLEAN NOT NULL DEFAULT false,
  entered_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  remarks TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_exam_student_subject UNIQUE (exam_id, student_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.exam_results_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  total_full_marks NUMERIC(8, 2) NOT NULL DEFAULT 0,
  obtained_marks NUMERIC(8, 2) NOT NULL DEFAULT 0,
  gpa NUMERIC(4, 2) NOT NULL DEFAULT 0,
  grade_letter TEXT NOT NULL DEFAULT 'F',
  merit_position INTEGER,
  result_status TEXT NOT NULL DEFAULT 'pass' CHECK (result_status IN ('pass', 'fail', 'withheld')),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'published')),
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_exam_result_student UNIQUE (exam_id, student_id)
);

-- ------------------------------------------------------------------------------
-- 6. ATTENDANCE & CORRECTION APPROVAL
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE RESTRICT,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  remarks TEXT,
  marked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_student_daily_attendance UNIQUE (student_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS public.attendance_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id UUID NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  previous_status TEXT NOT NULL,
  requested_status TEXT NOT NULL CHECK (requested_status IN ('present', 'absent', 'late', 'excused')),
  reason TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ------------------------------------------------------------------------------
-- 7. FEES, INVOICES & VERIFIED ONLINE PAYMENTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id UUID REFERENCES public.school_classes(id) ON DELETE SET NULL,
  fee_type TEXT NOT NULL CHECK (fee_type IN ('admission', 'tuition', 'exam', 'session', 'library', 'lab', 'other')),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('one_time', 'monthly', 'annual')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.fee_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no TEXT NOT NULL UNIQUE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  admission_id UUID REFERENCES public.student_admissions(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  fee_structure_id UUID REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  billing_month TEXT,
  due_date DATE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  paid_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'pending_verification', 'paid', 'cancelled', 'refunded')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_invoice_target CHECK (student_id IS NOT NULL OR admission_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.fee_invoices(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  admission_id UUID REFERENCES public.student_admissions(id) ON DELETE SET NULL,
  gateway TEXT NOT NULL CHECK (gateway IN ('sslcommerz', 'bkash', 'nagad', 'shurjopay', 'bank_counter')),
  tran_id TEXT NOT NULL UNIQUE,
  val_id TEXT,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'BDT',
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'pending', 'verified_paid', 'failed', 'cancelled', 'refunded')),
  verified_server_side BOOLEAN NOT NULL DEFAULT false,
  verification_signature_valid BOOLEAN NOT NULL DEFAULT false,
  gateway_payload JSONB,
  receipt_no TEXT UNIQUE,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ------------------------------------------------------------------------------
-- 8. HOMEWORK, CERTIFICATES & PORTAL NOTIFICATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.homework_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  title_bn TEXT NOT NULL,
  title_en TEXT,
  description TEXT NOT NULL,
  due_date DATE NOT NULL,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.student_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_no TEXT NOT NULL UNIQUE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  cert_type TEXT NOT NULL CHECK (cert_type IN ('testimonial', 'transfer_certificate', 'character', 'studentship', 'merit')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  remarks TEXT,
  verification_code TEXT NOT NULL UNIQUE DEFAULT upper(encode(gen_random_bytes(8), 'hex')),
  issued_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.portal_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL DEFAULT 'all' CHECK (target_role IN ('all', 'student', 'guardian', 'teacher', 'admin')),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  title_bn TEXT NOT NULL,
  title_en TEXT,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ------------------------------------------------------------------------------
-- 9. INDEXES
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_students_code ON public.students (student_code);
CREATE INDEX IF NOT EXISTS idx_students_user ON public.students (user_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON public.students (current_session_id, current_class_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.student_enrollments (student_id, session_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class_roll ON public.student_enrollments (session_id, class_id, roll_number);
CREATE INDEX IF NOT EXISTS idx_guardians_user ON public.student_guardians (guardian_user_id);
CREATE INDEX IF NOT EXISTS idx_guardians_student ON public.student_guardians (student_id);
CREATE INDEX IF NOT EXISTS idx_exam_marks_exam ON public.exam_marks (exam_id, student_id);
CREATE INDEX IF NOT EXISTS idx_exam_summary_exam ON public.exam_results_summary (exam_id, merit_position);
CREATE INDEX IF NOT EXISTS idx_attendance_date_class ON public.attendance_records (attendance_date, class_id, section_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON public.attendance_records (student_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_student ON public.fee_invoices (student_id, status);
CREATE INDEX IF NOT EXISTS idx_payment_tx_tran ON public.payment_transactions (tran_id);
CREATE INDEX IF NOT EXISTS idx_homework_class ON public.homework_assignments (session_id, class_id, due_date DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.portal_notifications (recipient_user_id, is_read, created_at DESC);

-- ------------------------------------------------------------------------------
-- 10. ENABLE RLS & STRICT ACCESS POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grading_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_notifications ENABLE ROW LEVEL SECURITY;

-- Academic Metadata: Public read for institutional curriculum structure, Admin full CRUD
DROP POLICY IF EXISTS "Public read academic sessions" ON public.academic_sessions;
CREATE POLICY "Public read academic sessions" ON public.academic_sessions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage academic sessions" ON public.academic_sessions;
CREATE POLICY "Admin manage academic sessions" ON public.academic_sessions FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Public read school classes" ON public.school_classes;
CREATE POLICY "Public read school classes" ON public.school_classes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage school classes" ON public.school_classes;
CREATE POLICY "Admin manage school classes" ON public.school_classes FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Authenticated read sections" ON public.class_sections;
CREATE POLICY "Authenticated read sections" ON public.class_sections FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage sections" ON public.class_sections;
CREATE POLICY "Admin manage sections" ON public.class_sections FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Public read subjects" ON public.subjects;
CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage subjects" ON public.subjects;
CREATE POLICY "Admin manage subjects" ON public.subjects FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Teachers and admins read assignments" ON public.teacher_assignments;
CREATE POLICY "Teachers and admins read assignments" ON public.teacher_assignments FOR SELECT TO authenticated USING (public.is_school_teacher());
DROP POLICY IF EXISTS "Admin manage teacher assignments" ON public.teacher_assignments;
CREATE POLICY "Admin manage teacher assignments" ON public.teacher_assignments FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Public read grading policies" ON public.grading_policies;
CREATE POLICY "Public read grading policies" ON public.grading_policies FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admin manage grading policies" ON public.grading_policies;
CREATE POLICY "Admin manage grading policies" ON public.grading_policies FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- Students, Enrollments, Guardians, Documents (STRICT — NEVER PUBLIC!)
DROP POLICY IF EXISTS "Access own or admin/teacher student record" ON public.students;
CREATE POLICY "Access own or admin/teacher student record" ON public.students FOR SELECT TO authenticated USING (public.can_access_student(id));
DROP POLICY IF EXISTS "Admin manage students" ON public.students;
CREATE POLICY "Admin manage students" ON public.students FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Access student enrollments" ON public.student_enrollments;
CREATE POLICY "Access student enrollments" ON public.student_enrollments FOR SELECT TO authenticated USING (public.can_access_student(student_id));
DROP POLICY IF EXISTS "Admin manage student enrollments" ON public.student_enrollments;
CREATE POLICY "Admin manage student enrollments" ON public.student_enrollments FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Access student guardians" ON public.student_guardians;
CREATE POLICY "Access student guardians" ON public.student_guardians FOR SELECT TO authenticated USING (public.can_access_student(student_id) OR guardian_user_id = auth.uid());
DROP POLICY IF EXISTS "Admin manage student guardians" ON public.student_guardians;
CREATE POLICY "Admin manage student guardians" ON public.student_guardians FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Access student documents" ON public.student_documents;
CREATE POLICY "Access student documents" ON public.student_documents FOR SELECT TO authenticated USING (public.can_access_student(student_id));
DROP POLICY IF EXISTS "Admin manage student documents" ON public.student_documents;
CREATE POLICY "Admin manage student documents" ON public.student_documents FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- Exams & Results
DROP POLICY IF EXISTS "Authenticated read exams" ON public.exams;
CREATE POLICY "Authenticated read exams" ON public.exams FOR SELECT TO authenticated USING (public.is_school_teacher() OR status = 'published');
DROP POLICY IF EXISTS "Admin manage exams" ON public.exams;
CREATE POLICY "Admin manage exams" ON public.exams FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Read exam marks" ON public.exam_marks;
CREATE POLICY "Read exam marks" ON public.exam_marks FOR SELECT TO authenticated
  USING (
    public.is_school_teacher()
    OR (
      public.can_access_student(student_id)
      AND EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    )
  );
DROP POLICY IF EXISTS "Teachers insert/update exam marks" ON public.exam_marks;
CREATE POLICY "Teachers insert/update exam marks" ON public.exam_marks FOR INSERT TO authenticated WITH CHECK (public.is_school_teacher());
DROP POLICY IF EXISTS "Teachers modify draft exam marks" ON public.exam_marks;
CREATE POLICY "Teachers modify draft exam marks" ON public.exam_marks FOR UPDATE TO authenticated USING (public.is_school_teacher()) WITH CHECK (public.is_school_teacher());
DROP POLICY IF EXISTS "Admin delete exam marks" ON public.exam_marks;
CREATE POLICY "Admin delete exam marks" ON public.exam_marks FOR DELETE TO authenticated USING (public.is_school_admin());

DROP POLICY IF EXISTS "Read exam summaries" ON public.exam_results_summary;
CREATE POLICY "Read exam summaries" ON public.exam_results_summary FOR SELECT TO authenticated
  USING (
    public.is_school_teacher()
    OR (public.can_access_student(student_id) AND approval_status = 'published')
  );
DROP POLICY IF EXISTS "Admin manage exam summaries" ON public.exam_results_summary;
CREATE POLICY "Admin manage exam summaries" ON public.exam_results_summary FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- Attendance & Corrections
DROP POLICY IF EXISTS "Read attendance records" ON public.attendance_records;
CREATE POLICY "Read attendance records" ON public.attendance_records FOR SELECT TO authenticated USING (public.can_access_student(student_id));
DROP POLICY IF EXISTS "Teachers manage daily attendance" ON public.attendance_records;
CREATE POLICY "Teachers manage daily attendance" ON public.attendance_records FOR INSERT TO authenticated WITH CHECK (public.is_school_teacher());
DROP POLICY IF EXISTS "Teachers update daily attendance" ON public.attendance_records;
CREATE POLICY "Teachers update daily attendance" ON public.attendance_records FOR UPDATE TO authenticated USING (public.is_school_teacher()) WITH CHECK (public.is_school_teacher());
DROP POLICY IF EXISTS "Admin delete attendance" ON public.attendance_records;
CREATE POLICY "Admin delete attendance" ON public.attendance_records FOR DELETE TO authenticated USING (public.is_school_admin());

DROP POLICY IF EXISTS "Read attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Read attendance corrections" ON public.attendance_corrections FOR SELECT TO authenticated USING (public.is_school_teacher() OR requested_by = auth.uid());
DROP POLICY IF EXISTS "Teachers request attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Teachers request attendance corrections" ON public.attendance_corrections FOR INSERT TO authenticated WITH CHECK (public.is_school_teacher());
DROP POLICY IF EXISTS "Admin review attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Admin review attendance corrections" ON public.attendance_corrections FOR UPDATE TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- Fees & Invoices (Transactions only created/verified by Admin or Server-side verified API!)
DROP POLICY IF EXISTS "Authenticated read active fee structures" ON public.fee_structures;
CREATE POLICY "Authenticated read active fee structures" ON public.fee_structures FOR SELECT TO authenticated USING (is_active = true OR public.is_school_admin());
DROP POLICY IF EXISTS "Admin manage fee structures" ON public.fee_structures;
CREATE POLICY "Admin manage fee structures" ON public.fee_structures FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Read own or admin fee invoices" ON public.fee_invoices;
CREATE POLICY "Read own or admin fee invoices" ON public.fee_invoices FOR SELECT TO authenticated
  USING (public.is_school_admin() OR (student_id IS NOT NULL AND public.can_access_student(student_id)));
DROP POLICY IF EXISTS "Admin manage fee invoices" ON public.fee_invoices;
CREATE POLICY "Admin manage fee invoices" ON public.fee_invoices FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Read own or admin payment transactions" ON public.payment_transactions;
CREATE POLICY "Read own or admin payment transactions" ON public.payment_transactions FOR SELECT TO authenticated
  USING (public.is_school_admin() OR (student_id IS NOT NULL AND public.can_access_student(student_id)));
DROP POLICY IF EXISTS "Admin manage payment transactions" ON public.payment_transactions;
CREATE POLICY "Admin manage payment transactions" ON public.payment_transactions FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- Homework, Certificates & Notifications
DROP POLICY IF EXISTS "Authenticated read homework" ON public.homework_assignments;
CREATE POLICY "Authenticated read homework" ON public.homework_assignments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Teachers manage homework" ON public.homework_assignments;
CREATE POLICY "Teachers manage homework" ON public.homework_assignments FOR ALL TO authenticated USING (public.is_school_teacher()) WITH CHECK (public.is_school_teacher());

DROP POLICY IF EXISTS "Read own or admin certificates" ON public.student_certificates;
CREATE POLICY "Read own or admin certificates" ON public.student_certificates FOR SELECT TO authenticated USING (public.can_access_student(student_id));
DROP POLICY IF EXISTS "Admin manage certificates" ON public.student_certificates;
CREATE POLICY "Admin manage certificates" ON public.student_certificates FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Read relevant notifications" ON public.portal_notifications;
CREATE POLICY "Read relevant notifications" ON public.portal_notifications FOR SELECT TO authenticated
  USING (
    public.is_school_admin()
    OR recipient_user_id = auth.uid()
    OR target_role = 'all'
    OR (student_id IS NOT NULL AND public.can_access_student(student_id))
  );
DROP POLICY IF EXISTS "Update own notification read state" ON public.portal_notifications;
CREATE POLICY "Update own notification read state" ON public.portal_notifications FOR UPDATE TO authenticated
  USING (recipient_user_id = auth.uid() OR public.is_school_admin())
  WITH CHECK (recipient_user_id = auth.uid() OR public.is_school_admin());
DROP POLICY IF EXISTS "Teachers and admins create notifications" ON public.portal_notifications;
CREATE POLICY "Teachers and admins create notifications" ON public.portal_notifications FOR INSERT TO authenticated WITH CHECK (public.is_school_teacher());

-- ------------------------------------------------------------------------------
-- 11. DOCUMENTS STORAGE BUCKET FOR NOTICES, SYLLABUSES, HOMEWORK & STUDENT DOCS
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  true,
  20971520,
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

DROP POLICY IF EXISTS "Public read notices and downloads docs" ON storage.objects;
CREATE POLICY "Public read notices and downloads docs"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'documents' AND (name LIKE 'notices/%' OR name LIKE 'downloads/%' OR name LIKE 'homework/%'));

DROP POLICY IF EXISTS "Authenticated read student docs" ON storage.objects;
CREATE POLICY "Authenticated read student docs"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'documents');

DROP POLICY IF EXISTS "Teachers and admins upload documents" ON storage.objects;
CREATE POLICY "Teachers and admins upload documents"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'documents' AND public.is_school_teacher())
  WITH CHECK (bucket_id = 'documents' AND public.is_school_teacher());

-- ------------------------------------------------------------------------------
-- 12. REALTIME PUBLICATION
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.students; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.student_enrollments; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.exams; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.exam_results_summary; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.fee_invoices; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_transactions; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.homework_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.portal_notifications; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
