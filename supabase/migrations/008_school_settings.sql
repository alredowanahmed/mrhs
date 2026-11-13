-- ==============================================================================
-- Migration 008: Institutional Settings Table for Dynamic Header & Contact Info
-- Madanpur Rahmania High School (EIIN: 112380)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.school_settings (
  id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000001'::uuid,
  school_name_bn TEXT NOT NULL,
  school_name_en TEXT NOT NULL,
  eiin TEXT,
  exam_center_code TEXT,
  exam_center_name_bn TEXT,
  exam_center_name_en TEXT,
  established_year TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  address_bn TEXT,
  address_en TEXT,
  logo_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Enable Row Level Security
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;

-- Public read access for header & institutional metadata
DROP POLICY IF EXISTS "Public can view school settings" ON public.school_settings;
CREATE POLICY "Public can view school settings"
  ON public.school_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Full CMS management for Admins & Supervisors
DROP POLICY IF EXISTS "CMS admins and supervisors can manage school settings" ON public.school_settings;
CREATE POLICY "CMS admins and supervisors can manage school settings"
  ON public.school_settings
  FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- Add to Supabase Realtime publication
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.school_settings; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

ALTER TABLE public.school_settings REPLICA IDENTITY FULL;

-- Seed initial verified institutional record if table is empty
INSERT INTO public.school_settings (
  id,
  school_name_bn,
  school_name_en,
  eiin,
  exam_center_code,
  exam_center_name_bn,
  exam_center_name_en,
  established_year,
  contact_phone,
  contact_email,
  address_bn,
  address_en,
  logo_url
)
SELECT
  '00000000-0000-0000-0000-000000000001'::uuid,
  'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
  'Madanpur Rahmania High School',
  '112380',
  '848',
  'বন্দর',
  'Bandar',
  '1937',
  '01855-908201',
  'mrhs1123800@gmail.com',
  'মদনপুর বাসস্ট্যান্ড সংলগ্ন, ঢাকা-চট্টগ্রাম মহাসড়ক, বন্দর, নারায়ণগঞ্জ - ১৪১১',
  'Adjacent to Madanpur Bus Stand, Dhaka-Chittagong Highway, Bandar, Narayanganj - 1411',
  '/assets/aistudio/madanpur_rahmania_high_school_logo_transparent.png'
WHERE NOT EXISTS (SELECT 1 FROM public.school_settings);
