import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { evaluateSubjectGradeV3 } from '@/lib/erp/grading';
import {
  recordResultAudit,
  resolveExamGradingConfig,
  verifyTeacherSubjectAccess,
} from '@/lib/erp/exam-helpers';

export const dynamic = 'force-dynamic';

const MarkEntryRowSchema = z.object({
  student_id: z.string().uuid(),
  enrollment_id: z.string().uuid().nullable().optional(),
  written_marks: z.coerce.number().min(0).max(500).default(0),
  mcq_marks: z.coerce.number().min(0).max(500).default(0),
  practical_marks: z.coerce.number().min(0).max(500).default(0),
  component_scores: z.record(z.string(), z.coerce.number().min(0).max(500)).optional(),
  attendance_status: z.enum(['present', 'absent', 'exempted', 'withheld']).default('present'),
  remarks: z.string().max(240).nullable().optional(),
});

const SaveMarksSchema = z.object({
  examId: z.string().uuid(),
  subjectId: z.string().uuid(),
  mode: z.enum(['draft', 'submit']).default('draft'),
  entries: z.array(MarkEntryRowSchema).min(1),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const examId = req.nextUrl.searchParams.get('examId');
  const subjectId = req.nextUrl.searchParams.get('subjectId');
  if (!examId) {
    return NextResponse.json({ error: 'examId is required.' }, { status: 400 });
  }

  const db = auth.dbClient;
  const { data: exam } = await (db.from('exams') as any)
    .select('*')
    .eq('id', examId)
    .maybeSingle();

  if (!exam) {
    return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });
  }

  const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
  if (!isAdmin && subjectId) {
    const access = await verifyTeacherSubjectAccess(db, auth.user.id, exam, subjectId);
    if (!access.allowed) {
      return NextResponse.json(
        { error: 'আপনাকে এই শ্রেণি বা বিষয়ের নম্বর দেখার/এন্ট্রি করার অনুমতি দেওয়া হয়নি।' },
        { status: 403 }
      );
    }
  }

  let marksQuery = (db.from('exam_marks') as any).select('*').eq('exam_id', examId);
  if (subjectId) marksQuery = marksQuery.eq('subject_id', subjectId);

  const [{ data: marks }, { data: examSubjects }] = await Promise.all([
    marksQuery,
    (db.from('exam_subjects') as any)
      .select('*')
      .eq('exam_id', examId)
      .order('display_order', { ascending: true }),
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
      exam,
      marks: marks || [],
      examSubjects: examSubjects || [],
      components,
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = SaveMarksSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'নম্বর এন্ট্রি তথ্য সঠিক নয়।', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { examId, subjectId, mode, entries } = parsed.data;
    const db = auth.dbClient;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));

    const [{ data: exam }, { data: subjectRow }, { data: examSub }] = await Promise.all([
      (db.from('exams') as any).select('*').eq('id', examId).maybeSingle(),
      (db.from('subjects') as any).select('*').eq('id', subjectId).maybeSingle(),
      (db.from('exam_subjects') as any)
        .select('*')
        .eq('exam_id', examId)
        .eq('subject_id', subjectId)
        .maybeSingle(),
    ]);

    if (!exam) {
      return NextResponse.json({ error: 'পরীক্ষা পাওয়া যায়নি।' }, { status: 404 });
    }
    if (!subjectRow) {
      return NextResponse.json({ error: 'বিষয় পাওয়া যায়নি।' }, { status: 404 });
    }

    // Enforce teacher assignment & lock guards
    if (!isAdmin) {
      const access = await verifyTeacherSubjectAccess(db, auth.user.id, exam, subjectId);
      if (!access.allowed) {
        return NextResponse.json(
          { error: 'আপনাকে এই শ্রেণি ও বিষয়ের নম্বর এন্ট্রির জন্য নির্ধারণ করা হয়নি।' },
          { status: 403 }
        );
      }

      if (
        (exam.is_locked || ['approved', 'published', 'archived', 'withdrawn'].includes(exam.status)) &&
        examSub?.marks_status !== 'reopened'
      ) {
        return NextResponse.json(
          { error: 'এই পরীক্ষার নম্বর এন্ট্রি লক করা হয়েছে। পরিবর্তনের জন্য অ্যাডমিনের পুনরায় খোলার অনুমতি প্রয়োজন।' },
          { status: 403 }
        );
      }

      if (examSub && ['submitted', 'locked', 'approved'].includes(examSub.marks_status)) {
        return NextResponse.json(
          { error: 'এই বিষয়ের নম্বর ইতিমধ্যে জমা ও লক করা হয়েছে। অ্যাডমিন পুনরায় না খোলা পর্যন্ত সম্পাদনা করা যাবে না।' },
          { status: 403 }
        );
      }
    }

    let components: any[] = [];
    if (examSub?.id) {
      const { data: compRows } = await (db.from('exam_assessment_components') as any)
        .select('*')
        .eq('exam_subject_id', examSub.id)
        .order('display_order', { ascending: true });
      components = compRows || [];
    }

    const fullMarks = Number(examSub?.full_marks ?? subjectRow.full_marks ?? 100);
    const passMarks = Number(examSub?.pass_marks ?? subjectRow.pass_marks ?? 33);
    const gradingConfig = await resolveExamGradingConfig(db, exam);

    // Load authoritative enrollments for this session & class
    const { data: enrollments } = await (db.from('student_enrollments') as any)
      .select('id, student_id, section_id')
      .eq('session_id', exam.session_id)
      .eq('class_id', exam.class_id);

    const enrollmentByStudent = new Map<string, any>(
      (enrollments || []).map((e: any) => [e.student_id, e])
    );

    const upsertRows: any[] = [];
    for (const entry of entries) {
      const enr = enrollmentByStudent.get(entry.student_id);
      if (!enr) {
        return NextResponse.json(
          { error: 'তালিকাভুক্ত নয় এমন শিক্ষার্থীর নম্বর সংরক্ষণ করা যাবে না।' },
          { status: 400 }
        );
      }

      const isPresent = entry.attendance_status === 'present';
      const isAbsent = entry.attendance_status === 'absent';
      const isExempted = entry.attendance_status === 'exempted';

      let written = isPresent ? Number(entry.written_marks || 0) : 0;
      let mcq = isPresent ? Number(entry.mcq_marks || 0) : 0;
      let practical = isPresent ? Number(entry.practical_marks || 0) : 0;
      let componentTotal = written + mcq + practical;

      const cleanComponentScores: Record<string, number> = {};
      const evalComponents: Array<{
        component_type: string;
        obtained: number;
        full_marks: number;
        pass_marks: number;
      }> = [];

      if (components.length > 0 && entry.component_scores) {
        componentTotal = 0;
        for (const comp of components) {
          const key = comp.component_type;
          const rawScore = isPresent
            ? Number(entry.component_scores[comp.id] ?? entry.component_scores[key] ?? 0)
            : 0;

          if (rawScore < 0 || rawScore > Number(comp.full_marks)) {
            return NextResponse.json(
              {
                error: `${comp.title_bn} অংশের নম্বর (${rawScore}) অনুমোদিত সীমার (0–${comp.full_marks}) বাইরে।`,
              },
              { status: 400 }
            );
          }

          cleanComponentScores[comp.id] = rawScore;
          cleanComponentScores[key] = rawScore;
          componentTotal += rawScore;
          evalComponents.push({
            component_type: key,
            obtained: rawScore,
            full_marks: Number(comp.full_marks),
            pass_marks: Number(comp.pass_marks || 0),
          });
        }

        written =
          Number(cleanComponentScores.written ?? cleanComponentScores.theory ?? written) || 0;
        mcq = Number(cleanComponentScores.mcq ?? mcq) || 0;
        practical = Number(cleanComponentScores.practical ?? practical) || 0;
      } else if (entry.component_scores && Object.keys(entry.component_scores).length > 0) {
        let dynamicSum = 0;
        for (const [k, v] of Object.entries(entry.component_scores)) {
          const num = isPresent ? Number(v || 0) : 0;
          cleanComponentScores[k] = num;
          dynamicSum += num;
        }
        if (dynamicSum > 0) componentTotal = dynamicSum;
      }

      if (isPresent && (componentTotal < 0 || componentTotal > fullMarks)) {
        return NextResponse.json(
          {
            error: `মোট নম্বর (${componentTotal}) বিষয়ের পূর্ণমান (${fullMarks})-এর চেয়ে বেশি হতে পারবে না।`,
          },
          { status: 400 }
        );
      }

      const evalRes = evaluateSubjectGradeV3({
        obtainedMarks: componentTotal,
        fullMarks,
        passMarks,
        attendanceStatus: entry.attendance_status,
        scale: gradingConfig.tiers,
        marksRounding: gradingConfig.marks_rounding,
        passRequiresComponentPass: gradingConfig.pass_requires_component_pass,
        components: evalComponents,
      });

      upsertRows.push({
        exam_id: examId,
        student_id: entry.student_id,
        enrollment_id: entry.enrollment_id || enr.id,
        subject_id: subjectId,
        exam_subject_id: examSub?.id || null,
        written_marks: written,
        mcq_marks: mcq,
        practical_marks: practical,
        component_scores: cleanComponentScores,
        total_marks: evalRes.rounded_marks,
        grade_letter: evalRes.grade_letter,
        gpa_point: evalRes.gpa_point,
        attendance_status: entry.attendance_status,
        is_absent: isAbsent,
        is_exempted: isExempted,
        is_draft: mode === 'draft',
        is_locked: mode === 'submit',
        submitted_at: mode === 'submit' ? new Date().toISOString() : null,
        entered_by: auth.user.id,
        remarks: entry.remarks || null,
        updated_at: new Date().toISOString(),
      });
    }

    const { error: upsertErr } = await (db.from('exam_marks') as any).upsert(upsertRows, {
      onConflict: 'exam_id,student_id,subject_id',
    });

    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 400 });
    }

    // Update exam_subjects tracking status
    const nextSubjectStatus = mode === 'submit' ? 'submitted' : 'draft';
    await (db.from('exam_subjects') as any).upsert(
      {
        exam_id: examId,
        subject_id: subjectId,
        full_marks: fullMarks,
        pass_marks: passMarks,
        is_optional: Boolean(examSub?.is_optional ?? subjectRow.is_optional),
        marks_status: nextSubjectStatus,
        ...(mode === 'submit'
          ? { submitted_by: auth.user.id, submitted_at: new Date().toISOString() }
          : {}),
      },
      { onConflict: 'exam_id,subject_id' }
    );

    if (mode === 'submit' && exam.status === 'draft') {
      await (db.from('exams') as any)
        .update({ status: 'marks_entry', updated_at: new Date().toISOString() })
        .eq('id', examId);
    }

    await recordResultAudit(db, {
      examId,
      subjectId,
      actorUserId: auth.user.id,
      action: mode === 'submit' ? 'MARKS_SUBMITTED' : 'MARKS_DRAFT_SAVED',
      afterData: {
        subjectCode: subjectRow.code,
        count: upsertRows.length,
        mode,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        savedCount: upsertRows.length,
        mode,
        locked: mode === 'submit',
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to save marks.' }, { status: 500 });
  }
}
