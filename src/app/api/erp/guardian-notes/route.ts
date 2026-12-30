import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, STAFF_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { queueSchoolAlerts, resolveStudentContacts } from '@/lib/erp/alerts';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const CreateNoteSchema = z.object({
  studentId: z.string().uuid(),
  category: z.enum(['academic', 'attendance', 'conduct', 'general']).default('academic'),
  noteBn: z.string().trim().min(3, 'মন্তব্য কমপক্ষে ৩ অক্ষরের হতে হবে।').max(1000),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const db = auth.dbClient;
    const studentId = req.nextUrl.searchParams.get('studentId') || '';
    const isStaff = auth.roles.some((r) => STAFF_ROLES.includes(r));

    let query = (db.from('guardian_teacher_notes') as any)
      .select(
        'id, student_id, teacher_id, teacher_user_id, category, note_bn, created_at, teacher:teachers(name_bn, designation_bn), student:students(full_name_bn, student_code)'
      )
      .order('created_at', { ascending: false })
      .limit(50);

    if (studentId) {
      if (!/^[0-9a-f-]{36}$/i.test(studentId)) {
        return NextResponse.json({ error: 'Invalid student ID.' }, { status: 400 });
      }
      if (!isStaff) {
        // Verify caller actually owns/is guardian of this student
        const [{ data: ownSt }, { data: guardLink }] = await Promise.all([
          (db.from('students') as any)
            .select('id')
            .eq('id', studentId)
            .eq('user_id', auth.user.id)
            .maybeSingle(),
          (db.from('student_guardians') as any)
            .select('id')
            .eq('student_id', studentId)
            .eq('guardian_user_id', auth.user.id)
            .maybeSingle(),
        ]);
        if (!ownSt && !guardLink) {
          return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
        }
      }
      query = query.eq('student_id', studentId);
    } else if (!isStaff) {
      // Collect only caller's own/linked student IDs
      const [{ data: ownRows }, { data: guardRows }] = await Promise.all([
        (db.from('students') as any).select('id').eq('user_id', auth.user.id),
        (db.from('student_guardians') as any)
          .select('student_id')
          .eq('guardian_user_id', auth.user.id),
      ]);
      const allowedIds = Array.from(
        new Set<string>([
          ...(ownRows || []).map((r: any) => r.id),
          ...(guardRows || []).map((r: any) => r.student_id),
        ])
      );
      if (allowedIds.length === 0) {
        return NextResponse.json({ notes: [], tableReady: true }, { status: 200 });
      }
      query = query.in('student_id', allowedIds);
    }

    const { data, error } = await query;
    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json({ notes: [], tableReady: false }, { status: 200 });
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, 'Failed to load notes') },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { notes: Array.isArray(data) ? data : [], tableReady: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to load notes') },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json().catch(() => null);
    const parsed = CreateNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid note payload.' },
        { status: 400 }
      );
    }

    const db = auth.dbClient;
    const { data: teacherRow } = await (db.from('teachers') as any)
      .select('id, name_bn')
      .eq('user_id', auth.user.id)
      .maybeSingle();

    const { data: inserted, error } = await (db.from('guardian_teacher_notes') as any)
      .insert({
        student_id: parsed.data.studentId,
        teacher_id: teacherRow?.id || null,
        teacher_user_id: auth.user.id,
        category: parsed.data.category,
        note_bn: parsed.data.noteBn,
      })
      .select('id, student_id, category, note_bn, created_at')
      .single();

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json(
          { error: 'অভিভাবক নোট সেবাটি এখনো সক্রিয় হয়নি।' },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, 'Failed to save note') },
        { status: 500 }
      );
    }

    // Automatically trigger an in-app notification + SMS-ready queue entry for the student's guardians
    const contacts = await resolveStudentContacts(db, [parsed.data.studentId]);
    const contact = contacts.get(parsed.data.studentId);
    const senderLabel = teacherRow?.name_bn || 'শিক্ষক';
    if (contact) {
      await queueSchoolAlerts(
        db,
        [
          {
            eventType: 'teacher_note',
            channel: contact.phones[0] ? 'sms_and_inapp' : 'inapp_only',
            recipientPhone: contact.phones[0] || null,
            recipientUserId: contact.userIds[0] || null,
            studentId: parsed.data.studentId,
            targetRole: 'guardian',
            titleBn: `শিক্ষকের মন্তব্য (${senderLabel}) — ${contact.nameBn}`,
            messageBn: `${contact.nameBn} সম্পর্কে ${senderLabel}-এর নোট: ${parsed.data.noteBn}`,
            createdBy: auth.user.id,
            metadata: { noteId: inserted.id, category: parsed.data.category },
          },
        ],
        { alsoInAppNotification: true, linkUrl: '/student-portal' }
      );
    }

    return NextResponse.json({ ok: true, note: inserted }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to save note') },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const id = req.nextUrl.searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }

  const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
  let query = (auth.dbClient.from('guardian_teacher_notes') as any).delete().eq('id', id);
  if (!isAdmin) {
    query = query.eq('teacher_user_id', auth.user.id);
  }

  const { error } = await query;
  if (error) {
    return NextResponse.json(
      { error: safeErrorMessage(error, 'Failed to delete note') },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
