-- ==============================================================================
-- Migration 017: Shifts & Boys/Girls Sections, Fee Frequencies, and Upay/Rocket
-- Safe, incremental & idempotent; preserves all existing records and tables.
-- ==============================================================================

-- 1. Extend public.class_sections with Shift (Morning/Day/Combined) & Gender Group (Boys/Girls/Combined)
ALTER TABLE public.class_sections
  ADD COLUMN IF NOT EXISTS shift TEXT NOT NULL DEFAULT 'day',
  ADD COLUMN IF NOT EXISTS gender_group TEXT NOT NULL DEFAULT 'combined';

DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.class_sections'::regclass
      AND contype = 'c'
      AND (
        pg_get_constraintdef(oid) ILIKE '%shift%'
        OR pg_get_constraintdef(oid) ILIKE '%gender_group%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.class_sections DROP CONSTRAINT IF EXISTS %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.class_sections
  ADD CONSTRAINT class_sections_shift_check CHECK (shift IN ('morning', 'day', 'combined')),
  ADD CONSTRAINT class_sections_gender_group_check CHECK (gender_group IN ('boys', 'girls', 'combined'));

-- Replace legacy unique constraint so the same class can have Morning/Day shifts and Boys/Girls sections
ALTER TABLE public.class_sections
  DROP CONSTRAINT IF EXISTS unique_class_section;

ALTER TABLE public.class_sections
  ADD CONSTRAINT unique_class_section UNIQUE (class_id, shift, gender_group, name_en, stream);

-- 2. Extend public.fee_structures frequency CHECK to support 'per_exam' alongside one_time/monthly/annual
DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.fee_structures'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%frequency%'
  LOOP
    EXECUTE format('ALTER TABLE public.fee_structures DROP CONSTRAINT IF EXISTS %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.fee_structures
  ADD CONSTRAINT fee_structures_frequency_check CHECK (frequency IN ('one_time', 'monthly', 'annual', 'per_exam'));

-- 3. Add Upay & Rocket merchant/personal/agent numbers to public.school_settings
ALTER TABLE public.school_settings
  ADD COLUMN IF NOT EXISTS upay_number TEXT,
  ADD COLUMN IF NOT EXISTS upay_account_type TEXT NOT NULL DEFAULT 'merchant',
  ADD COLUMN IF NOT EXISTS rocket_number TEXT,
  ADD COLUMN IF NOT EXISTS rocket_account_type TEXT NOT NULL DEFAULT 'merchant';

DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.school_settings'::regclass
      AND contype = 'c'
      AND (
        pg_get_constraintdef(oid) ILIKE '%upay_account_type%'
        OR pg_get_constraintdef(oid) ILIKE '%rocket_account_type%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.school_settings DROP CONSTRAINT IF EXISTS %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.school_settings
  ADD CONSTRAINT school_settings_upay_account_type_check CHECK (upay_account_type IN ('merchant', 'personal', 'agent')),
  ADD CONSTRAINT school_settings_rocket_account_type_check CHECK (rocket_account_type IN ('merchant', 'personal', 'agent'));

-- 4. Expand gateway CHECK constraints on public.admission_payments and public.payment_transactions
DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.admission_payments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%gateway%'
  LOOP
    EXECUTE format('ALTER TABLE public.admission_payments DROP CONSTRAINT IF EXISTS %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.admission_payments
  ADD CONSTRAINT admission_payments_gateway_check
  CHECK (gateway IN ('bkash', 'nagad', 'upay', 'rocket', 'sslcommerz', 'shurjopay', 'manual'));

DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.payment_transactions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%gateway%'
  LOOP
    EXECUTE format('ALTER TABLE public.payment_transactions DROP CONSTRAINT IF EXISTS %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_gateway_check
  CHECK (gateway IN ('sslcommerz', 'bkash', 'nagad', 'upay', 'rocket', 'shurjopay', 'bank_counter'));

-- 5. Refresh guard_public_admission_insert() trigger to allow Upay & Rocket alongside bKash & Nagad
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

  IF v_method IN ('bkash', 'nagad', 'upay', 'rocket') AND length(v_clean_trx) >= 4 THEN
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
