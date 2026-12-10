-- ==============================================================================
-- Migration 013: Phase 3 Advanced Examination & Result Management System
-- Safe, incremental & idempotent; reuses existing Phase 1 & Phase 2 ERP tables.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CONFIGURABLE GRADING SCALES & GRADE RULES (Reusing grading_policies)
-- ------------------------------------------------------------------------------
ALTER TABLE public.grading_policies
  ADD COLUMN IF NOT EXISTS max_gpa NUMERIC(4,2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS rounding_mode TEXT NOT NULL DEFAULT 'half_up',
  ADD COLUMN IF NOT EXISTS marks_rounding TEXT NOT NULL DEFAULT 'half_up',
  ADD COLUMN IF NOT EXISTS optional_subject_rule TEXT NOT NULL DEFAULT 'bise_bonus_above_2',
  ADD COLUMN IF NOT EXISTS optional_bonus_threshold NUMERIC(4,2) NOT NULL DEFAULT 2.00,
  ADD COLUMN IF NOT EXISTS fail_on_any_compulsory BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS pass_requires_component_pass BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tie_breaker_rule TEXT NOT NULL DEFAULT 'gpa_then_marks_then_roll',
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

CREATE TABLE IF NOT EXISTS public.grading_scales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id UUID UNIQUE REFERENCES public.grading_policies(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  max_gpa NUMERIC(4,2) NOT NULL DEFAULT 5.00 CHECK (max_gpa > 0),
  rounding_mode TEXT NOT NULL DEFAULT 'half_up' CHECK (rounding_mode IN ('half_up', 'floor', 'ceil', 'two_decimal')),
  marks_rounding TEXT NOT NULL DEFAULT 'half_up' CHECK (marks_rounding IN ('half_up', 'floor', 'ceil', 'none')),
  optional_subject_rule TEXT NOT NULL DEFAULT 'bise_bonus_above_2' CHECK (optional_subject_rule IN ('bise_bonus_above_2', 'exclude_from_gpa', 'include_as_regular')),
  optional_bonus_threshold NUMERIC(4,2) NOT NULL DEFAULT 2.00 CHECK (optional_bonus_threshold >= 0),
  fail_on_any_compulsory BOOLEAN NOT NULL DEFAULT true,
  pass_requires_component_pass BOOLEAN NOT NULL DEFAULT false,
  tie_breaker_rule TEXT NOT NULL DEFAULT 'gpa_then_marks_then_roll' CHECK (tie_breaker_rule IN ('gpa_then_marks_then_roll', 'marks_then_gpa_then_roll', 'dense_rank_gpa_marks')),
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.grade_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scale_id UUID NOT NULL REFERENCES public.grading_scales(id) ON DELETE CASCADE,
  grade_letter TEXT NOT NULL,
  min_percentage NUMERIC(5,2) NOT NULL CHECK (min_percentage >= 0 AND min_percentage <= 100),
  max_percentage NUMERIC(5,2) NOT NULL CHECK (max_percentage >= min_percentage AND max_percentage <= 100),
  grade_point NUMERIC(4,2) NOT NULL CHECK (grade_point >= 0),
  remarks TEXT,
  is_passing BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  UNIQUE (scale_id, grade_letter)
);

-- Backfill existing grading_policies rows into grading_scales & grade_rules
INSERT INTO public.grading_scales (
  policy_id, name, max_gpa, rounding_mode, marks_rounding,
  optional_subject_rule, optional_bonus_threshold, fail_on_any_compulsory,
  pass_requires_component_pass, tie_breaker_rule, is_default, is_active
)
SELECT
  gp.id,
  gp.name,
  COALESCE(gp.max_gpa, 5.00),
  COALESCE(gp.rounding_mode, 'half_up'),
  COALESCE(gp.marks_rounding, 'half_up'),
  COALESCE(gp.optional_subject_rule, 'bise_bonus_above_2'),
  COALESCE(gp.optional_bonus_threshold, 2.00),
  COALESCE(gp.fail_on_any_compulsory, true),
  COALESCE(gp.pass_requires_component_pass, false),
  COALESCE(gp.tie_breaker_rule, 'gpa_then_marks_then_roll'),
  COALESCE(gp.is_default, false),
  COALESCE(gp.is_active, true)
FROM public.grading_policies gp
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO public.grade_rules (
  scale_id, grade_letter, min_percentage, max_percentage, grade_point, remarks, is_passing, display_order
)
SELECT
  gs.id,
  elem->>'grade',
  COALESCE((elem->>'min_mark')::NUMERIC, 0),
  COALESCE((elem->>'max_mark')::NUMERIC, 100),
  COALESCE((elem->>'gpa')::NUMERIC, 0),
  elem->>'remarks',
  COALESCE((elem->>'gpa')::NUMERIC, 0) > 0,
  ordinality::INT
FROM public.grading_policies gp
JOIN public.grading_scales gs ON gs.policy_id = gp.id
CROSS JOIN LATERAL jsonb_array_elements(gp.scale_json) WITH ORDINALITY AS t(elem, ordinality)
ON CONFLICT (scale_id, grade_letter) DO NOTHING;

ALTER TABLE public.grading_scales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active grading scales" ON public.grading_scales;
CREATE POLICY "Public read active grading scales" ON public.grading_scales
  FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_school_admin());

