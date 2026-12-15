-- ==============================================================================
-- Migration 019: Enforce SECURITY INVOKER on Compatibility Views
-- Resolves Supabase Security Advisor CRITICAL "Security Definer View" alerts
-- for public.classes, public.sections, public.admission_applications, and public.results.
-- ==============================================================================

-- Switch all 4 relational views from owner/definer permissions to invoker permissions
-- so PostgreSQL strictly enforces the querying user's RLS policies and table grants.
ALTER VIEW IF EXISTS public.classes SET (security_invoker = true);
ALTER VIEW IF EXISTS public.sections SET (security_invoker = true);
ALTER VIEW IF EXISTS public.admission_applications SET (security_invoker = true);
ALTER VIEW IF EXISTS public.results SET (security_invoker = true);

-- Explicitly prevent anonymous PostgREST reads on PII-bearing admission & result views
-- (Public tracking/result search uses dedicated server-side APIs & verified RPCs.)
DO $$
BEGIN
  IF to_regclass('public.admission_applications') IS NOT NULL THEN
    REVOKE ALL ON public.admission_applications FROM anon;
    GRANT SELECT ON public.admission_applications TO authenticated;
  END IF;

  IF to_regclass('public.results') IS NOT NULL THEN
    REVOKE ALL ON public.results FROM anon;
    GRANT SELECT ON public.results TO authenticated;
  END IF;
END $$;
