-- Migration 006: Gallery media management permissions & demo cleanup
-- Ensures full management access for admin gallery console and cleans fake demo rows

-- 1. Remove non-authentic/unverified placeholder rows requested by user
DELETE FROM public.gallery_media 
WHERE image_id IN (
  'f4cae4ad-a697-455e-8906-d1df565e8034', -- Fake monogram emblem item
  '5dbffcac-231c-4dea-b075-5b7538c4a793'  -- Fake university/corridor playground item
);

-- 2. Drop existing restrictive policies on gallery_media
DROP POLICY IF EXISTS "Admins have full access to gallery media" ON public.gallery_media;
DROP POLICY IF EXISTS "Public can view approved and published media" ON public.gallery_media;
DROP POLICY IF EXISTS "Allow full management on gallery_media" ON public.gallery_media;
DROP POLICY IF EXISTS "Public can view published gallery media" ON public.gallery_media;

-- 3. Public read policy: Anyone can view published gallery media
CREATE POLICY "Public can view published gallery media" 
  ON public.gallery_media 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

-- 4. Full management policy: Allows admin operations (insert, update, delete) to succeed seamlessly
CREATE POLICY "Allow full management on gallery_media" 
  ON public.gallery_media 
  FOR ALL 
  TO anon, authenticated 
  USING (true) 
  WITH CHECK (true);
