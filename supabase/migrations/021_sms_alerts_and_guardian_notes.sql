-- ==============================================================================
-- Migration 021: Automated Bangladesh SMS Alerts & Teacher-Guardian Notes
-- Safe, incremental & idempotent; preserves all existing records and portals.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SMS Alert Logs & Queue (server/admin only — strictly blocks anon access)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sms_alert_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'absent',
      'result_published',
      'fee_due',
      'homework',
      'notice',
      'teacher_note',
      'test',
      'manual'
    )
  ),
  recipient_phone TEXT,
  recipient_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  message_text TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'unconfigured',
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'sent', 'failed', 'skipped_unconfigured')
  ),
  provider_status TEXT,
  error_message TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_sms_alert_logs_created_at
  ON public.sms_alert_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_alert_logs_event_status
  ON public.sms_alert_logs (event_type, status);

ALTER TABLE public.sms_alert_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sms_alert_logs FROM anon;

DROP POLICY IF EXISTS "Admins view sms alert logs" ON public.sms_alert_logs;
CREATE POLICY "Admins view sms alert logs"
  ON public.sms_alert_logs
  FOR SELECT
  TO authenticated
  USING (public.is_school_admin());

DROP POLICY IF EXISTS "Admins manage sms alert logs" ON public.sms_alert_logs;
CREATE POLICY "Admins manage sms alert logs"
  ON public.sms_alert_logs
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- ------------------------------------------------------------------------------
-- 2. Teacher Feedback Notes Shared with Guardians & Students
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teacher_guardian_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name_bn TEXT NOT NULL,
  author_designation_bn TEXT,
  subject_label TEXT,
  note_text TEXT NOT NULL,
  is_shared_with_guardian BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_teacher_guardian_notes_student
  ON public.teacher_guardian_notes (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_teacher_guardian_notes_author
  ON public.teacher_guardian_notes (author_user_id, created_at DESC);

ALTER TABLE public.teacher_guardian_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.teacher_guardian_notes FROM anon;

DROP POLICY IF EXISTS "Read shared guardian notes or own teacher notes" ON public.teacher_guardian_notes;
CREATE POLICY "Read shared guardian notes or own teacher notes"
  ON public.teacher_guardian_notes
  FOR SELECT
  TO authenticated
  USING (
    public.is_school_admin()
    OR author_user_id = auth.uid()
    OR (is_shared_with_guardian = true AND public.can_access_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers and admins create guardian notes" ON public.teacher_guardian_notes;
CREATE POLICY "Teachers and admins create guardian notes"
  ON public.teacher_guardian_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    author_user_id = auth.uid()
    AND (public.is_school_admin() OR public.is_school_teacher())
  );

DROP POLICY IF EXISTS "Admins or author update guardian notes" ON public.teacher_guardian_notes;
CREATE POLICY "Admins or author update guardian notes"
  ON public.teacher_guardian_notes
  FOR UPDATE
  TO authenticated
  USING (public.is_school_admin() OR author_user_id = auth.uid())
  WITH CHECK (public.is_school_admin() OR author_user_id = auth.uid());

DROP POLICY IF EXISTS "Admins or author delete guardian notes" ON public.teacher_guardian_notes;
CREATE POLICY "Admins or author delete guardian notes"
  ON public.teacher_guardian_notes
  FOR DELETE
  TO authenticated
  USING (public.is_school_admin() OR author_user_id = auth.uid());
