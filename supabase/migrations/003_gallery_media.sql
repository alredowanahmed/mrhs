-- ==============================================================================
-- Schema & RLS Policies for School Gallery Media & Hero Configuration
-- ==============================================================================

-- 1. Create gallery_media table with all compliance, rights and hero fields
CREATE TABLE IF NOT EXISTS public.gallery_media (
  image_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_bn TEXT,
  description_en TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'School Campus',
    'Main Building',
    'Classrooms',
    'Laboratories',
    'Library',
    'Playground',
    'Sports',
    'Cultural Events',
    'National Celebrations',
    'Historical Photos'
  )),
  storage_path TEXT NOT NULL,
  source_url TEXT,
  copyright_owner TEXT NOT NULL DEFAULT 'Madanpur Rahmania High School',
  attribution TEXT NOT NULL DEFAULT 'Official Institutional Archive',
  rights_status TEXT NOT NULL DEFAULT 'verified_fair_use' CHECK (rights_status IN (
    'owned_by_school',
    'verified_fair_use',
    'licensed_editorial',
    'public_domain',
    'pending_clearance'
  )),
  consent_status TEXT NOT NULL DEFAULT 'not_applicable' CHECK (consent_status IN (
    'guardian_consent_verified',
    'no_identifiable_minors',
    'crowd_non_identifiable',
    'not_applicable',
    'pending_consent'
  )),
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN (
    'approved',
    'pending_review',
    'rejected'
  )),
  is_published BOOLEAN NOT NULL DEFAULT true,
  is_hero BOOLEAN NOT NULL DEFAULT false,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexing for high speed public queries
CREATE INDEX IF NOT EXISTS idx_gallery_published ON public.gallery_media (is_published, approval_status, uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_category ON public.gallery_media (category);
CREATE INDEX IF NOT EXISTS idx_gallery_is_hero ON public.gallery_media (is_hero);

-- 2. Enable Row Level Security
ALTER TABLE public.gallery_media ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public users can only read published & approved images that have valid consent
CREATE POLICY "Public can view approved and published media"
  ON public.gallery_media FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true 
    AND approval_status = 'approved' 
    AND consent_status != 'pending_consent'
    AND rights_status != 'pending_clearance'
  );

-- Policy 2: School administrators can manage all gallery media
CREATE POLICY "Admins have full access to gallery media"
  ON public.gallery_media FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 3. Seed Verified Approved Institutional Records
INSERT INTO public.gallery_media (
  title_bn,
  title_en,
  description_bn,
  description_en,
  category,
  storage_path,
  source_url,
  copyright_owner,
  attribution,
  rights_status,
  consent_status,
  approval_status,
  is_published,
  is_hero
) VALUES 
(
  'ঐতিহাসিক বিদ্যাপীঠ ভবন ও সবুজ প্রাঙ্গণ',
  'Historic High School Academic Campus Grounds',
  '১৯৩৭ সালে প্রতিষ্ঠিত মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের সুরম্য ৪.৫০ একরের ক্যাম্পাসের একাডেমিক ভবন ও খেলার মাঠ।',
  'The academic complex and expansive ~4.50-acre courtyard of Madanpur Rahmania High School, established in 1937 in Bandar, Narayanganj.',
  'School Campus',
  '/assets/images/school_campus_banner.jpg',
  'https://maps.app.goo.gl/G63D7mgewmSemDea6',
  'Madanpur Rahmania High School',
  'Institutional Archive & Google Maps Verified Landmark Listing (Geo: 23.69225 N, 90.54703 E)',
  'owned_by_school',
  'no_identifiable_minors',
  'approved',
  true,
  true
),
(
  'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় অফিশিয়াল মনোগ্রাম ও প্রতীক',
  'Official Institutional Crest & Emblem',
  'সবুজ বলয় ও আলোকবর্তিকা খচিত মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের ঐতিহ্যের স্মারক মনোগ্রাম।',
  'The verified emblem featuring green concentric rings and central torch of enlightenment, established 1937 AD.',
  'Historical Photos',
  '/assets/aistudio/madanpur_rahmania_high_school_logo_transparent.png',
  'https://upload.wikimedia.org/wikipedia/bn/e/e2/%E0%A6%AE%E0%A6%A6%E0%A6%A8%E0%A6%AA%E0%A7%81%E0%A6%B0_%E0%A6%B0%E0%A6%B9%E0%A6%AE%E0%A6%BE%E0%A6%A8%E0%A6%BF%E0%A6%AF%E0%A6%BC%E0%A6%BE_%E0%A6%89%E0%A6%9A%E0%A7%8D%E0%A6%9A_%E0%A6%AC%E0%A6%BF%E0%A6%A6%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B2%E0%A6%AF%E0%A6%BC.png',
  'Madanpur Rahmania High School',
  'Wikimedia Commons (Raiyan Al Abir 01) / Institutional Public Identification',
  'verified_fair_use',
  'not_applicable',
  'approved',
  true,
  false
),
(
  'বিদ্যালয় প্রাঙ্গণ ও খেলার মাঠের উন্মুক্ত দৃশ্য',
  'School Open Sports Ground & Campus Corridor',
  'মদনপুর ইউনিয়ন ও ঢাকা-চট্টগ্রাম মহাসড়ক সংলগ্ন উন্মুক্ত ক্রীড়াঙ্গন ও প্রবেশপথ।',
  'Expansive open playground adjacent to Dhaka-Chittagong corridor hosting seasonal sports and daily athletics.',
  'Playground',
  '/assets/images/school_campus_banner.jpg',
  'https://maps.app.goo.gl/NN9viU6ce78harA29',
  'OpenStreetMap / Institutional Coordinates',
  'OpenStreetMap / Mapcarta node 6165175451 / Google Maps Reference Link',
  'verified_fair_use',
  'crowd_non_identifiable',
  'approved',
  true,
  false
);
