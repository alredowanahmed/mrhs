import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';
import { recordResultAudit } from '@/lib/erp/exam-helpers';

export const dynamic = 'force-dynamic';

const EXAM_TYPES = [
  'class_test',
  'monthly',
  'mid_term',
  'half_yearly',
  'pre_test',
  'test',
  'final',
  'annual',
] as const;

const COMPONENT_TYPES = [
  'written',
  'theory',
  'mcq',
  'practical',
  'assignment',
  'viva',
  'other',
] as const;

const ComponentSchema = z.object({
  id: z.string().uuid().optional(),
  component_type: z.enum(COMPONENT_TYPES),
  title_bn: z.string().min(1).max(120),
  title_en: z.string().min(1).max(120),
  full_marks: z.coerce.number().min(0).max(500),
  pass_marks: z.coerce.number().min(0).max(500),
  weight_percentage: z.coerce.number().min(1).max(100).default(100),
  display_order: z.coerce.number().int().min(0).default(0),
});

const ExamSubjectSchema = z.object({
  subject_id: z.string().uuid(),
  teacher_id: z.string().uuid().nullable().optional(),
  full_marks: z.coerce.number().positive().max(500),
  pass_marks: z.coerce.number().min(0).max(500),
  is_optional: z.boolean().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
  components: z.array(ComponentSchema).optional(),
});

