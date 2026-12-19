-- ==============================================================================
-- Migration 021: Fix Public Teachers Read & Reload PostgREST Schema Cache
-- Safe, incremental & idempotent.
-- Ensures public website visitors can view published active teacher profiles
-- while keeping phone, mobile_number, email, and user_id strictly hidden from
-- unauthenticated `anon` reads (preserving Finding F-02 remediation).
-- ==============================================================================

-- 1. Ensure anon can access public schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Re-ensure RLS policy for reading active/published teachers exists
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to active teachers" ON public.teachers;
CREATE POLICY "Allow public read access to active teachers"
  ON public.teachers
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND COALESCE(is_published, true) = true);

-- 3. Re-grant strictly non-PII columns on public.teachers to anon
--    (Keeps phone, mobile_number, email, and user_id blocked from direct anon reads.)
DO $$
DECLARE
  v_public_cols TEXT;
BEGIN
  IF to_regclass('public.teachers') IS NOT NULL THEN
    REVOKE ALL ON public.teachers FROM anon;

    SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
    INTO v_public_cols
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'teachers'
      AND column_name = ANY (ARRAY[
        'id',
        'name_bn',
        'name_en',
        'designation_bn',
        'designation_en',
        'department',
        'qualification_bn',
        'qualification_en',
        'photo_url',
        'display_order',
        'is_active',
        'created_at',
        'updated_at',
        'serial_number',
        'subject',
        'bio',
        'is_published',
        'needs_verification'
      ]);

    IF v_public_cols IS NOT NULL THEN
      EXECUTE format('GRANT SELECT (%s) ON public.teachers TO anon', v_public_cols);
    END IF;
  END IF;
END $$;

-- 4. Force PostgREST to reload schema and permission cache immediately
NOTIFY pgrst, 'reload schema';
