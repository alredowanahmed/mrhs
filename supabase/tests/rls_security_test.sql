-- ==============================================================================
-- RLS Security Verification Tests for Madanpur Rahmania High School
-- EIIN: 112380 | Bandar, Narayanganj
-- Run in Supabase SQL Editor or pgTAP test runner
-- ==============================================================================

BEGIN;

-- 1. Test Notice Visibility
-- Expectation: Anonymous user queries only status='published' notices.
DO $$
DECLARE
  v_count INT;
BEGIN
  -- Simulate anonymous user
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM public.notices WHERE status = 'draft';
  IF v_count > 0 THEN
    RAISE EXCEPTION 'TEST FAILED: Anon user was able to query draft notices!';
  ELSE
    RAISE NOTICE 'TEST PASSED (TST-01): Draft notices are shielded from anon users.';
  END IF;
END $$;

-- 2. Test Notice Mutation Block for Anon
DO $$
BEGIN
  SET LOCAL ROLE anon;
  BEGIN
    INSERT INTO public.notices (title_bn, title_en, content_bn, content_en, category)
    VALUES ('টেস্ট', 'Test', 'বিবরণ', 'Description', 'academic');
    RAISE EXCEPTION 'TEST FAILED: Anon user was permitted to INSERT into notices!';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'TEST PASSED (TST-02): Anon insertion was blocked by RLS.';
  END;
END $$;

-- 3. Test Contact Form Insertion by Anonymous User
DO $$
BEGIN
  SET LOCAL ROLE anon;
  INSERT INTO public.contact_messages (sender_name, sender_email, subject, message)
  VALUES ('Test Guardian', 'guardian@example.com', 'Admission Query', 'What is class 6 fee?');
  RAISE NOTICE 'TEST PASSED (TST-03): Anonymous user successfully submitted contact inquiry.';
END $$;

-- 4. Test Contact Form Reading Shield for Anonymous User
DO $$
DECLARE
  v_count INT;
BEGIN
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM public.contact_messages;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'TEST FAILED: Anonymous user was able to read contact inquiries!';
  ELSE
    RAISE NOTICE 'TEST PASSED (TST-04): Contact inquiries table is strictly private from anon.';
  END IF;
END $$;

ROLLBACK;
