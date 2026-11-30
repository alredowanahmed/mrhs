import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const AssignRollSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('set_starting_roll'),
    sessionId: z.string().uuid(),
    classId: z.string().uuid(),
    sectionId: z.string().uuid().nullable().optional(),
    startingRoll: z.number().int().min(1).max(99999),
  }),
  z.object({
    mode: z.literal('assign_manual_roll'),
    enrollmentId: z.string().uuid(),
    rollNumber: z.number().int().min(1).max(99999),
  }),
]);

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const sessionId = req.nextUrl.searchParams.get('sessionId');
  const classId = req.nextUrl.searchParams.get('classId');
  const sectionId = req.nextUrl.searchParams.get('sectionId') || null;

  if (!sessionId || !classId) {
    return NextResponse.json({ error: 'sessionId and classId query params are required.' }, { status: 400 });
  }

  const db = auth.dbClient;
  let enrQuery = (db.from('student_enrollments') as any)
    .select('id, student_id, session_id, class_id, section_id, stream, roll_number, enrollment_status, student:students(student_code, full_name_bn, full_name_en, status)')
    .eq('session_id', sessionId)
    .eq('class_id', classId)
    .order('roll_number', { ascending: true });

  if (sectionId) {
    enrQuery = enrQuery.eq('section_id', sectionId);
  }

  let settingQuery = (db.from('roll_settings') as any)
    .select('starting_roll')
    .eq('session_id', sessionId)
    .eq('class_id', classId)
    .limit(1);

  settingQuery = sectionId ? settingQuery.eq('section_id', sectionId) : settingQuery.is('section_id', null);

  const [{ data: enrollments, error: enrErr }, { data: settings }] = await Promise.all([
    enrQuery,
    settingQuery.maybeSingle().catch(() => ({ data: null })),
  ]);

  if (enrErr) {
    return NextResponse.json({ error: enrErr.message }, { status: 500 });
  }

  const startingRoll = settings?.starting_roll || 1;
  const maxRoll = (enrollments || []).reduce(
    (max: number, item: any) => Math.max(max, Number(item.roll_number) || 0),
    0
  );
  const nextAutoRoll = Math.max(startingRoll, maxRoll + 1);

  return NextResponse.json(
    {
      startingRoll,
      nextAutoRoll,
      enrollments: enrollments || [],
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = AssignRollSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid roll configuration payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = auth.dbClient;
    const input = parsed.data;

    if (input.mode === 'set_starting_roll') {
      const sectionId = input.sectionId || null;

      // Upsert roll_settings row for (session_id, class_id, section_id)
      let findQ = (db.from('roll_settings') as any)
        .select('id')
        .eq('session_id', input.sessionId)
        .eq('class_id', input.classId)
        .limit(1);
      findQ = sectionId ? findQ.eq('section_id', sectionId) : findQ.is('section_id', null);
      const { data: existing, error: findErr } = await findQ.maybeSingle();

      if (findErr && findErr.code === '42P01') {
        return NextResponse.json(
          { error: 'Migration 012 (roll_settings) is required before configuring starting roll numbers.' },
          { status: 503 }
        );
      }

      if (existing?.id) {
        const { error: updErr } = await (db.from('roll_settings') as any)
          .update({
            starting_roll: input.startingRoll,
            updated_by: auth.user.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
      } else {
        const { error: insErr } = await (db.from('roll_settings') as any).insert({
          session_id: input.sessionId,
          class_id: input.classId,
          section_id: sectionId,
          starting_roll: input.startingRoll,
          updated_by: auth.user.id,
        });
        if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
      }

      await recordAuditLog(db, {
        userId: auth.user.id,
        action: 'UPDATE_ROLL_STARTING_NUMBER',
        entityType: 'roll_settings',
        metadata: {
          sessionId: input.sessionId,
          classId: input.classId,
          sectionId,
          startingRoll: input.startingRoll,
        },
      });

      return NextResponse.json({ saved: true, startingRoll: input.startingRoll }, { status: 200 });
    }

    // Manual roll assignment with uniqueness verification
    const { data: targetEnr, error: fetchErr } = await (db.from('student_enrollments') as any)
      .select('id, student_id, session_id, class_id, section_id, roll_number')
      .eq('id', input.enrollmentId)
      .single();

    if (fetchErr || !targetEnr) {
      return NextResponse.json({ error: 'Enrollment record not found.' }, { status: 404 });
    }

    let dupQ = (db.from('student_enrollments') as any)
      .select('id, student_id')
      .eq('session_id', targetEnr.session_id)
      .eq('class_id', targetEnr.class_id)
      .eq('roll_number', input.rollNumber)
      .neq('id', targetEnr.id);

    dupQ = targetEnr.section_id
      ? dupQ.eq('section_id', targetEnr.section_id)
      : dupQ.is('section_id', null);

    const { data: collision } = await dupQ.limit(1).maybeSingle();
    if (collision?.id) {
      return NextResponse.json(
        { error: `Roll #${input.rollNumber} is already assigned to another student in this class/section.` },
        { status: 409 }
      );
    }

    const { error: updErr } = await (db.from('student_enrollments') as any)
      .update({ roll_number: input.rollNumber })
      .eq('id', targetEnr.id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'MANUAL_ROLL_ASSIGNMENT',
      entityType: 'student_enrollments',
      entityId: targetEnr.id,
      metadata: {
        studentId: targetEnr.student_id,
        previousRoll: targetEnr.roll_number,
        newRoll: input.rollNumber,
      },
    });

    return NextResponse.json({ updated: true, rollNumber: input.rollNumber }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Roll operation failed' }, { status: 500 });
  }
}
