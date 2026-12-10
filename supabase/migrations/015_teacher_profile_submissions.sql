-- ==============================================================================
-- Migration 015: Unlisted Faculty Verification Form Config & Pending Submissions
-- Madanpur Rahmania High School (EIIN: 112380)
-- ==============================================================================

-- 1. Restricted config table for server-verified Faculty Group Passcode (PIN) hash.
-- IMPORTANT: Never store PIN hashes in public.school_settings (which allows anon SELECT).
CREATE TABLE IF NOT EXISTS public.faculty_update_config (
  id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000001'::uuid,
  pin_hash TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.faculty_update_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage faculty update config" ON public.faculty_update_config;
CREATE POLICY "Admins manage faculty update config"
  ON public.faculty_update_config
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 2. Pending teacher profile verification & update submissions queue.
-- Teachers submit updates via PIN-verified server API routes; live `public.teachers`
-- rows are NEVER modified until an Admin approves the submission.
CREATE TABLE IF NOT EXISTS public.teacher_profile_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  submitted_name_bn TEXT NOT NULL,
  submitted_name_en TEXT NOT NULL,
  submitted_designation_bn TEXT NOT NULL,
  submitted_designation_en TEXT NOT NULL,
  submitted_department TEXT NOT NULL,
  submitted_subject TEXT,
  submitted_qualification_bn TEXT,
  submitted_qualification_en TEXT,
  submitted_phone TEXT,
  submitted_email TEXT,
  submitted_experience TEXT,
  submitted_joining_year TEXT,
  submitted_bio TEXT,
  submitted_photo_url TEXT,
  teacher_note TEXT,
  previous_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_teacher_profile_submissions_status_created
  ON public.teacher_profile_submissions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_teacher_profile_submissions_teacher_status
  ON public.teacher_profile_submissions(teacher_id, status);

ALTER TABLE public.teacher_profile_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage teacher profile submissions" ON public.teacher_profile_submissions;
CREATE POLICY "Admins manage teacher profile submissions"
  ON public.teacher_profile_submissions
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_profile_submissions; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

ALTER TABLE public.teacher_profile_submissions REPLICA IDENTITY FULL;
