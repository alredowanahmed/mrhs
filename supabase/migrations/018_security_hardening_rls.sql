-- ==============================================================================
-- Migration 018: Pre-Launch Security Hardening (RLS, Storage & Input Guards)
-- Safe, incremental & idempotent; preserves all existing records and workflows.
-- ==============================================================================

-- 1. Ensure legacy blanket anonymous SELECT policy on student_admissions is removed
DROP POLICY IF EXISTS "Applicants can lookup admission application by application_no"
  ON public.student_admissions;

-- Ensure public admission inserts are bounded by basic field validation even if called directly
DROP POLICY IF EXISTS "Public applicants can submit online admission applications"
  ON public.student_admissions;
CREATE POLICY "Public applicants can submit online admission applications"
  ON public.student_admissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(coalesce(application_no, ''))) >= 6
    AND length(trim(coalesce(student_name_en, ''))) >= 2
    AND length(trim(coalesce(guardian_phone, ''))) >= 10
    AND length(trim(coalesce(birth_registration_no, ''))) >= 10
  );

-- 2. Tighten public contact_messages INSERT policy against blank/oversized spam payloads
DROP POLICY IF EXISTS "Public can insert contact messages" ON public.contact_messages;
CREATE POLICY "Public can insert contact messages"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(coalesce(sender_name, ''))) BETWEEN 2 AND 150
    AND length(trim(coalesce(sender_email, ''))) BETWEEN 5 AND 150
    AND sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND length(trim(coalesce(subject, ''))) BETWEEN 2 AND 250
    AND length(trim(coalesce(message, ''))) BETWEEN 5 AND 4000
    AND status = 'unread'
  );

-- 3. Restrict 'documents' storage bucket so students cannot read other students' files in student-docs/
DROP POLICY IF EXISTS "Authenticated read student docs" ON storage.objects;
CREATE POLICY "Authenticated read student docs"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (
      name LIKE 'notices/%'
      OR name LIKE 'downloads/%'
      OR name LIKE 'homework/%'
      OR public.is_school_teacher()
    )
  );

-- 4. Disallow SVG XSS uploads on public buckets at the Supabase Storage config level
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'gallery';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]
WHERE id IN ('documents', 'private-student-docs');
