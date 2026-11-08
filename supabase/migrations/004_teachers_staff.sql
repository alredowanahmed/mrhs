-- Migration: 004_teachers_staff.sql
-- Description: Create teachers & staff management table with RLS and realtime support

CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  designation_bn TEXT NOT NULL,
  designation_en TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'General',
  qualification_bn TEXT,
  qualification_en TEXT,
  photo_url TEXT,
  phone TEXT,
  email TEXT,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

-- Allow public read access to active teachers
DROP POLICY IF EXISTS "Allow public read access to active teachers" ON public.teachers;
CREATE POLICY "Allow public read access to active teachers"
  ON public.teachers
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Allow authenticated users / full management
DROP POLICY IF EXISTS "Allow authenticated full access to teachers" ON public.teachers;
CREATE POLICY "Allow authenticated full access to teachers"
  ON public.teachers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow anon to insert contact messages safely
DROP POLICY IF EXISTS "Allow public to insert contact messages" ON public.contact_messages;
CREATE POLICY "Allow public to insert contact messages"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow authenticated users full access to contact messages
DROP POLICY IF EXISTS "Allow authenticated users full access to contact messages" ON public.contact_messages;
CREATE POLICY "Allow authenticated users full access to contact messages"
  ON public.contact_messages
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add to supabase_realtime publication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.teachers;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.news_articles;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.contact_messages;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
END $$;

ALTER TABLE public.teachers REPLICA IDENTITY FULL;