DROP POLICY IF EXISTS "Admin manage grading scales" ON public.grading_scales;
CREATE POLICY "Admin manage grading scales" ON public.grading_scales
  FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Public read grade rules" ON public.grade_rules;
CREATE POLICY "Public read grade rules" ON public.grade_rules
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage grade rules" ON public.grade_rules;
CREATE POLICY "Admin manage grade rules" ON public.grade_rules
  FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 2. EXAMINATION CONFIGURATION, SUBJECTS & DYNAMIC ASSESSMENT COMPONENTS
-- ------------------------------------------------------------------------------
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS grading_scale_id UUID REFERENCES public.grading_scales(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS result_publication_date DATE,
  ADD COLUMN IF NOT EXISTS scheduled_publish_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS marks_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS withdrawn_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS withdrawal_reason TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- Backfill grading_scale_id on existing exams
UPDATE public.exams e
SET grading_scale_id = gs.id
FROM public.grading_scales gs
WHERE e.grading_scale_id IS NULL
  AND (e.grading_policy_id = gs.policy_id OR (e.grading_policy_id IS NULL AND gs.is_default = true));

-- Safely replace exams.exam_type and exams.status CHECK constraints
DO $$
DECLARE
  v_constraint RECORD;
BEGIN
  FOR v_constraint IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.exams'::regclass
      AND contype = 'c'
  LOOP
    IF v_constraint.conname IN ('exams_exam_type_check', 'exams_status_check')
       OR v_constraint.def ~* '\mexam_type\M'
       OR v_constraint.def ~* '\mstatus\M'
    THEN
      EXECUTE format('ALTER TABLE public.exams DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.exams
  DROP CONSTRAINT IF EXISTS exams_exam_type_check,
  DROP CONSTRAINT IF EXISTS exams_status_check;

ALTER TABLE public.exams
  ADD CONSTRAINT exams_exam_type_check
    CHECK (exam_type IN ('class_test', 'monthly', 'mid_term', 'half_yearly', 'pre_test', 'test', 'final', 'annual')),
  ADD CONSTRAINT exams_status_check
    CHECK (status IN ('draft', 'marks_entry', 'submitted_for_approval', 'reviewed', 'approved', 'published', 'withdrawn', 'archived'));

-- Prevent duplicate non-archived exams in same (session, class, section, exam_type, name_en)
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_exam
  ON public.exams (
    session_id,
    class_id,
    COALESCE(section_id, '00000000-0000-0000-0000-000000000000'::uuid),
    exam_type,
    lower(trim(name_en))
  )
  WHERE status <> 'archived';

-- Per-exam subject configuration & teacher authorization link
CREATE TABLE IF NOT EXISTS public.exam_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  full_marks NUMERIC(6,2) NOT NULL DEFAULT 100 CHECK (full_marks > 0),
  pass_marks NUMERIC(6,2) NOT NULL DEFAULT 33 CHECK (pass_marks >= 0 AND pass_marks <= full_marks),
  is_optional BOOLEAN NOT NULL DEFAULT false,
  marks_status TEXT NOT NULL DEFAULT 'pending' CHECK (marks_status IN ('pending', 'draft', 'submitted', 'locked', 'reopened', 'approved')),
  submitted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE (exam_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.exam_assessment_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_subject_id UUID NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  component_type TEXT NOT NULL CHECK (component_type IN ('written', 'theory', 'mcq', 'practical', 'assignment', 'viva', 'other')),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  full_marks NUMERIC(6,2) NOT NULL CHECK (full_marks >= 0),
  pass_marks NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (pass_marks >= 0 AND pass_marks <= full_marks),
  weight_percentage NUMERIC(5,2) NOT NULL DEFAULT 100 CHECK (weight_percentage > 0 AND weight_percentage <= 100),
  display_order INT NOT NULL DEFAULT 0,
  UNIQUE (exam_subject_id, component_type, title_en)
);

CREATE INDEX IF NOT EXISTS idx_exam_subjects_exam ON public.exam_subjects (exam_id, display_order);
CREATE INDEX IF NOT EXISTS idx_exam_subjects_teacher ON public.exam_subjects (teacher_id);
CREATE INDEX IF NOT EXISTS idx_exam_components_subject ON public.exam_assessment_components (exam_subject_id, display_order);

ALTER TABLE public.exam_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_assessment_components ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read exam subjects" ON public.exam_subjects;
CREATE POLICY "Read exam subjects" ON public.exam_subjects
  FOR SELECT TO authenticated
  USING (
    public.is_school_teacher()
    OR EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
  );

DROP POLICY IF EXISTS "Admin manage exam subjects" ON public.exam_subjects;
CREATE POLICY "Admin manage exam subjects" ON public.exam_subjects
  FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Read exam assessment components" ON public.exam_assessment_components;
CREATE POLICY "Read exam assessment components" ON public.exam_assessment_components
  FOR SELECT TO authenticated
  USING (
    public.is_school_teacher()
    OR EXISTS (
      SELECT 1 FROM public.exam_subjects es
      JOIN public.exams e ON e.id = es.exam_id
      WHERE es.id = exam_subject_id AND e.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Admin manage exam assessment components" ON public.exam_assessment_components;
CREATE POLICY "Admin manage exam assessment components" ON public.exam_assessment_components
  FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 3. EXAM MARKS ENHANCEMENTS & TEACHER AUTHORIZATION GUARD
-- ------------------------------------------------------------------------------
ALTER TABLE public.exam_marks
  ADD COLUMN IF NOT EXISTS exam_subject_id UUID REFERENCES public.exam_subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS component_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS attendance_status TEXT NOT NULL DEFAULT 'present' CHECK (attendance_status IN ('present', 'absent', 'exempted', 'withheld')),
  ADD COLUMN IF NOT EXISTS is_exempted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_exam_marks_exam_subject ON public.exam_marks (exam_id, subject_id);

-- Strict SQL check for teacher subject authorization & lock enforcement
CREATE OR REPLACE FUNCTION public.can_teacher_enter_marks(
  p_exam_id UUID,
  p_subject_id UUID
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exam RECORD;
  v_teacher_id UUID;
  v_sub_status TEXT;
  v_es_teacher_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_school_admin() THEN
    RETURN true;
  END IF;

  IF NOT public.is_school_teacher() THEN
    RETURN false;
  END IF;

  SELECT id, session_id, class_id, section_id, status, is_locked
  INTO v_exam
  FROM public.exams
  WHERE id = p_exam_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check subject-level status/reopening if configured
  SELECT marks_status, teacher_id
  INTO v_sub_status, v_es_teacher_id
  FROM public.exam_subjects
  WHERE exam_id = p_exam_id AND subject_id = p_subject_id
  LIMIT 1;

  -- Block edits when exam is locked/approved/published/archived unless explicitly reopened for that subject
  IF (v_exam.is_locked OR v_exam.status IN ('approved', 'published', 'archived', 'withdrawn'))
     AND COALESCE(v_sub_status, '') <> 'reopened'
  THEN
    RETURN false;
  END IF;

  IF COALESCE(v_sub_status, '') IN ('submitted', 'locked', 'approved') THEN
    RETURN false;
  END IF;

  SELECT id INTO v_teacher_id
  FROM public.teachers
  WHERE user_id = auth.uid()
  LIMIT 1;

  IF v_teacher_id IS NULL THEN
    RETURN false;
  END IF;

  IF v_es_teacher_id IS NOT NULL AND v_es_teacher_id = v_teacher_id THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.teacher_assignments ta
    WHERE ta.teacher_id = v_teacher_id
      AND ta.session_id = v_exam.session_id
      AND ta.class_id = v_exam.class_id
      AND ta.subject_id = p_subject_id
      AND (v_exam.section_id IS NULL OR ta.section_id IS NULL OR ta.section_id = v_exam.section_id)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.can_teacher_enter_marks(UUID, UUID) TO authenticated;

-- Tighten teacher RLS on exam_marks so unassigned teachers or locked subjects cannot mutate marks directly
DROP POLICY IF EXISTS "Teachers insert/update exam marks" ON public.exam_marks;
CREATE POLICY "Teachers insert/update exam marks" ON public.exam_marks
  FOR INSERT TO authenticated
  WITH CHECK (public.can_teacher_enter_marks(exam_id, subject_id));

DROP POLICY IF EXISTS "Teachers modify draft exam marks" ON public.exam_marks;
CREATE POLICY "Teachers modify draft exam marks" ON public.exam_marks
  FOR UPDATE TO authenticated
  USING (public.can_teacher_enter_marks(exam_id, subject_id))
  WITH CHECK (public.can_teacher_enter_marks(exam_id, subject_id));

-- ------------------------------------------------------------------------------
-- 4. RESULTS, PUBLICATIONS & IMMUTABLE RESULT AUDIT LOGS
-- ------------------------------------------------------------------------------
ALTER TABLE public.exam_results_summary
  ADD COLUMN IF NOT EXISTS section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS optional_bonus_gpa NUMERIC(4,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS failed_subject_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS absent_subject_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS exempted_subject_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS passed_subject_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS correction_reason TEXT,
  ADD COLUMN IF NOT EXISTS corrected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS corrected_at TIMESTAMPTZ;

DO $$
DECLARE
  v_constraint RECORD;
BEGIN
  FOR v_constraint IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.exam_results_summary'::regclass
      AND contype = 'c'
  LOOP
    IF v_constraint.conname IN ('exam_results_summary_result_status_check', 'exam_results_summary_approval_status_check')
       OR v_constraint.def ~* '\m(result_status|approval_status)\M'
    THEN
      EXECUTE format('ALTER TABLE public.exam_results_summary DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.exam_results_summary
  DROP CONSTRAINT IF EXISTS exam_results_summary_result_status_check,
  DROP CONSTRAINT IF EXISTS exam_results_summary_approval_status_check;

ALTER TABLE public.exam_results_summary
  ADD CONSTRAINT exam_results_summary_result_status_check
    CHECK (result_status IN ('pass', 'fail', 'withheld', 'absent')),
  ADD CONSTRAINT exam_results_summary_approval_status_check
    CHECK (approval_status IN ('pending', 'submitted', 'reviewed', 'approved', 'published', 'withdrawn'));

-- Compatibility view matching standard naming `results`
CREATE OR REPLACE VIEW public.results AS
  SELECT
    ers.id,
    ers.exam_id,
    e.session_id,
    e.class_id,
    COALESCE(ers.section_id, e.section_id) AS section_id,
    ers.student_id,
    ers.enrollment_id,
    ers.total_full_marks,
    ers.obtained_marks,
    ers.gpa,
    ers.optional_bonus_gpa,
    ers.grade_letter,
    ers.merit_position,
    ers.failed_subject_count,
    ers.absent_subject_count,
    ers.exempted_subject_count,
    ers.passed_subject_count,
    ers.result_status,
    ers.approval_status,
    ers.published_at,
    ers.correction_reason,
    ers.corrected_by,
    ers.corrected_at,
    ers.updated_at
  FROM public.exam_results_summary ers
  JOIN public.exams e ON e.id = ers.exam_id;

CREATE TABLE IF NOT EXISTS public.result_publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE RESTRICT,
  section_id UUID REFERENCES public.class_sections(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'withdrawn')),
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  withdrawn_at TIMESTAMPTZ,
  withdrawn_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  withdrawal_reason TEXT,
  announcement_bn TEXT,
  announcement_en TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_result_publications_exam ON public.result_publications (exam_id, status);

ALTER TABLE public.result_publications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published result notices" ON public.result_publications;
CREATE POLICY "Public read published result notices" ON public.result_publications
  FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND (published_at IS NULL OR published_at <= timezone('utc'::text, now())))
    OR public.is_school_teacher()
    OR public.is_school_admin()
  );

DROP POLICY IF EXISTS "Admin manage result publications" ON public.result_publications;
CREATE POLICY "Admin manage result publications" ON public.result_publications
  FOR ALL TO authenticated USING (public.is_school_admin()) WITH CHECK (public.is_school_admin());

CREATE TABLE IF NOT EXISTS public.result_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  reason TEXT,
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_result_audit_exam ON public.result_audit_logs (exam_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_result_audit_student ON public.result_audit_logs (student_id, created_at DESC);

ALTER TABLE public.result_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read result audit logs" ON public.result_audit_logs;
CREATE POLICY "Staff read result audit logs" ON public.result_audit_logs
  FOR SELECT TO authenticated USING (public.is_school_admin());

DROP POLICY IF EXISTS "Staff insert result audit logs" ON public.result_audit_logs;
CREATE POLICY "Staff insert result audit logs" ON public.result_audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_school_teacher() OR public.is_school_admin());

CREATE OR REPLACE FUNCTION public.prevent_result_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND pg_trigger_depth() > 1
     AND NEW.id IS NOT DISTINCT FROM OLD.id
     AND NEW.action IS NOT DISTINCT FROM OLD.action
     AND NEW.reason IS NOT DISTINCT FROM OLD.reason
     AND NEW.before_data IS NOT DISTINCT FROM OLD.before_data
     AND NEW.after_data IS NOT DISTINCT FROM OLD.after_data
     AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
     AND (NEW.exam_id IS NULL OR NEW.exam_id IS NOT DISTINCT FROM OLD.exam_id)
     AND (NEW.student_id IS NULL OR NEW.student_id IS NOT DISTINCT FROM OLD.student_id)
     AND (NEW.subject_id IS NULL OR NEW.subject_id IS NOT DISTINCT FROM OLD.subject_id)
     AND (NEW.actor_user_id IS NULL OR NEW.actor_user_id IS NOT DISTINCT FROM OLD.actor_user_id)
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'result_audit_logs is immutable and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_result_audit_logs ON public.result_audit_logs;
CREATE TRIGGER trg_immutable_result_audit_logs
  BEFORE UPDATE OR DELETE ON public.result_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_result_audit_mutation();

-- ------------------------------------------------------------------------------
-- 5. SAFE PUBLIC RESULT LOOKUP RPC (Approved & Published Only; Zero Sensitive PII)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.lookup_published_result(UUID, UUID, UUID, TEXT, DATE);
CREATE OR REPLACE FUNCTION public.lookup_published_result(
  p_session_id UUID,
  p_class_id UUID,
  p_exam_id UUID,
  p_identifier TEXT,
  p_date_of_birth DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_id TEXT := upper(trim(coalesce(p_identifier, '')));
  v_roll INT;
  v_exam RECORD;
  v_summary RECORD;
  v_student RECORD;
  v_enrollment RECORD;
  v_session_name TEXT;
  v_class_bn TEXT;
  v_class_en TEXT;
  v_section_bn TEXT;
  v_marks JSONB;
BEGIN
  IF p_session_id IS NULL OR p_class_id IS NULL OR p_exam_id IS NULL OR length(v_clean_id) = 0 OR p_date_of_birth IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_exam
  FROM public.exams e
  WHERE e.id = p_exam_id
    AND e.session_id = p_session_id
    AND e.class_id = p_class_id
    AND e.status = 'published'
    AND (e.published_at IS NULL OR e.published_at <= timezone('utc'::text, now()));

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_clean_id ~ '^[0-9]+$' THEN
    v_roll := v_clean_id::INT;
    SELECT st.* INTO v_student
    FROM public.student_enrollments se
    JOIN public.students st ON st.id = se.student_id
    WHERE se.session_id = p_session_id
      AND se.class_id = p_class_id
      AND (v_exam.section_id IS NULL OR se.section_id = v_exam.section_id)
      AND se.roll_number = v_roll
      AND st.date_of_birth = p_date_of_birth
    LIMIT 1;
  ELSE
    SELECT st.* INTO v_student
    FROM public.students st
    JOIN public.student_enrollments se ON se.student_id = st.id
    WHERE upper(st.student_code) = v_clean_id
      AND se.session_id = p_session_id
      AND se.class_id = p_class_id
      AND (v_exam.section_id IS NULL OR se.section_id = v_exam.section_id)
      AND st.date_of_birth = p_date_of_birth
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_summary
  FROM public.exam_results_summary ers
  WHERE ers.exam_id = p_exam_id
    AND ers.student_id = v_student.id
    AND ers.approval_status = 'published'
    AND (ers.published_at IS NULL OR ers.published_at <= timezone('utc'::text, now()))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_enrollment
  FROM public.student_enrollments se
  WHERE se.id = v_summary.enrollment_id
     OR (se.student_id = v_student.id AND se.session_id = p_session_id AND se.class_id = p_class_id)
  LIMIT 1;

  SELECT name INTO v_session_name FROM public.academic_sessions WHERE id = p_session_id;
  SELECT name_bn, name_en INTO v_class_bn, v_class_en FROM public.school_classes WHERE id = p_class_id;
  IF v_enrollment.section_id IS NOT NULL THEN
    SELECT name_bn INTO v_section_bn FROM public.class_sections WHERE id = v_enrollment.section_id;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'subject_code', sub.code,
      'subject_name_bn', sub.name_bn,
      'subject_name_en', sub.name_en,
      'is_optional', COALESCE(es.is_optional, sub.is_optional),
      'full_marks', COALESCE(es.full_marks, sub.full_marks),
      'written_marks', em.written_marks,
      'mcq_marks', em.mcq_marks,
      'practical_marks', em.practical_marks,
      'total_marks', em.total_marks,
      'grade_letter', em.grade_letter,
      'gpa_point', em.gpa_point,
      'attendance_status', em.attendance_status,
      'is_absent', em.is_absent,
      'is_exempted', em.is_exempted
    )
    ORDER BY COALESCE(es.display_order, 0), sub.code
  ), '[]'::jsonb)
  INTO v_marks
  FROM public.exam_marks em
  JOIN public.subjects sub ON sub.id = em.subject_id
  LEFT JOIN public.exam_subjects es ON es.exam_id = em.exam_id AND es.subject_id = em.subject_id
  WHERE em.exam_id = p_exam_id
    AND em.student_id = v_student.id;

  -- Strictly exclude phone, address, guardian, NID, birth_reg, email, and documents!
  RETURN jsonb_build_object(
    'exam', jsonb_build_object(
      'id', v_exam.id,
      'name_bn', v_exam.name_bn,
      'name_en', v_exam.name_en,
      'exam_type', v_exam.exam_type,
      'published_at', COALESCE(v_summary.published_at, v_exam.published_at),
      'session_name', v_session_name,
      'class_name_bn', v_class_bn,
      'class_name_en', v_class_en,
      'section_name_bn', v_section_bn
    ),
    'student', jsonb_build_object(
      'student_code', v_student.student_code,
      'full_name_bn', v_student.full_name_bn,
      'full_name_en', v_student.full_name_en,
      'photo_url', v_student.photo_url,
      'roll_number', v_enrollment.roll_number,
      'stream', v_enrollment.stream
    ),
    'summary', jsonb_build_object(
      'total_full_marks', v_summary.total_full_marks,
      'obtained_marks', v_summary.obtained_marks,
      'gpa', v_summary.gpa,
      'grade_letter', v_summary.grade_letter,
      'merit_position', v_summary.merit_position,
      'result_status', v_summary.result_status,
      'passed_subject_count', v_summary.passed_subject_count,
      'failed_subject_count', v_summary.failed_subject_count,
      'absent_subject_count', v_summary.absent_subject_count,
      'exempted_subject_count', v_summary.exempted_subject_count
    ),
    'marks', v_marks
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_published_result(UUID, UUID, UUID, TEXT, DATE) TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- 6. REALTIME PUBLICATION FOR PHASE 3 TABLES
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.exam_subjects; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.result_publications; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
