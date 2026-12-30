-- ==============================================================================
-- Migration 023: Direct MFS (bKash / Nagad / Upay / Rocket) SMS Auto-Verification
-- Zero PHP/cPanel required — works directly with Next.js + Supabase + Android SMS Forwarder.
-- Safe, incremental & idempotent; preserves all existing tables and records.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.incoming_mfs_sms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('bkash', 'nagad', 'upay', 'rocket', 'unknown')),
  sms_sender TEXT,
  trx_id TEXT,
  amount NUMERIC(10, 2) CHECK (amount IS NULL OR amount >= 0),
  sender_phone TEXT,
  raw_message TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  match_status TEXT NOT NULL DEFAULT 'unmatched'
    CHECK (match_status IN ('unmatched', 'matched_admission', 'matched_invoice', 'duplicate', 'ignored')),
  matched_entity_type TEXT,
  matched_entity_id UUID,
  matched_at TIMESTAMPTZ,
  source_ip TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Prevent replay/duplicate processing of the same TrxID from the same MFS provider
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_incoming_mfs_sms_provider_trx
  ON public.incoming_mfs_sms (provider, upper(trx_id))
  WHERE trx_id IS NOT NULL AND provider <> 'unknown';

CREATE INDEX IF NOT EXISTS idx_incoming_mfs_sms_status_created
  ON public.incoming_mfs_sms (match_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_incoming_mfs_sms_trx_lookup
  ON public.incoming_mfs_sms (upper(trx_id))
  WHERE trx_id IS NOT NULL;

ALTER TABLE public.incoming_mfs_sms ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.incoming_mfs_sms FROM anon;
REVOKE ALL ON TABLE public.incoming_mfs_sms FROM authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.incoming_mfs_sms TO authenticated;

DROP POLICY IF EXISTS "Admins can view incoming MFS SMS logs" ON public.incoming_mfs_sms;
CREATE POLICY "Admins can view incoming MFS SMS logs"
  ON public.incoming_mfs_sms
  FOR SELECT
  TO authenticated
  USING (public.is_school_admin());

DROP POLICY IF EXISTS "Admins can update incoming MFS SMS logs" ON public.incoming_mfs_sms;
CREATE POLICY "Admins can update incoming MFS SMS logs"
  ON public.incoming_mfs_sms
  FOR UPDATE
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());

DROP POLICY IF EXISTS "Admins can delete incoming MFS SMS logs" ON public.incoming_mfs_sms;
CREATE POLICY "Admins can delete incoming MFS SMS logs"
  ON public.incoming_mfs_sms
  FOR DELETE
  TO authenticated
  USING (public.is_school_admin());

NOTIFY pgrst, 'reload schema';
