-- ==============================================================================
-- Migration 012: Phase 2 Student, Admission, Roll & Guardian Management
-- Safe, incremental & idempotent; preserves all existing records and tables.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. STUDENT STATUS EXPANSION & SELF-UPDATE COLUMN GUARD
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_constraint RECORD;
BEGIN
  FOR v_constraint IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.students'::regclass
      AND contype = 'c'
  LOOP
    IF v_constraint.conname = 'students_status_check'
       OR v_constraint.def ~* '\mstatus\M'
    THEN
      EXECUTE format('ALTER TABLE public.students DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.students
  DROP CONSTRAINT IF EXISTS students_status_check;

ALTER TABLE public.students
  ADD CONSTRAINT students_status_check
  CHECK (status IN ('active', 'inactive', 'promoted', 'graduated', 'transferred', 'suspended'));

-- Allow students to update ONLY their permitted contact fields via RLS + trigger guard
DROP POLICY IF EXISTS "Students update own permitted contact info" ON public.students;
CREATE POLICY "Students update own permitted contact info"
  ON public.students
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.guard_student_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- School admins/supervisors/editors have full update authority
  IF public.is_school_admin() OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Non-admins (students) cannot change identity, academic pointers, status, or ownership
  IF NEW.student_code IS DISTINCT FROM OLD.student_code
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.admission_id IS DISTINCT FROM OLD.admission_id
     OR NEW.qr_token IS DISTINCT FROM OLD.qr_token
     OR NEW.full_name_bn IS DISTINCT FROM OLD.full_name_bn
     OR NEW.full_name_en IS DISTINCT FROM OLD.full_name_en
     OR NEW.gender IS DISTINCT FROM OLD.gender
     OR NEW.date_of_birth IS DISTINCT FROM OLD.date_of_birth
     OR NEW.birth_registration_no IS DISTINCT FROM OLD.birth_registration_no
     OR NEW.current_session_id IS DISTINCT FROM OLD.current_session_id
     OR NEW.current_class_id IS DISTINCT FROM OLD.current_class_id
     OR NEW.current_section_id IS DISTINCT FROM OLD.current_section_id
     OR NEW.status IS DISTINCT FROM OLD.status
  THEN
    RAISE EXCEPTION 'Only school administrators may modify student identity, class, session, or status fields.';
  END IF;

  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_student_self_update ON public.students;
CREATE TRIGGER trg_guard_student_self_update
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_student_self_update();

-- ------------------------------------------------------------------------------
-- 2. ADMISSIONS WORKFLOW ENHANCEMENTS & DUPLICATE GUARD
-- ------------------------------------------------------------------------------
ALTER TABLE public.student_admissions
  ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS birth_certificate_url TEXT,
  ADD COLUMN IF NOT EXISTS extra_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS applicant_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES public.students(id) ON DELETE SET NULL;

DO $$
DECLARE
  v_constraint RECORD;
BEGIN
  FOR v_constraint IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.student_admissions'::regclass
      AND contype = 'c'
  LOOP
    IF v_constraint.conname = 'student_admissions_status_check'
       OR (v_constraint.def ~* '\mstatus\M' AND v_constraint.def !~* 'payment_status')
    THEN
      EXECUTE format('ALTER TABLE public.student_admissions DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.student_admissions
  DROP CONSTRAINT IF EXISTS student_admissions_status_check;

ALTER TABLE public.student_admissions
  ADD CONSTRAINT student_admissions_status_check
  CHECK (status IN ('submitted', 'under_review', 'verified', 'payment_pending', 'approved', 'rejected', 'enrolled'));

-- Ensure payment_status check constraint remains cleanly defined
ALTER TABLE public.student_admissions
  DROP CONSTRAINT IF EXISTS student_admissions_payment_status_check;

ALTER TABLE public.student_admissions
  ADD CONSTRAINT student_admissions_payment_status_check
  CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded'));

-- Prevent duplicate active applications for the same birth registration number & academic year
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_admission_birth_reg
  ON public.student_admissions (birth_registration_no, academic_year)
  WHERE birth_registration_no IS NOT NULL
    AND length(trim(birth_registration_no)) >= 10
    AND status <> 'rejected';

-- Compatibility view matching standard naming `admission_applications`
CREATE OR REPLACE VIEW public.admission_applications AS
  SELECT
    id,
    application_no,
    academic_year,
    session_id,
    student_name_bn,
    student_name_en,
    gender,
    date_of_birth,
    birth_registration_no,
    applying_for_class,
    desired_stream,
    guardian_name,
    father_name,
    mother_name,
    guardian_phone,
    guardian_email,
    present_address,
    previous_school_name,
    previous_exam_gpa,
    student_photo_url,
    birth_certificate_url,
    extra_documents,
    status,
    payment_status,
    payment_amount,
    review_notes,
    reviewed_by,
    applicant_user_id,
    student_id,
    submission_date
  FROM public.student_admissions;

-- Refresh safe public status lookup RPC (excludes sensitive private document URLs)
DROP FUNCTION IF EXISTS public.lookup_admission_status(TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.lookup_admission_status(
  p_application_no TEXT,
  p_phone_or_birth_reg TEXT
)
RETURNS TABLE (
  application_no TEXT,
  academic_year INT,
  student_name_bn TEXT,
  student_name_en TEXT,
  applying_for_class TEXT,
  desired_stream TEXT,
  gender TEXT,
  date_of_birth DATE,
  father_name TEXT,
  mother_name TEXT,
  guardian_name TEXT,
  guardian_phone TEXT,
  student_photo_url TEXT,
  status TEXT,
  payment_status TEXT,
  payment_amount NUMERIC,
  review_notes TEXT,
  submission_date TIMESTAMPTZ,
  enrolled_student_code TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_app TEXT := upper(trim(coalesce(p_application_no, '')));
  v_clean_verify TEXT := regexp_replace(trim(coalesce(p_phone_or_birth_reg, '')), '[\s-]+', '', 'g');
BEGIN
  IF length(v_clean_app) < 4 OR length(v_clean_verify) < 6 THEN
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
    sa.gender,
    sa.date_of_birth,
    sa.father_name,
    sa.mother_name,
    sa.guardian_name,
    sa.guardian_phone,
    sa.student_photo_url,
    sa.status,
    sa.payment_status,
    sa.payment_amount,
    sa.review_notes,
    sa.submission_date,
    st.student_code AS enrolled_student_code
  FROM public.student_admissions sa
  LEFT JOIN public.students st ON st.id = sa.student_id OR st.admission_id = sa.id
  WHERE upper(sa.application_no) = v_clean_app
    AND (
      regexp_replace(coalesce(sa.guardian_phone, ''), '[\s-]+', '', 'g') = v_clean_verify
      OR regexp_replace(coalesce(sa.birth_registration_no, ''), '[\s-]+', '', 'g') = v_clean_verify
    )
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_admission_status(TEXT, TEXT) TO anon, authenticated;

-- Allow authenticated applicants & guardians to view their own submitted applications
DROP POLICY IF EXISTS "Applicants and guardians view own admissions" ON public.student_admissions;
CREATE POLICY "Applicants and guardians view own admissions"
  ON public.student_admissions
  FOR SELECT
  TO authenticated
  USING (
    public.is_school_admin()
    OR applicant_user_id = auth.uid()
    OR (student_id IS NOT NULL AND public.can_access_student(student_id))
  );

-- ------------------------------------------------------------------------------
-- 3. CONCURRENT-SAFE ATOMIC ROLL NUMBER SETTINGS & ALLOCATOR
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roll_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE CASCADE,
  starting_roll INT NOT NULL DEFAULT 1 CHECK (starting_roll >= 1),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_roll_settings_scope
  ON public.roll_settings (session_id, class_id, COALESCE(section_id, '00000000-0000-0000-0000-000000000000'::uuid));

ALTER TABLE public.roll_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read roll settings" ON public.roll_settings;
CREATE POLICY "Staff read roll settings"
  ON public.roll_settings
  FOR SELECT
  TO authenticated
  USING (public.is_school_admin() OR public.is_school_teacher());

DROP POLICY IF EXISTS "Admins manage roll settings" ON public.roll_settings;
CREATE POLICY "Admins manage roll settings"
  ON public.roll_settings
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

CREATE OR REPLACE FUNCTION public.allocate_next_roll_number(
  p_session_id UUID,
  p_class_id UUID,
  p_section_id UUID DEFAULT NULL,
  p_starting_roll INT DEFAULT NULL
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lock_key BIGINT;
  v_start INT;
  v_max_roll INT;
  v_next_roll INT;
BEGIN
  -- Transaction-scoped advisory lock per (session, class, section) prevents duplicate roll race conditions
  v_lock_key := hashtext(
    p_session_id::TEXT || '|' || p_class_id::TEXT || '|' || COALESCE(p_section_id::TEXT, 'null')
  )::BIGINT;
  PERFORM pg_advisory_xact_lock(v_lock_key);

  SELECT starting_roll INTO v_start
  FROM public.roll_settings
  WHERE session_id = p_session_id
    AND class_id = p_class_id
    AND (
      (p_section_id IS NULL AND section_id IS NULL)
      OR section_id = p_section_id
    )
  LIMIT 1;

  v_start := GREATEST(1, COALESCE(p_starting_roll, v_start, 1));

  SELECT COALESCE(MAX(roll_number), 0) INTO v_max_roll
  FROM public.student_enrollments
  WHERE session_id = p_session_id
    AND class_id = p_class_id
    AND (
      (p_section_id IS NULL AND section_id IS NULL)
      OR section_id = p_section_id
    );

  v_next_roll := GREATEST(v_start, v_max_roll + 1);

  -- Double-check collision safety
  WHILE EXISTS (
    SELECT 1 FROM public.student_enrollments
    WHERE session_id = p_session_id
      AND class_id = p_class_id
      AND ((p_section_id IS NULL AND section_id IS NULL) OR section_id = p_section_id)
      AND roll_number = v_next_roll
  ) LOOP
    v_next_roll := v_next_roll + 1;
  END LOOP;

  RETURN v_next_roll;
END;
$$;

GRANT EXECUTE ON FUNCTION public.allocate_next_roll_number(UUID, UUID, UUID, INT) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 4. GUARDIAN MULTI-WARD ACCESS HARDENING & INVITATIONS
-- ------------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_guardians_unique_link
  ON public.student_guardians (student_id, guardian_id)
  WHERE guardian_id IS NOT NULL;

-- Expand can_access_student to recognize both student_guardians.guardian_user_id and guardians.user_id
CREATE OR REPLACE FUNCTION public.can_access_student(p_student_id UUID)
RETURNS boolean
LANGUAGE plpgsql
STABLE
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

  RETURN EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = p_student_id AND s.user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.student_guardians sg
    LEFT JOIN public.guardians g ON g.id = sg.guardian_id
    WHERE sg.student_id = p_student_id
      AND (sg.guardian_user_id = auth.uid() OR g.user_id = auth.uid())
  );
END;
$$;

CREATE TABLE IF NOT EXISTS public.guardian_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guardian_id UUID REFERENCES public.guardians(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  phone TEXT,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc'::text, now()) + interval '7 days'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.guardian_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage guardian invitations" ON public.guardian_invitations;
CREATE POLICY "Admins manage guardian invitations"
  ON public.guardian_invitations
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 5. PRIVATE STORAGE BUCKET FOR SENSITIVE STUDENT & ADMISSION DOCUMENTS
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-student-docs',
  'private-student-docs',
  false,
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
  public = false,
  file_size_limit = 20971520;

-- Strictly prohibit anonymous SELECT/LIST on private-student-docs!
-- Downloads happen ONLY via backend-verified short-lived signed URLs (/api/erp/documents/signed-url).
DROP POLICY IF EXISTS "Admins manage private student docs" ON storage.objects;
CREATE POLICY "Admins manage private student docs"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'private-student-docs' AND public.is_school_admin())
  WITH CHECK (bucket_id = 'private-student-docs' AND public.is_school_admin());
