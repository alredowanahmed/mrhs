import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuditLogInput {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Writes an immutable audit trail entry into public.audit_logs.
 * Non-blocking best-effort on optional errors so primary workflow never deadlocks.
 */
export async function recordAuditLog(
  client: SupabaseClient,
  entry: AuditLogInput
): Promise<void> {
  try {
    await (client.from('audit_logs') as any).insert({
      user_id: entry.userId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId || null,
      metadata: entry.metadata || {},
    });
  } catch (err) {
    console.warn('Audit log write note:', err);
  }
}
