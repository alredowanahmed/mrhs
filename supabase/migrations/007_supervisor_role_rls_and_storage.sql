-- ==============================================================================
-- Migration 007: Supervisor Role, Full CMS RLS Policies, Student Photo & Storage
-- Madanpur Rahmania High School (EIIN: 112380)
-- ==============================================================================

-- 1. Support 'supervisor' role in public.user_roles
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('super_admin', 'admin', 'supervisor', 'editor'));

-- 2. Update helper function so super_admin, admin, supervisor, and editor all have full CMS access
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

  -- Optional server-signed JWT app_metadata role fallback
  IF (auth.jwt() -> 'app_metadata' ->> 'role') IN ('super_admin', 'admin', 'supervisor', 'editor') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- 3. Allow authenticated users to check their own role in user_roles
DROP POLICY IF EXISTS "Admins can view user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own role or admins view all" ON public.user_roles;
CREATE POLICY "Users can view own role or admins view all"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_school_admin());

-- 4. Ensure student_admissions supports student_photo_url
ALTER TABLE public.student_admissions
  ADD COLUMN IF NOT EXISTS student_photo_url TEXT;

-- Ensure student_admissions RLS allows public submit/lookup and full admin/supervisor CRUD
DROP POLICY IF EXISTS "Public applicants can submit online admission applications" ON public.student_admissions;
CREATE POLICY "Public applicants can submit online admission applications"
  ON public.student_admissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Applicants can lookup admission application by application_no" ON public.student_admissions;
CREATE POLICY "Applicants can lookup admission application by application_no"
  ON public.student_admissions FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "School administrators can view and manage all student admissions" ON public.student_admissions;
CREATE POLICY "School administrators can view and manage all student admissions"
  ON public.student_admissions FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 5. Tighten teachers RLS to verified CMS roles (admin & supervisor)
DROP POLICY IF EXISTS "Allow public read access to active teachers" ON public.teachers;
CREATE POLICY "Allow public read access to active teachers"
  ON public.teachers
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND COALESCE(is_published, true) = true);

DROP POLICY IF EXISTS "Allow authenticated full access to teachers" ON public.teachers;
DROP POLICY IF EXISTS "CMS admins and supervisors can manage teachers" ON public.teachers;
CREATE POLICY "CMS admins and supervisors can manage teachers"
  ON public.teachers
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 6. Tighten gallery_media RLS so anon cannot mutate/delete, while Admins & Supervisors have full CRUD
DROP POLICY IF EXISTS "Allow full management on gallery_media" ON public.gallery_media;
DROP POLICY IF EXISTS "Admins have full access to gallery media" ON public.gallery_media;
DROP POLICY IF EXISTS "Public can view approved and published media" ON public.gallery_media;
DROP POLICY IF EXISTS "Public can view published gallery media" ON public.gallery_media;
DROP POLICY IF EXISTS "CMS admins and supervisors can manage gallery_media" ON public.gallery_media;

CREATE POLICY "Public can view published gallery media"
  ON public.gallery_media
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true AND approval_status = 'approved');

CREATE POLICY "CMS admins and supervisors can manage gallery_media"
  ON public.gallery_media
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 7. Ensure contact_messages allows full CMS CRUD (including DELETE) only for Admins & Supervisors
DROP POLICY IF EXISTS "Allow public to insert contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public can insert contact messages" ON public.contact_messages;
CREATE POLICY "Public can insert contact messages"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated users full access to contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Only admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Only admins can update contact message status" ON public.contact_messages;
DROP POLICY IF EXISTS "CMS admins and supervisors can manage contact messages" ON public.contact_messages;
CREATE POLICY "CMS admins and supervisors can manage contact messages"
  ON public.contact_messages
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 8. Ensure Storage bucket 'gallery' exists, is public for reads, and enforces role-based uploads/deletes
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gallery',
  'gallery',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "Public read access for gallery bucket" ON storage.objects;
CREATE POLICY "Public read access for gallery bucket"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS "CMS admins and supervisors full storage access for gallery" ON storage.objects;
CREATE POLICY "CMS admins and supervisors full storage access for gallery"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'gallery' AND public.is_school_admin())
  WITH CHECK (bucket_id = 'gallery' AND public.is_school_admin());

DROP POLICY IF EXISTS "Public applicants can upload admission student photos" ON storage.objects;
CREATE POLICY "Public applicants can upload admission student photos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'gallery' AND name LIKE 'admissions/%');

-- 9. Ensure Supabase Realtime publication covers all CMS tables
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notices; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gallery_media; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.public_downloads; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.student_admissions; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.teachers; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.contact_messages; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.news_articles; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.events; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
