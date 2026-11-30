import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

const RequestSchema = z.object({
  attendanceId: z.string().uuid(),
  requestedStatus: z.enum(['present', 'absent', 'late', 'excused']),
  reason: z.string().min(3).max(500),
});

const ReviewSchema = z.object({
  correctionId: z.string().uuid(),
  decision: z.enum(['approved', 'rejected']),
  reviewNote: z.string().max(500).optional(),
});

/**
 * POST: Teacher submits an attendance correction request
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid correction request.' }, { status: 400 });
    }

    const db = auth.dbClient;
    const { data: att, error: attErr } = await (db.from('attendance_records') as any)
      .select('id, student_id, status')
      .eq('id', parsed.data.attendanceId)
      .single();

    if (attErr || !att) {
      return NextResponse.json({ error: 'Attendance record not found.' }, { status: 404 });
    }

    const { data: inserted, error: insErr } = await (db.from('attendance_corrections') as any)
      .insert({
        attendance_id: att.id,
        student_id: att.student_id,
        requested_by: auth.user.id,
        previous_status: att.status,
        requested_status: parsed.data.requestedStatus,
        reason: parsed.data.reason,
        approval_status: 'pending',
      })
      .select()
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'ATTENDANCE_CORRECTION_REQUESTED',
      entityType: 'attendance_corrections',
      entityId: inserted?.id,
      metadata: { attendance_id: att.id, requested_status: parsed.data.requestedStatus },
    });

    return NextResponse.json({ correction: inserted }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to request correction' }, { status: 500 });
  }
}

/**
 * PATCH: Admin/Supervisor approves or rejects an attendance correction request
 */
export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review payload.' }, { status: 400 });
    }

    const db = auth.dbClient;
    const { data: corr, error: corrErr } = await (db.from('attendance_corrections') as any)
      .select('*')
      .eq('id', parsed.data.correctionId)
      .single();

    if (corrErr || !corr) {
      return NextResponse.json({ error: 'Correction request not found.' }, { status: 404 });
    }

    const { error: updCorrErr } = await (db.from('attendance_corrections') as any)
      .update({
        approval_status: parsed.data.decision,
        reviewed_by: auth.user.id,
        reviewed_at: new Date().toISOString(),
        review_note: parsed.data.reviewNote || null,
      })
      .eq('id', corr.id);

    if (updCorrErr) {
      return NextResponse.json({ error: updCorrErr.message }, { status: 500 });
    }

    if (parsed.data.decision === 'approved') {
      await (db.from('attendance_records') as any)
        .update({
          status: corr.requested_status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', corr.attendance_id);
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: `ATTENDANCE_CORRECTION_${parsed.data.decision.toUpperCase()}`,
      entityType: 'attendance_corrections',
      entityId: corr.id,
      metadata: { attendance_id: corr.attendance_id, new_status: corr.requested_status },
    });

    return NextResponse.json({ ok: true, decision: parsed.data.decision }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Review failed' }, { status: 500 });
  }
}
