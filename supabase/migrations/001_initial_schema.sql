-- ==============================================================================
-- Initial Schema & RLS Policies for Madanpur Rahmania High School
-- EIIN: 112380 | Bandar, Narayanganj | Established: 1937
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USER PROFILES & ROLES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  designation TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_user_role UNIQUE (user_id, role)
);

-- Helper security function to verify administrative privileges
CREATE OR REPLACE FUNCTION public.is_school_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'editor')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. NOTICES & CIRCULARS
CREATE TABLE IF NOT EXISTS public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  content_bn TEXT NOT NULL,
  content_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('academic', 'exam', 'admission', 'administrative', 'emergency')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  file_url TEXT,
  file_name TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. NEWS & ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS public.news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  summary_bn TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  content_bn TEXT NOT NULL,
  content_en TEXT NOT NULL,
  cover_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. ACADEMIC & INSTITUTIONAL EVENTS
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_bn TEXT,
  description_en TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  location TEXT NOT NULL DEFAULT 'বিদ্যালয় ক্যাম্পাস / School Campus',
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. GALLERY ALBUMS & MEDIA ASSETS
CREATE TABLE IF NOT EXISTS public.gallery_albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_bn TEXT,
  description_en TEXT,
  cover_image_url TEXT,
  event_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID REFERENCES public.gallery_albums(id) ON DELETE CASCADE,
  title_bn TEXT,
  title_en TEXT,
  asset_type TEXT NOT NULL DEFAULT 'image' CHECK (asset_type IN ('image', 'video')),
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. PUBLIC DOWNLOADS & FORMS
CREATE TABLE IF NOT EXISTS public.public_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('syllabus', 'routine', 'admission', 'form', 'calendar', 'general')),
  file_url TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  file_type TEXT NOT NULL DEFAULT 'application/pdf',
  download_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. CONTACT MESSAGES & INQUIRIES
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  sender_phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'responded', 'archived')),
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. INDEXES FOR HIGH-PERFORMANCE QUERYING
CREATE INDEX IF NOT EXISTS idx_notices_status_pinned_date ON public.notices (status, is_pinned DESC, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices (category);
CREATE INDEX IF NOT EXISTS idx_news_status_date ON public.news_articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_start ON public.events (start_date ASC);
CREATE INDEX IF NOT EXISTS idx_media_album_order ON public.media_assets (album_id, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_downloads_category ON public.public_downloads (category);
CREATE INDEX IF NOT EXISTS idx_contact_status ON public.contact_messages (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs (created_at DESC);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) ENFORCEMENT
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. Profiles
CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.is_school_admin());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

-- 2. User Roles
CREATE POLICY "Admins can view user roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.is_school_admin());

-- 3. Notices
CREATE POLICY "Public can view published notices" ON public.notices
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admins can perform all actions on notices" ON public.notices
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 4. News Articles
CREATE POLICY "Public can view published news" ON public.news_articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admins can perform all actions on news" ON public.news_articles
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 5. Events
CREATE POLICY "Public can view events" ON public.events
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage events" ON public.events
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 6. Gallery Albums & Media
CREATE POLICY "Public can view gallery albums" ON public.gallery_albums
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage gallery albums" ON public.gallery_albums
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

CREATE POLICY "Public can view media assets" ON public.media_assets
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage media assets" ON public.media_assets
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 7. Public Downloads
CREATE POLICY "Public can view downloads" ON public.public_downloads
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage downloads" ON public.public_downloads
  FOR ALL TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 8. Contact Messages (Public can INSERT only; only admins can SELECT)
CREATE POLICY "Public can insert contact messages" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Only admins can view contact messages" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (public.is_school_admin());

CREATE POLICY "Only admins can update contact message status" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 9. Audit Logs (Only admins can view; insert via triggers/backend)
CREATE POLICY "Only admins can view audit logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_school_admin());
