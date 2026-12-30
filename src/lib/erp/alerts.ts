import type { SupabaseClient } from '@supabase/supabase-js';

export type AlertEventType =
  | 'absence'
  | 'result_published'
  | 'fee_due'
  | 'homework'
  | 'notice'
  | 'teacher_note'
  | 'general';

export type AlertChannel = 'sms_and_inapp' | 'inapp_only' | 'sms_only';
export type AlertTargetRole = 'all' | 'student' | 'guardian' | 'teacher' | 'admin';

export interface SmsQueueInsert {
  eventType: AlertEventType;
  channel?: AlertChannel;
  recipientPhone?: string | null;
  recipientUserId?: string | null;
  studentId?: string | null;
  targetRole?: AlertTargetRole;
  titleBn: string;
  messageBn: string;
  createdBy?: string | null;
  metadata?: Record<string, any>;
}

export const ALERT_EVENT_LABELS_BN: Record<AlertEventType, string> = {
  absence: 'অনুপস্থিতি অ্যালার্ট',
  result_published: 'ফলাফল প্রকাশিত',
  fee_due: 'বকেয়া ফি রিমাইন্ডার',
  homework: 'বাড়ির কাজ',
  notice: 'জরুরি বিজ্ঞপ্তি',
  teacher_note: 'শিক্ষকের মন্তব্য',
  general: 'সাধারণ অ্যালার্ট',
};

export function normalizeBdPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D+/g, '');
  if (digits.length === 11 && digits.startsWith('01')) return digits;
  if (digits.length === 13 && digits.startsWith('8801')) return digits.slice(2);
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

export function isSmsGatewayConfigured(): boolean {
  const url = process.env.SMS_GATEWAY_WEBHOOK_URL?.trim();
  return Boolean(url && (url.startsWith('https://') || url.startsWith('http://localhost')));
}

/**
 * Resolves deduplicated recipient phone numbers and linked user IDs for a set of students.
 */
export async function resolveStudentContacts(
  db: SupabaseClient,
  studentIds: string[]
): Promise<Map<string, { phones: string[]; userIds: string[]; nameBn: string; studentCode: string }>> {
  const result = new Map<
    string,
    { phones: string[]; userIds: string[]; nameBn: string; studentCode: string }
  >();
  const uniqueIds = Array.from(new Set(studentIds.filter(Boolean)));
  if (uniqueIds.length === 0) return result;

  const [studentsRes, guardiansRes] = await Promise.all([
    (db.from('students') as any)
      .select('id, student_code, full_name_bn, phone, user_id')
      .in('id', uniqueIds),
    (db.from('student_guardians') as any)
      .select('student_id, phone, guardian_user_id')
      .in('student_id', uniqueIds),
  ]);

  const guardiansByStudent = new Map<string, Array<{ phone?: string; guardian_user_id?: string }>>();
  for (const g of guardiansRes.data || []) {
    const list = guardiansByStudent.get(g.student_id) || [];
    list.push(g);
    guardiansByStudent.set(g.student_id, list);
  }

  for (const st of studentsRes.data || []) {
    const phoneSet = new Set<string>();
    const userSet = new Set<string>();

    const stPhone = normalizeBdPhone(st.phone);
    if (stPhone) phoneSet.add(stPhone);
    if (st.user_id) userSet.add(st.user_id);

    for (const g of guardiansByStudent.get(st.id) || []) {
      const gPhone = normalizeBdPhone(g.phone);
      if (gPhone) phoneSet.add(gPhone);
      if (g.guardian_user_id) userSet.add(g.guardian_user_id);
    }

    result.set(st.id, {
      phones: Array.from(phoneSet),
      userIds: Array.from(userSet),
      nameBn: st.full_name_bn || 'শিক্ষার্থী',
      studentCode: st.student_code || '',
    });
  }

  return result;
}

/**
 * Optionally dispatches a single SMS via configured server-side webhook gateway.
 * Returns { sent, error } without ever throwing or fabricating external deliveries.
 */
async function tryDispatchWebhookSms(
  phone: string,
  message: string
): Promise<{ sent: boolean; error?: string }> {
  const endpoint = process.env.SMS_GATEWAY_WEBHOOK_URL?.trim();
  if (!endpoint) return { sent: false };

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.SMS_GATEWAY_API_KEY?.trim()) {
      headers.Authorization = `Bearer ${process.env.SMS_GATEWAY_API_KEY.trim()}`;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: phone,
        message,
        sender_id: process.env.SMS_SENDER_ID?.trim() || undefined,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return { sent: false, error: `Gateway HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err: any) {
    return { sent: false, error: err?.message || 'Gateway request failed' };
  }
}

/**
 * Inserts SMS-ready queue entries and optional in-app portal_notifications rows.
 * Safe and non-blocking when optional tables are not yet migrated.
 */
export async function queueSchoolAlerts(
  db: SupabaseClient,
  items: SmsQueueInsert[],
  options?: { alsoInAppNotification?: boolean; linkUrl?: string }
): Promise<{ queuedCount: number; sentCount: number; inAppCount: number }> {
  if (items.length === 0) return { queuedCount: 0, sentCount: 0, inAppCount: 0 };

  let inAppCount = 0;
  let queuedCount = 0;
  let sentCount = 0;

  if (options?.alsoInAppNotification !== false) {
    const notifRows = items
      .filter((item) => item.channel !== 'sms_only')
      .map((item) => ({
        target_role: item.targetRole || 'guardian',
        target_user_id: item.recipientUserId || null,
        title_bn: item.titleBn.slice(0, 180),
        title_en: item.titleBn.slice(0, 180),
        body: item.messageBn.slice(0, 1000),
        link_url: options?.linkUrl || '/student-portal/notices',
      }));

    if (notifRows.length > 0) {
      try {
        const { error } = await (db.from('portal_notifications') as any).insert(notifRows);
        if (!error) inAppCount = notifRows.length;
      } catch {
        // Non-blocking fallback
      }
    }
  }

  const gatewayReady = isSmsGatewayConfigured();
  const queueRows: Array<Record<string, any>> = [];

  for (const item of items) {
    let status: 'queued' | 'sent' | 'failed' = 'queued';
    let sentAt: string | null = null;
    let errorMessage: string | null = null;

    if (gatewayReady && item.recipientPhone && item.channel !== 'inapp_only') {
      const dispatch = await tryDispatchWebhookSms(item.recipientPhone, item.messageBn);
      if (dispatch.sent) {
        status = 'sent';
        sentAt = new Date().toISOString();
        sentCount += 1;
      } else if (dispatch.error) {
        status = 'failed';
        errorMessage = dispatch.error;
      }
    }

    queueRows.push({
      event_type: item.eventType,
      channel: item.channel || 'sms_and_inapp',
      recipient_phone: item.recipientPhone || null,
      recipient_user_id: item.recipientUserId || null,
      student_id: item.studentId || null,
      target_role: item.targetRole || 'guardian',
      title_bn: item.titleBn.slice(0, 200),
      message_bn: item.messageBn.slice(0, 1000),
      status,
      error_message: errorMessage,
      sent_at: sentAt,
      created_by: item.createdBy || null,
      metadata: item.metadata || {},
    });
  }

  try {
    const { error } = await (db.from('sms_alert_queue') as any).insert(queueRows);
    if (!error) queuedCount = queueRows.length;
  } catch {
    // Non-blocking if migration 022 hasn't been run yet
  }

  return { queuedCount, sentCount, inAppCount };
}

/**
 * Neutralizes spreadsheet formula prefixes (=, +, -, @) before CSV quoting.
 */
export function csvEscape(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
