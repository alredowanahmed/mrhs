-- ==============================================================================
-- Migration 016: Admission MFS Payment Settings (bKash / Nagad) & Verification
-- Safe, incremental & idempotent; preserves all existing records and tables.
-- ==============================================================================

-- 1. Extend public.school_settings with official admission fee & bKash / Nagad details
ALTER TABLE public.school_settings
  ADD COLUMN IF NOT EXISTS admission_fee_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS admission_fee_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (admission_fee_amount >= 0),
  ADD COLUMN IF NOT EXISTS bkash_number TEXT,
  ADD COLUMN IF NOT EXISTS bkash_account_type TEXT NOT NULL DEFAULT 'merchant'
    CHECK (bkash_account_type IN ('merchant', 'personal', 'agent')),
  ADD COLUMN IF NOT EXISTS nagad_number TEXT,
  ADD COLUMN IF NOT EXISTS nagad_account_type TEXT NOT NULL DEFAULT 'merchant'
    CHECK (nagad_account_type IN ('merchant', 'personal', 'agent')),
  ADD COLUMN IF NOT EXISTS payment_instructions_bn TEXT;

-- 2. Extend public.student_admissions with sender mobile number for MFS verification
ALTER TABLE public.student_admissions
  ADD COLUMN IF NOT EXISTS payment_sender_number TEXT;

-- Prevent duplicate reuse of the same bKash/Nagad Transaction ID on active/paid applications
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_admission_mfs_trx_id
  ON public.student_admissions (lower(coalesce(payment_method, '')), upper(trim(transaction_id)))
  WHERE transaction_id IS NOT NULL
    AND length(trim(transaction_id)) >= 4
    AND payment_status IN ('pending', 'paid');

-- 3. Trigger Guard: Public / anonymous inserts CANNOT spoof 'paid', 'approved', or 'enrolled'
CREATE OR REPLACE FUNCTION public.guard_public_admission_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fee_enabled BOOLEAN := false;
  v_fee_amount NUMERIC(10, 2) := 0;
  v_clean_trx TEXT := upper(trim(coalesce(NEW.transaction_id, '')));
  v_clean_sender TEXT := regexp_replace(trim(coalesce(NEW.payment_sender_number, '')), '[\s-]+', '', 'g');
  v_method TEXT := lower(trim(coalesce(NEW.payment_method, '')));
BEGIN
  -- Trusted server service role or authenticated school admins keep full control
  IF auth.role() = 'service_role' OR public.is_school_admin() THEN
    RETURN NEW;
  END IF;

  -- Lock initial workflow fields for public applicants
  NEW.status := 'submitted';
  NEW.reviewed_by := NULL;
  NEW.paid_at := NULL;

  SELECT
    coalesce(admission_fee_enabled, false),
    coalesce(admission_fee_amount, 0)
  INTO v_fee_enabled, v_fee_amount
  FROM public.school_settings
  LIMIT 1;

  IF v_method IN ('bkash', 'nagad') AND length(v_clean_trx) >= 4 THEN
    -- Online MFS TrxID submitted: MUST remain 'pending' until Admin verifies statement
    NEW.payment_status := 'pending';
    NEW.payment_method := v_method;
    NEW.transaction_id := v_clean_trx;
    NEW.payment_sender_number := nullif(v_clean_sender, '');
    NEW.payment_amount := CASE WHEN v_fee_enabled AND v_fee_amount > 0 THEN v_fee_amount ELSE 0 END;
  ELSE
    -- Pay at school office later (no online TrxID submitted)
    NEW.payment_status := 'unpaid';
    NEW.payment_method := CASE WHEN v_method = 'school_office' THEN 'school_office' ELSE NULL END;
    NEW.transaction_id := NULL;
    NEW.payment_sender_number := NULL;
    NEW.payment_amount := CASE WHEN v_fee_enabled AND v_fee_amount > 0 THEN v_fee_amount ELSE 0 END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_public_admission_insert ON public.student_admissions;
CREATE TRIGGER trg_guard_public_admission_insert
  BEFORE INSERT ON public.student_admissions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_public_admission_insert();

-- 4. Refresh safe public lookup RPC so status search & printed receipt show MFS TrxID & verification status
DROP FUNCTION IF EXISTS public.lookup_admission_status(TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.lookup_admission_status(
  p_application_no TEXT,
  p_phone_or_birth_reg TEXT
)
RETURNS TABLE (
  application_no TEXT,
  academic_year INT,
  student_name_bn TEXT,
  student_name_en TEXT,
  applying_for_class TEXT,
  desired_stream TEXT,
  gender TEXT,
  date_of_birth DATE,
  father_name TEXT,
  mother_name TEXT,
  guardian_name TEXT,
  guardian_phone TEXT,
  student_photo_url TEXT,
  status TEXT,
  payment_status TEXT,
  payment_amount NUMERIC,
  payment_method TEXT,
  transaction_id TEXT,
  payment_sender_number TEXT,
  paid_at TIMESTAMPTZ,
  review_notes TEXT,
  submission_date TIMESTAMPTZ,
  enrolled_student_code TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_app TEXT := upper(trim(coalesce(p_application_no, '')));
  v_clean_verify TEXT := regexp_replace(trim(coalesce(p_phone_or_birth_reg, '')), '[\s-]+', '', 'g');
BEGIN
  IF length(v_clean_app) < 4 OR length(v_clean_verify) < 6 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    sa.application_no,
    sa.academic_year,
    sa.student_name_bn,
    sa.student_name_en,
    sa.applying_for_class,
    sa.desired_stream,
    sa.gender,
    sa.date_of_birth,
    sa.father_name,
    sa.mother_name,
    sa.guardian_name,
    sa.guardian_phone,
    sa.student_photo_url,
    sa.status,
    sa.payment_status,
    sa.payment_amount,
    sa.payment_method,
    sa.transaction_id,
    sa.payment_sender_number,
    sa.paid_at,
    sa.review_notes,
    sa.submission_date,
    st.student_code AS enrolled_student_code
  FROM public.student_admissions sa
  LEFT JOIN public.students st ON st.id = sa.student_id OR st.admission_id = sa.id
  WHERE upper(sa.application_no) = v_clean_app
    AND (
      regexp_replace(coalesce(sa.guardian_phone, ''), '[\s-]+', '', 'g') = v_clean_verify
      OR regexp_replace(coalesce(sa.birth_registration_no, ''), '[\s-]+', '', 'g') = v_clean_verify
    )
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_admission_status(TEXT, TEXT) TO anon, authenticated;
