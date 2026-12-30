-- ==============================================================================
-- Migration 022: In-App Alerts, SMS-Ready Alert Queue & Guardian Teacher Notes
-- Safe, incremental & idempotent; preserves all existing records & portals.
-- ==============================================================================

-- 1. SMS-Ready Alert Queue (used alongside portal_notifications)
CREATE TABLE IF NOT EXISTS public.sms_alert_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'absence',
      'result_published',
      'fee_due',
      'homework',
      'notice',
      'teacher_note',
      'general'
    )
  ),
  channel TEXT NOT NULL DEFAULT 'sms_and_inapp' CHECK (
    channel IN ('sms_and_inapp', 'inapp_only', 'sms_only')
  ),
  recipient_phone TEXT,
  recipient_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL DEFAULT 'guardian' CHECK (
    target_role IN ('all', 'student', 'guardian', 'teacher', 'admin')
  ),
  title_bn TEXT NOT NULL,
  message_bn TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'sent', 'failed', 'cancelled')
  ),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_sms_alert_queue_status_created
  ON public.sms_alert_queue (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_alert_queue_student
  ON public.sms_alert_queue (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_alert_queue_event
  ON public.sms_alert_queue (event_type, created_at DESC);

ALTER TABLE public.sms_alert_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sms_alert_queue FROM anon;

DROP POLICY IF EXISTS "Admins manage sms alert queue" ON public.sms_alert_queue;
CREATE POLICY "Admins manage sms alert queue"
  ON public.sms_alert_queue
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Teachers insert sms alerts" ON public.sms_alert_queue;
CREATE POLICY "Teachers insert sms alerts"
  ON public.sms_alert_queue
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_school_teacher() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Teachers view own created sms alerts" ON public.sms_alert_queue;
CREATE POLICY "Teachers view own created sms alerts"
  ON public.sms_alert_queue
  FOR SELECT
  TO authenticated
  USING (public.is_school_teacher() AND created_by = auth.uid());

-- 2. Teacher Feedback Notes shared with Guardians & Students
CREATE TABLE IF NOT EXISTS public.guardian_teacher_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  teacher_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'academic' CHECK (
    category IN ('academic', 'attendance', 'conduct', 'general')
  ),
  note_bn TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_guardian_teacher_notes_student
  ON public.guardian_teacher_notes (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_guardian_teacher_notes_teacher
  ON public.guardian_teacher_notes (teacher_user_id, created_at DESC);

ALTER TABLE public.guardian_teacher_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guardian_teacher_notes FROM anon;

DROP POLICY IF EXISTS "Access own student or staff guardian notes" ON public.guardian_teacher_notes;
CREATE POLICY "Access own student or staff guardian notes"
  ON public.guardian_teacher_notes
  FOR SELECT
  TO authenticated
  USING (
    public.is_school_admin()
    OR public.is_school_teacher()
    OR public.can_access_student(student_id)
  );

DROP POLICY IF EXISTS "Teachers and admins insert guardian notes" ON public.guardian_teacher_notes;
CREATE POLICY "Teachers and admins insert guardian notes"
  ON public.guardian_teacher_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (public.is_school_admin() OR public.is_school_teacher())
    AND teacher_user_id = auth.uid()
  );

DROP POLICY IF EXISTS "Admins or author delete guardian notes" ON public.guardian_teacher_notes;
CREATE POLICY "Admins or author delete guardian notes"
  ON public.guardian_teacher_notes
  FOR DELETE
  TO authenticated
  USING (public.is_school_admin() OR teacher_user_id = auth.uid());

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
