import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const ItemPromotionSchema = z.object({
  studentId: z.string().uuid(),
  fromEnrollmentId: z.string().uuid().optional(),
  targetSessionId: z.string().uuid(),
  targetClassId: z.string().uuid(),
  targetSectionId: z.string().uuid().nullable().optional(),
  targetStream: z.enum(['General', 'Science', 'Business Studies', 'Humanities']).default('General'),
  newRollNumber: z.number().int().positive().optional(),
  outcome: z.enum(['promoted', 'retained']).default('promoted'),
});

const BatchPromotionSchema = z.object({
  studentIds: z.array(z.string().uuid()).min(1).max(200),
  targetSessionId: z.string().uuid(),
  targetClassId: z.string().uuid(),
  targetSectionId: z.string().uuid().nullable().optional(),
  stream: z.enum(['General', 'Science', 'Business Studies', 'Humanities']).default('General'),
  startingRoll: z.number().int().positive().optional(),
  outcome: z.enum(['promoted', 'retained']).default('promoted'),
});

const PromotePayloadSchema = z.union([
  z.object({ promotions: z.array(ItemPromotionSchema).min(1).max(200) }),
  BatchPromotionSchema,
]);

async function allocateSafeRoll(
  db: any,
  sessionId: string,
  classId: string,
  sectionId: string | null,
  startingRoll?: number
): Promise<number> {
  try {
    const { data: rpcRoll, error } = await db.rpc('allocate_next_roll_number', {
      p_session_id: sessionId,
      p_class_id: classId,
      p_section_id: sectionId,
      p_starting_roll: startingRoll ?? null,
    });
    if (!error && typeof rpcRoll === 'number' && rpcRoll > 0) {
      return rpcRoll;
    }
  } catch {
    // Fallback if migration 012 RPC is not yet applied
  }

  let q = (db.from('student_enrollments') as any)
    .select('roll_number')
    .eq('session_id', sessionId)
    .eq('class_id', classId)
    .order('roll_number', { ascending: false })
    .limit(1);

  q = sectionId ? q.eq('section_id', sectionId) : q.is('section_id', null);
  const { data: topRows } = await q;
  const maxRoll = topRows?.[0]?.roll_number || 0;
  return Math.max(startingRoll || 1, maxRoll + 1);
}

/**
 * Promotes students into a new academic session/class/roll while
 * STRICTLY preserving previous session enrollment rows & previous roll numbers.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = PromotePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid promotion payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = auth.dbClient;

    let normalizedItems: Array<z.infer<typeof ItemPromotionSchema> & { startingRoll?: number }>;

    if ('promotions' in parsed.data) {
      normalizedItems = parsed.data.promotions;
    } else {
      const batch = parsed.data;
      // Fetch active enrollment for each student so we preserve and mark their prior enrollment row
      const { data: currentEnrs } = await (db.from('student_enrollments') as any)
        .select('id, student_id, roll_number, session_id')
        .in('student_id', batch.studentIds)
        .eq('enrollment_status', 'active')
        .order('roll_number', { ascending: true });

      const enrByStudent = new Map<string, any>();
      for (const e of currentEnrs || []) {
        if (!enrByStudent.has(e.student_id)) enrByStudent.set(e.student_id, e);
      }

      // Preserve existing merit/roll order when batch promoting
      const sortedIds = [...batch.studentIds].sort((a, b) => {
        const ra = enrByStudent.get(a)?.roll_number ?? 999999;
        const rb = enrByStudent.get(b)?.roll_number ?? 999999;
        return ra - rb;
      });

      normalizedItems = sortedIds.map((studentId) => ({
        studentId,
        fromEnrollmentId: enrByStudent.get(studentId)?.id,
        targetSessionId: batch.targetSessionId,
        targetClassId: batch.targetClassId,
        targetSectionId: batch.targetSectionId ?? null,
        targetStream: batch.stream,
        outcome: batch.outcome,
        startingRoll: batch.startingRoll,
      }));
    }

    const results: Array<{ studentId: string; status: 'ok' | 'error'; rollNumber?: number; message?: string }> = [];

    for (const item of normalizedItems) {
      const targetSectionId = item.targetSectionId || null;

      // Prevent duplicate enrollment for same student & session
      const { data: existingTargetEnr } = await (db.from('student_enrollments') as any)
        .select('id')
        .eq('student_id', item.studentId)
        .eq('session_id', item.targetSessionId)
        .limit(1)
        .maybeSingle();

      if (existingTargetEnr?.id) {
        results.push({
          studentId: item.studentId,
          status: 'error',
          message: 'Student already enrolled in the target academic session.',
        });
        continue;
      }

      // 1. Mark previous enrollment as 'promoted' or 'retained' (never overwrite/delete history!)
      if (item.fromEnrollmentId) {
        await (db.from('student_enrollments') as any)
          .update({
            enrollment_status: item.outcome,
            promoted_at: new Date().toISOString(),
          })
          .eq('id', item.fromEnrollmentId);
      } else {
        await (db.from('student_enrollments') as any)
          .update({
            enrollment_status: item.outcome,
            promoted_at: new Date().toISOString(),
          })
          .eq('student_id', item.studentId)
          .eq('enrollment_status', 'active');
      }

      // 2. Allocate non-colliding roll number atomically
      const assignedRoll =
        typeof item.newRollNumber === 'number' && item.newRollNumber > 0
          ? item.newRollNumber
          : await allocateSafeRoll(
              db,
              item.targetSessionId,
              item.targetClassId,
              targetSectionId,
              item.startingRoll
            );

      // 3. Insert NEW enrollment record for the target session
      const { error: insErr } = await (db.from('student_enrollments') as any).insert({
        student_id: item.studentId,
        session_id: item.targetSessionId,
        class_id: item.targetClassId,
        section_id: targetSectionId,
        stream: item.targetStream,
        roll_number: assignedRoll,
        enrollment_status: 'active',
        promoted_from_enrollment_id: item.fromEnrollmentId || null,
      });

      if (insErr) {
        results.push({ studentId: item.studentId, status: 'error', message: insErr.message });
        continue;
      }

      // 4. Update student's current pointers (keeping permanent student_code untouched)
      await (db.from('students') as any)
        .update({
          current_session_id: item.targetSessionId,
          current_class_id: item.targetClassId,
          current_section_id: targetSectionId,
          status: 'active',
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.studentId);

      results.push({ studentId: item.studentId, status: 'ok', rollNumber: assignedRoll });
    }

    const promotedCount = results.filter((r) => r.status === 'ok').length;

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'STUDENT_SESSION_PROMOTION',
      entityType: 'student_enrollments',
      metadata: {
        totalRequested: normalizedItems.length,
        promotedCount,
      },
    });

    if (promotedCount === 0 && results.length > 0) {
      return NextResponse.json(
        {
          error: results[0]?.message || 'Promotion failed for selected students.',
          promotedCount: 0,
          results,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ promotedCount, results }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Promotion failed' }, { status: 500 });
  }
}
