-- ==============================================================================
-- Migration 024: BanglaQR (Dynamic EMVCo & Static QR) Payment Option
-- Safe, additive & idempotent; preserves all existing tables and payment flows.
-- ==============================================================================

-- 1. Extend school_settings with optional BanglaQR merchant configuration
ALTER TABLE public.school_settings
  ADD COLUMN IF NOT EXISTS banglaqr_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS banglaqr_merchant_name TEXT,
  ADD COLUMN IF NOT EXISTS banglaqr_bank_name TEXT,
  ADD COLUMN IF NOT EXISTS banglaqr_payload TEXT,
  ADD COLUMN IF NOT EXISTS banglaqr_image_url TEXT;

-- 2. Allow 'banglaqr' gateway in payment_transactions and admission_payments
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
  CHECK (gateway IN ('sslcommerz', 'bkash', 'nagad', 'upay', 'rocket', 'banglaqr', 'shurjopay', 'bank_counter'));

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
  CHECK (gateway IN ('bkash', 'nagad', 'upay', 'rocket', 'banglaqr', 'sslcommerz', 'shurjopay', 'manual'));

NOTIFY pgrst, 'reload schema';
