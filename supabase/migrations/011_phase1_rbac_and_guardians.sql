-- ==============================================================================
-- Migration 011: Phase 1 Database Foundation Hardening
-- Normalized guardians, user_profiles sync, role_permissions RBAC matrix,
-- compatibility views (classes, sections), and atomic Student ID sequence.
-- Non-destructive & idempotent; preserves all existing tables and records.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. NORMALIZED GUARDIANS TABLE + LINK TO student_guardians
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guardians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name_bn TEXT NOT NULL,
  full_name_en TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  nid_number TEXT,
  occupation TEXT,
  present_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_guardians_unique_phone
  ON public.guardians (phone)
  WHERE phone IS NOT NULL AND length(trim(phone)) > 0;

CREATE INDEX IF NOT EXISTS idx_guardians_master_user
  ON public.guardians (user_id);

ALTER TABLE public.student_guardians
  ADD COLUMN IF NOT EXISTS guardian_id UUID REFERENCES public.guardians(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_student_guardians_guardian_id
  ON public.student_guardians (guardian_id);

-- Backfill any existing student_guardians rows into normalized guardians table
INSERT INTO public.guardians (user_id, full_name_bn, full_name_en, phone, email, nid_number, occupation)
SELECT DISTINCT ON (sg.phone)
  sg.guardian_user_id,
  sg.full_name_bn,
  sg.full_name_en,
  sg.phone,
  sg.email,
  sg.nid_number,
  sg.occupation
FROM public.student_guardians sg
WHERE sg.phone IS NOT NULL AND length(trim(sg.phone)) > 0
ON CONFLICT (phone) WHERE phone IS NOT NULL AND length(trim(phone)) > 0
DO UPDATE SET
  user_id = COALESCE(public.guardians.user_id, EXCLUDED.user_id),
  full_name_en = COALESCE(public.guardians.full_name_en, EXCLUDED.full_name_en),
  email = COALESCE(public.guardians.email, EXCLUDED.email),
  updated_at = timezone('utc'::text, now());

UPDATE public.student_guardians sg
SET guardian_id = g.id
FROM public.guardians g
WHERE sg.guardian_id IS NULL
  AND sg.phone = g.phone;

ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and teachers read guardians" ON public.guardians;
CREATE POLICY "Admins and teachers read guardians"
  ON public.guardians
  FOR SELECT
  TO authenticated
  USING (
    public.is_school_admin()
    OR public.is_school_teacher()
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.student_guardians sg
      WHERE sg.guardian_id = guardians.id
        AND public.can_access_student(sg.student_id)
    )
  );

DROP POLICY IF EXISTS "Admins manage guardians" ON public.guardians;
CREATE POLICY "Admins manage guardians"
  ON public.guardians
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 2. USER PROFILES TABLE (MIRRORED WITH LEGACY profiles TABLE)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  designation TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.user_profiles (id, full_name, designation, phone, avatar_url, created_at, updated_at)
SELECT id, full_name, designation, phone, avatar_url, created_at, updated_at
FROM public.profiles
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  designation = COALESCE(EXCLUDED.designation, public.user_profiles.designation),
  phone = COALESCE(EXCLUDED.phone, public.user_profiles.phone),
  avatar_url = COALESCE(EXCLUDED.avatar_url, public.user_profiles.avatar_url),
  updated_at = EXCLUDED.updated_at;

CREATE OR REPLACE FUNCTION public.sync_profile_to_user_profiles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name, designation, phone, avatar_url, created_at, updated_at)
  VALUES (NEW.id, NEW.full_name, NEW.designation, NEW.phone, NEW.avatar_url, NEW.created_at, NEW.updated_at)
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    designation = EXCLUDED.designation,
    phone = EXCLUDED.phone,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = EXCLUDED.updated_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profiles_to_user_profiles ON public.profiles;
CREATE TRIGGER trg_sync_profiles_to_user_profiles
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_to_user_profiles();

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own user_profile" ON public.user_profiles;
CREATE POLICY "Users read own user_profile"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_school_admin());

DROP POLICY IF EXISTS "Admins manage user_profiles" ON public.user_profiles;
CREATE POLICY "Admins manage user_profiles"
  ON public.user_profiles
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Users update own user_profile" ON public.user_profiles;
CREATE POLICY "Users update own user_profile"
  ON public.user_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Also allow authenticated users to read their OWN user_roles row safely
DROP POLICY IF EXISTS "Users can view own role" ON public.user_roles;
CREATE POLICY "Users can view own role"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 3. ROLE PERMISSIONS MATRIX (RBAC)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'supervisor', 'editor', 'teacher', 'student', 'guardian')),
  permission_key TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_role_permission UNIQUE (role, permission_key)
);

