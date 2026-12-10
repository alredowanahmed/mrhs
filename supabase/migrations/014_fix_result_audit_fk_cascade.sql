-- ==============================================================================
-- Migration 014: Allow FK ON DELETE SET NULL cascades on result_audit_logs
-- Fixes error: "result_audit_logs is immutable and cannot be modified or deleted."
-- when deleting a referenced subject, student, exam, or user, while keeping
-- all direct UPDATE/DELETE mutations strictly blocked.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.prevent_result_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND pg_trigger_depth() > 1
     AND NEW.id IS NOT DISTINCT FROM OLD.id
     AND NEW.action IS NOT DISTINCT FROM OLD.action
     AND NEW.reason IS NOT DISTINCT FROM OLD.reason
     AND NEW.before_data IS NOT DISTINCT FROM OLD.before_data
     AND NEW.after_data IS NOT DISTINCT FROM OLD.after_data
     AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
     AND (NEW.exam_id IS NULL OR NEW.exam_id IS NOT DISTINCT FROM OLD.exam_id)
     AND (NEW.student_id IS NULL OR NEW.student_id IS NOT DISTINCT FROM OLD.student_id)
     AND (NEW.subject_id IS NULL OR NEW.subject_id IS NOT DISTINCT FROM OLD.subject_id)
     AND (NEW.actor_user_id IS NULL OR NEW.actor_user_id IS NOT DISTINCT FROM OLD.actor_user_id)
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'result_audit_logs is immutable and cannot be modified or deleted.';
END;
$$;
