-- ==============================================================================
-- Upgrade student_admissions for Simple Online Admission Form & Payment Readiness
-- ==============================================================================

-- 1. Relax strict NOT NULL constraints on optional legacy fields
ALTER TABLE public.student_admissions
  ALTER COLUMN father_name DROP NOT NULL,
  ALTER COLUMN mother_name DROP NOT NULL,
  ALTER COLUMN present_address DROP NOT NULL;

-- 2. Add simplified guardian field, academic year, and future payment tracking fields
ALTER TABLE public.student_admissions
  ADD COLUMN IF NOT EXISTS guardian_name TEXT,
  ADD COLUMN IF NOT EXISTS academic_year INTEGER NOT NULL DEFAULT 2026,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  ADD COLUMN IF NOT EXISTS payment_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

-- 3. Backfill guardian_name from father_name for existing rows
UPDATE public.student_admissions
SET guardian_name = COALESCE(NULLIF(trim(guardian_name), ''), father_name)
WHERE guardian_name IS NULL;

-- 4. Helpful indexes for duplicate birth-reg checks and payment status filtering
CREATE INDEX IF NOT EXISTS idx_admissions_year_birth_reg
  ON public.student_admissions (academic_year, birth_registration_no);

CREATE INDEX IF NOT EXISTS idx_admissions_payment_status
  ON public.student_admissions (payment_status, submission_date DESC);

-- 5. Future Payment Audit Ledger Table (for bKash / Nagad / SSLCommerz IPN logs)
CREATE TABLE IF NOT EXISTS public.admission_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_id UUID NOT NULL REFERENCES public.student_admissions(id) ON DELETE CASCADE,
  application_no TEXT NOT NULL,
  gateway TEXT NOT NULL CHECK (gateway IN ('bkash', 'nagad', 'sslcommerz', 'shurjopay', 'manual')),
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BDT',
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'pending', 'paid', 'failed', 'cancelled', 'refunded')),
  tran_id TEXT NOT NULL UNIQUE,
  val_id TEXT,
  gateway_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admission_payments_app_no ON public.admission_payments (application_no);
CREATE INDEX IF NOT EXISTS idx_admission_payments_tran_id ON public.admission_payments (tran_id);

ALTER TABLE public.admission_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins can manage all admission payments" ON public.admission_payments;
CREATE POLICY "School admins can manage all admission payments"
  ON public.admission_payments FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

-- 6. Ensure public applicants can upload student passport photos into gallery/admissions/
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gallery',
  'gallery',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "Public applicants can upload admission student photos" ON storage.objects;
CREATE POLICY "Public applicants can upload admission student photos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'gallery' AND name LIKE 'admissions/%');