const CreateExamSchema = z.object({
  session_id: z.string().uuid(),
  class_id: z.string().uuid(),
  section_id: z.string().uuid().nullable().optional(),
  name_bn: z.string().min(2).max(180),
  name_en: z.string().min(2).max(180).optional(),
  exam_type: z.enum(EXAM_TYPES),
  grading_scale_id: z.string().uuid().nullable().optional(),
  grading_policy_id: z.string().uuid().nullable().optional(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  result_publication_date: z.string().nullable().optional(),
  scheduled_publish_at: z.string().nullable().optional(),
  marks_deadline: z.string().nullable().optional(),
  status: z.enum(['draft', 'marks_entry']).default('marks_entry'),
  subjects: z.array(ExamSubjectSchema).optional(),
});

const UpdateExamSchema = z.object({
  id: z.string().uuid(),
  session_id: z.string().uuid().optional(),
  class_id: z.string().uuid().optional(),
  section_id: z.string().uuid().nullable().optional(),
  name_bn: z.string().min(2).max(180).optional(),
  name_en: z.string().min(2).max(180).optional(),
  exam_type: z.enum(EXAM_TYPES).optional(),
  grading_scale_id: z.string().uuid().nullable().optional(),
  grading_policy_id: z.string().uuid().nullable().optional(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  result_publication_date: z.string().nullable().optional(),
  scheduled_publish_at: z.string().nullable().optional(),
  marks_deadline: z.string().nullable().optional(),
  is_locked: z.boolean().optional(),
  archive: z.boolean().optional(),
  subjects: z.array(ExamSubjectSchema).optional(),
});

function validateExamDates(start?: string | null, end?: string | null): string | null {
  if (start && end && end < start) {
    return 'পরীক্ষার শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।';
  }
  return null;
}

function validateSubjectConfigs(subjects?: z.infer<typeof ExamSubjectSchema>[]): string | null {
  if (!subjects) return null;
  for (const sub of subjects) {
    if (sub.pass_marks > sub.full_marks) {
      return 'কোনো বিষয়ের পাস নম্বর পূর্ণমানের চেয়ে বেশি হতে পারবে না।';
    }
    if (sub.components && sub.components.length > 0) {
      for (const comp of sub.components) {
        if (comp.pass_marks > comp.full_marks) {
          return `${comp.title_bn} অংশের পাস নম্বর পূর্ণমানের চেয়ে বেশি হতে পারবে না।`;
        }
      }
      const sumFull = sub.components.reduce((acc, c) => acc + Number(c.full_marks || 0), 0);
      if (sumFull > sub.full_marks) {
        return `অ্যাসেসমেন্ট অংশগুলোর মোট পূর্ণমান (${sumFull}) বিষয়ের পূর্ণমান (${sub.full_marks})-এর চেয়ে বেশি হতে পারবে না।`;
      }
    }
  }
  return null;
}

async function syncExamSubjectsAndComponents(
  db: any,
  examId: string,
  subjects: z.infer<typeof ExamSubjectSchema>[]
) {
  const { data: existingRows } = await (db.from('exam_subjects') as any)
    .select('id, subject_id')
    .eq('exam_id', examId);

  const incomingIds = new Set(subjects.map((s) => s.subject_id));
  const toDelete = (existingRows || []).filter((r: any) => !incomingIds.has(r.subject_id));
  if (toDelete.length > 0) {
    await (db.from('exam_subjects') as any)
      .delete()
      .in('id', toDelete.map((r: any) => r.id));
  }

  for (let i = 0; i < subjects.length; i++) {
    const sub = subjects[i];
    const { data: savedSub, error: subErr } = await (db.from('exam_subjects') as any)
      .upsert(
        {
          exam_id: examId,
          subject_id: sub.subject_id,
          teacher_id: sub.teacher_id || null,
          full_marks: sub.full_marks,
          pass_marks: sub.pass_marks,
          is_optional: sub.is_optional,
          display_order: sub.display_order ?? i,
        },
        { onConflict: 'exam_id,subject_id' }
      )
      .select()
      .single();

    if (subErr) throw subErr;

    if (sub.components) {
      await (db.from('exam_assessment_components') as any)
        .delete()
        .eq('exam_subject_id', savedSub.id);

      if (sub.components.length > 0) {
        const compRows = sub.components.map((c, idx) => ({
          exam_subject_id: savedSub.id,
          component_type: c.component_type,
          title_bn: c.title_bn.trim(),
          title_en: c.title_en.trim(),
          full_marks: c.full_marks,
          pass_marks: c.pass_marks,
          weight_percentage: c.weight_percentage,
          display_order: c.display_order ?? idx,
        }));
        const { error: compErr } = await (db.from('exam_assessment_components') as any).insert(compRows);
        if (compErr) throw compErr;
      }
    }
  }
}

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const db = auth.dbClient;
  const examId = req.nextUrl.searchParams.get('examId');

  try {
    if (examId) {
      const [{ data: exam }, { data: examSubjects }] = await Promise.all([
        (db.from('exams') as any).select('*').eq('id', examId).maybeSingle(),
        (db.from('exam_subjects') as any)
          .select('*')
          .eq('exam_id', examId)
          .order('display_order', { ascending: true }),
      ]);

      if (!exam) {
        return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });
      }

      const subIds = (examSubjects || []).map((s: any) => s.id);
      let components: any[] = [];
      if (subIds.length > 0) {
        const { data: compData } = await (db.from('exam_assessment_components') as any)
          .select('*')
          .in('exam_subject_id', subIds)
          .order('display_order', { ascending: true });
        components = compData || [];
      }

      const [{ data: publications }, { data: auditLogs }] = await Promise.all([
        (db.from('result_publications') as any)
          .select('*')
          .eq('exam_id', examId)
          .order('created_at', { ascending: false }),
        (db.from('result_audit_logs') as any)
          .select('*')
          .eq('exam_id', examId)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      return NextResponse.json(
        {
          exam,
          examSubjects: examSubjects || [],
          components,
          publications: publications || [],
          auditLogs: auditLogs || [],
        },
        { status: 200 }
      );
    }

    const [{ data: exams }, { data: examSubjects }, { data: publications }, { data: auditLogs }] =
      await Promise.all([
        (db.from('exams') as any).select('*').order('created_at', { ascending: false }),
        (db.from('exam_subjects') as any).select('*').order('display_order', { ascending: true }),
        (db.from('result_publications') as any).select('*').order('created_at', { ascending: false }),
        (db.from('result_audit_logs') as any)
          .select('*')
          .order('created_at', { ascending: false })
          .limit(25),
      ]);

    const subIds = (examSubjects || []).map((s: any) => s.id);
    let components: any[] = [];
    if (subIds.length > 0) {
      const { data: compData } = await (db.from('exam_assessment_components') as any)
        .select('*')
        .in('exam_subject_id', subIds)
        .order('display_order', { ascending: true });
      components = compData || [];
    }

    return NextResponse.json(
      {
        exams: exams || [],
        examSubjects: examSubjects || [],
        components,
        publications: publications || [],
        recentActivity: auditLogs || [],
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load exams.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = CreateExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'পরীক্ষার তথ্য সঠিক নয়।', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const dateErr = validateExamDates(input.start_date, input.end_date);
    if (dateErr) return NextResponse.json({ error: dateErr }, { status: 400 });

    const subErr = validateSubjectConfigs(input.subjects);
    if (subErr) return NextResponse.json({ error: subErr }, { status: 400 });

    const db = auth.dbClient;
    const cleanNameEn = (input.name_en || input.name_bn).trim();

    // Prevent duplicate non-archived exam
    let dupQuery = (db.from('exams') as any)
      .select('id')
      .eq('session_id', input.session_id)
      .eq('class_id', input.class_id)
      .eq('exam_type', input.exam_type)
      .neq('status', 'archived')
      .ilike('name_en', cleanNameEn);

    if (input.section_id) {
      dupQuery = dupQuery.eq('section_id', input.section_id);
    } else {
      dupQuery = dupQuery.is('section_id', null);
    }

    const { data: existingDup } = await dupQuery.maybeSingle();
    if (existingDup) {
      return NextResponse.json(
        { error: 'এই শিক্ষাবর্ষ, শ্রেণি ও শাখার জন্য একই নামের একটি সক্রিয় পরীক্ষা ইতিমধ্যে রয়েছে।' },
        { status: 409 }
      );
    }

    const { data: created, error: createErr } = await (db.from('exams') as any)
      .insert({
        session_id: input.session_id,
        class_id: input.class_id,
        section_id: input.section_id || null,
        name_bn: input.name_bn.trim(),
        name_en: cleanNameEn,
        exam_type: input.exam_type,
        grading_scale_id: input.grading_scale_id || null,
        grading_policy_id: input.grading_policy_id || null,
        start_date: input.start_date || null,
        end_date: input.end_date || null,
        result_publication_date: input.result_publication_date || null,
        scheduled_publish_at: input.scheduled_publish_at || null,
        marks_deadline: input.marks_deadline || null,
        status: input.status,
      })
      .select()
      .single();

    if (createErr || !created) {
      return NextResponse.json({ error: createErr?.message || 'Exam creation failed.' }, { status: 400 });
    }

    if (input.subjects && input.subjects.length > 0) {
      await syncExamSubjectsAndComponents(db, created.id, input.subjects);
    }

    await recordResultAudit(db, {
      examId: created.id,
      actorUserId: auth.user.id,
      action: 'EXAM_CREATED',
      afterData: {
        name_bn: created.name_bn,
        exam_type: created.exam_type,
        subjectCount: input.subjects?.length || 0,
      },
    });
    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'EXAM_CREATED',
      entityType: 'exams',
      entityId: created.id,
      metadata: { name_bn: created.name_bn, exam_type: created.exam_type },
    });

    return NextResponse.json({ exam: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to create exam.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = UpdateExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'পরীক্ষা আপডেটের তথ্য সঠিক নয়।', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient;

    const { data: current } = await (db.from('exams') as any)
      .select('*')
      .eq('id', input.id)
      .maybeSingle();
    if (!current) {
      return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });
    }

    const nextStart = input.start_date !== undefined ? input.start_date : current.start_date;
    const nextEnd = input.end_date !== undefined ? input.end_date : current.end_date;
    const dateErr = validateExamDates(nextStart, nextEnd);
    if (dateErr) return NextResponse.json({ error: dateErr }, { status: 400 });

    const subErr = validateSubjectConfigs(input.subjects);
    if (subErr) return NextResponse.json({ error: subErr }, { status: 400 });

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (input.session_id !== undefined) updates.session_id = input.session_id;
    if (input.class_id !== undefined) updates.class_id = input.class_id;
    if (input.section_id !== undefined) updates.section_id = input.section_id || null;
    if (input.name_bn !== undefined) updates.name_bn = input.name_bn.trim();
    if (input.name_en !== undefined) updates.name_en = input.name_en.trim();
    if (input.exam_type !== undefined) updates.exam_type = input.exam_type;
    if (input.grading_scale_id !== undefined) updates.grading_scale_id = input.grading_scale_id || null;
    if (input.grading_policy_id !== undefined) updates.grading_policy_id = input.grading_policy_id || null;
    if (input.start_date !== undefined) updates.start_date = input.start_date || null;
    if (input.end_date !== undefined) updates.end_date = input.end_date || null;
    if (input.result_publication_date !== undefined) {
      updates.result_publication_date = input.result_publication_date || null;
    }
    if (input.scheduled_publish_at !== undefined) {
      updates.scheduled_publish_at = input.scheduled_publish_at || null;
    }
    if (input.marks_deadline !== undefined) updates.marks_deadline = input.marks_deadline || null;
    if (input.is_locked !== undefined) updates.is_locked = input.is_locked;
    if (input.archive === true) updates.status = 'archived';

    const { data: updated, error: upErr } = await (db.from('exams') as any)
      .update(updates)
      .eq('id', input.id)
      .select()
      .single();

    if (upErr || !updated) {
      return NextResponse.json({ error: upErr?.message || 'Failed to update exam.' }, { status: 400 });
    }

    if (input.subjects) {
      await syncExamSubjectsAndComponents(db, input.id, input.subjects);
    }

    await recordResultAudit(db, {
      examId: input.id,
      actorUserId: auth.user.id,
      action: input.archive ? 'EXAM_ARCHIVED' : 'EXAM_CONFIG_UPDATED',
      beforeData: { name_bn: current.name_bn, status: current.status },
      afterData: { name_bn: updated.name_bn, status: updated.status },
    });

    return NextResponse.json({ exam: updated }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update exam.' }, { status: 500 });
  }
}