INSERT INTO public.role_permissions (role, permission_key, description)
VALUES
  -- Super Admin (full control including RBAC & audit)
  ('super_admin', 'system.manage_roles', 'Create and assign user roles & accounts'),
  ('super_admin', 'system.audit_read', 'View immutable system audit logs'),
  ('super_admin', 'system.settings_write', 'Modify global institutional settings'),
  ('super_admin', 'cms.manage', 'Manage notices, teachers, gallery, downloads, news & events'),
  ('super_admin', 'admissions.manage', 'Review, verify, approve & enroll applicants'),
  ('super_admin', 'students.read', 'Read student & guardian SIS profiles'),
  ('super_admin', 'students.write', 'Create, update, promote & delete student records'),
  ('super_admin', 'academics.manage', 'Manage sessions, classes, sections, subjects & assignments'),
  ('super_admin', 'exams.publish', 'Manage exams, calculate GPA & publish results'),
  ('super_admin', 'attendance.manage', 'Mark attendance & approve correction requests'),
  ('super_admin', 'fees.manage', 'Manage fee structures, invoices & verify receipts'),

  -- Admin
  ('admin', 'system.manage_roles', 'Provision student, guardian & teacher portal logins'),
  ('admin', 'system.audit_read', 'View immutable system audit logs'),
  ('admin', 'system.settings_write', 'Modify institutional settings'),
  ('admin', 'cms.manage', 'Manage website CMS sections'),
  ('admin', 'admissions.manage', 'Approve admissions & generate fee invoices'),
  ('admin', 'students.read', 'Read student & guardian SIS profiles'),
  ('admin', 'students.write', 'Create, update & promote student records'),
  ('admin', 'academics.manage', 'Manage sessions, classes, sections & subjects'),
  ('admin', 'exams.publish', 'Approve & publish exam results'),
  ('admin', 'attendance.manage', 'Approve attendance corrections'),
  ('admin', 'fees.manage', 'Manage invoices & bank counter receipts'),

  -- Supervisor
  ('supervisor', 'cms.manage', 'Manage website CMS sections'),
  ('supervisor', 'admissions.manage', 'Review & approve admissions'),
  ('supervisor', 'students.read', 'Read student & guardian SIS profiles'),
  ('supervisor', 'students.write', 'Create, update & promote student records'),
  ('supervisor', 'academics.manage', 'Manage academics'),
  ('supervisor', 'exams.publish', 'Calculate & publish exams'),
  ('supervisor', 'attendance.manage', 'Approve attendance corrections'),
  ('supervisor', 'fees.manage', 'Manage invoices & receipts'),

  -- Editor
  ('editor', 'cms.manage', 'Publish notices, gallery & downloads'),
  ('editor', 'students.read', 'Read student roster'),

  -- Teacher
  ('teacher', 'students.read', 'Read assigned student profiles'),
  ('teacher', 'attendance.mark', 'Mark daily class attendance & request corrections'),
  ('teacher', 'marks.enter', 'Enter exam marks & submit for approval'),
  ('teacher', 'homework.manage', 'Publish & manage class homework assignments'),

  -- Student
  ('student', 'self.profile_read', 'Read own profile, QR ID & enrollment history'),
  ('student', 'self.results_read', 'View published marksheets & results'),
  ('student', 'self.attendance_read', 'View own attendance records'),
  ('student', 'self.fees_pay', 'View fee invoices & initiate verified online payments'),

  -- Guardian
  ('guardian', 'wards.profile_read', 'Read linked ward profiles, QR ID & history'),
  ('guardian', 'wards.results_read', 'View linked wards published marksheets'),
  ('guardian', 'wards.attendance_read', 'View linked wards attendance'),
  ('guardian', 'wards.fees_pay', 'Pay linked wards fee invoices online')
ON CONFLICT (role, permission_key) DO NOTHING;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read role permissions" ON public.role_permissions;
CREATE POLICY "Authenticated read role permissions"
  ON public.role_permissions
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Super admin manage role permissions" ON public.role_permissions;
CREATE POLICY "Super admin manage role permissions"
  ON public.role_permissions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  );

CREATE OR REPLACE FUNCTION public.has_permission(p_permission TEXT)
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

  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role = ur.role
    WHERE ur.user_id = auth.uid()
      AND rp.permission_key = p_permission
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. ATOMIC PERMANENT STUDENT ID GENERATOR & COMPATIBILITY VIEWS
-- ------------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.student_code_seq START WITH 1001 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.generate_student_code(p_year INT DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_val BIGINT;
  candidate TEXT;
BEGIN
  LOOP
    seq_val := nextval('public.student_code_seq');
    candidate := 'MRHS-' || COALESCE(p_year, EXTRACT(YEAR FROM CURRENT_DATE)::INT)::TEXT || '-' || LPAD(seq_val::TEXT, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.students WHERE student_code = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

-- Compatibility relational views matching standard naming (`classes`, `sections`)
CREATE OR REPLACE VIEW public.classes AS
  SELECT id, name_bn, name_en, numeric_level, has_streams, display_order, created_at
  FROM public.school_classes;

CREATE OR REPLACE VIEW public.sections AS
  SELECT id, class_id, name_bn, name_en, stream, capacity, class_teacher_id, created_at
  FROM public.class_sections;

-- Audit log query optimization indexes
CREATE INDEX IF NOT EXISTS idx_audit_entity_created
  ON public.audit_logs (entity_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_user_created
  ON public.audit_logs (user_id, created_at DESC);
