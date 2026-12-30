import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { csvEscape, isSmsGatewayConfigured } from '@/lib/erp/alerts';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const UpdateQueueSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(200),
  status: z.enum(['sent', 'cancelled', 'queued']),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const db = auth.dbClient;
    const statusFilter = req.nextUrl.searchParams.get('status') || '';
    const format = req.nextUrl.searchParams.get('format') || 'json';

    let query = (db.from('sms_alert_queue') as any)
      .select('id, event_type, channel, recipient_phone, student_id, target_role, title_bn, message_bn, status, error_message, sent_at, created_at')
      .order('created_at', { ascending: false })
      .limit(200);

    if (['queued', 'sent', 'failed', 'cancelled'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json(
          { rows: [], gatewayConfigured: isSmsGatewayConfigured(), tableReady: false },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, 'Failed to fetch alert queue') },
        { status: 500 }
      );
    }

    const rows = Array.isArray(data) ? data : [];

    if (format === 'csv') {
      const header = ['Phone', 'Event', 'Title', 'Message', 'Status', 'CreatedAt'].join(',');
      const bodyLines = rows.map((r: any) =>
        [
          csvEscape(r.recipient_phone || ''),
          csvEscape(r.event_type || ''),
          csvEscape(r.title_bn || ''),
          csvEscape(r.message_bn || ''),
          csvEscape(r.status || ''),
          csvEscape(r.created_at || ''),
        ].join(',')
      );
      const csv = `\uFEFF${header}\n${bodyLines.join('\n')}`;
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="mrhs-sms-alert-queue.csv"',
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      {
        rows,
        gatewayConfigured: isSmsGatewayConfigured(),
        tableReady: true,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to load alert queue') },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json().catch(() => null);
    const parsed = UpdateQueueSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid status update payload.' },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, any> = {
      status: parsed.data.status,
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.status === 'sent') {
      updatePayload.sent_at = new Date().toISOString();
      updatePayload.error_message = null;
    }

    const { error } = await (auth.dbClient.from('sms_alert_queue') as any)
      .update(updatePayload)
      .in('id', parsed.data.ids);

    if (error) {
      return NextResponse.json(
        { error: safeErrorMessage(error, 'Failed to update alert queue') },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, updated: parsed.data.ids.length }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to update alert queue') },
      { status: 500 }
    );
  }
}
