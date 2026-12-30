import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import {
  evaluateOverallResultV3,
  evaluateSubjectGradeV3,
  rankMeritPositions,
} from '@/lib/erp/grading';
import { recordAuditLog } from '@/lib/erp/audit';
import { recordResultAudit, resolveExamGradingConfig } from '@/lib/erp/exam-helpers';

export const dynamic = 'force-dynamic';

const ExamWorkflowSchema = z.object({
  examId: z.string().uuid(),
  action: z.enum([
    'calculate',
    'calculate_only',
    'submit_for_approval',
    'review',
    'approve',
    'publish',
    'withdraw',
    'reopen_subject',
    'correct_published',
  ]),
  reason: z.string().max(500).optional(),
  subjectId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  scheduledPublishAt: z.string().nullable().optional(),
  announcementBn: z.string().max(500).optional(),
  announcementEn: z.string().max(500).optional(),
  correction: z
    .object({
      written_marks: z.coerce.number().min(0).max(500).default(0),
      mcq_marks: z.coerce.number().min(0).max(500).default(0),
      practical_marks: z.coerce.number().min(0).max(500).default(0),
      component_scores: z.record(z.string(), z.coerce.number().min(0).max(500)).optional(),
      attendance_status: z.enum(['present', 'absent', 'exempted', 'withheld']).default('present'),
    })
    .optional(),
});

async function recalculateExamResults(db: any, exam: any, nextApprovalStatus?: string, publishedAt?: string | null) {
  const gradingConfig = await resolveExamGradingConfig(db, exam);

  const [
    { data: subjects },
    { data: examSubjects },
    { data: marks },
    { data: enrollments },
  ] = await Promise.all([
    (db.from('subjects') as any).select('*'),
    (db.from('exam_subjects') as any).select('*').eq('exam_id', exam.id),
    (db.from('exam_marks') as any).select('*').eq('exam_id', exam.id),
    (db.from('student_enrollments') as any)
      .select('*')
      .eq('session_id', exam.session_id)
      .eq('class_id', exam.class_id),
  ]);

  const examSubIds = (examSubjects || []).map((s: any) => s.id);
  let componentsByExamSubId = new Map<string, any[]>();
  if (examSubIds.length > 0) {
    const { data: compRows } = await (db.from('exam_assessment_components') as any)
      .select('*')
      .in('exam_subject_id', examSubIds);
    for (const c of compRows || []) {
      const list = componentsByExamSubId.get(c.exam_subject_id) || [];
      list.push(c);
      componentsByExamSubId.set(c.exam_subject_id, list);
    }
  }

  const subjectMap = new Map<string, any>((subjects || []).map((s: any) => [s.id, s]));
  const examSubMap = new Map<string, any>((examSubjects || []).map((es: any) => [es.subject_id, es]));
  const enrollmentByStudent = new Map<string, any>(
    (enrollments || []).map((e: any) => [e.student_id, e])
  );

  const marksByStudent = new Map<string, any[]>();
  const missingEntries: Array<{ studentId: string; subjectId: string }> = [];

  for (const m of marks || []) {
    const subj = subjectMap.get(m.subject_id);
    const examSub = examSubMap.get(m.subject_id);
    const fullMarks = Number(examSub?.full_marks ?? subj?.full_marks ?? 100);
    const passMarks = Number(examSub?.pass_marks ?? subj?.pass_marks ?? 33);
    const isOptional = Boolean(examSub?.is_optional ?? subj?.is_optional ?? false);

    const attendanceStatus: 'present' | 'absent' | 'exempted' | 'withheld' =
      m.attendance_status || (m.is_exempted ? 'exempted' : m.is_absent ? 'absent' : 'present');

    const compConfigs = examSub?.id ? componentsByExamSubId.get(examSub.id) || [] : [];
    const compScores = m.component_scores && typeof m.component_scores === 'object' ? m.component_scores : {};

    let rawTotal =
      Number(m.written_marks || 0) + Number(m.mcq_marks || 0) + Number(m.practical_marks || 0);
    const evalComponents: Array<{
      component_type: string;
      obtained: number;
      full_marks: number;
      pass_marks: number;
    }> = [];

    if (compConfigs.length > 0 && Object.keys(compScores).length > 0) {
      let sum = 0;
      for (const cc of compConfigs) {
        const val = Number(compScores[cc.id] ?? compScores[cc.component_type] ?? 0);
        sum += val;
        evalComponents.push({
          component_type: cc.component_type,
          obtained: val,
          full_marks: Number(cc.full_marks),
          pass_marks: Number(cc.pass_marks || 0),
        });
      }
      if (sum > 0 || attendanceStatus === 'present') {
        rawTotal = sum;
      }
    }

    const evalRes = evaluateSubjectGradeV3({
      obtainedMarks: rawTotal,
      fullMarks,
      passMarks,
      attendanceStatus,
      scale: gradingConfig.tiers,
      marksRounding: gradingConfig.marks_rounding,
      passRequiresComponentPass: gradingConfig.pass_requires_component_pass,
      components: evalComponents,
    });

    await (db.from('exam_marks') as any)
      .update({
        total_marks: evalRes.rounded_marks,
        grade_letter: evalRes.grade_letter,
        gpa_point: evalRes.gpa_point,
        attendance_status: attendanceStatus,
        is_absent: attendanceStatus === 'absent',
        is_exempted: attendanceStatus === 'exempted',
        enrollment_id: m.enrollment_id || enrollmentByStudent.get(m.student_id)?.id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', m.id);

    const list = marksByStudent.get(m.student_id) || [];
    list.push({
      gpa_point: evalRes.gpa_point,
      grade_letter: evalRes.grade_letter,
      is_optional: isOptional,
      obtained_marks: evalRes.rounded_marks,
      full_marks: fullMarks,
      attendance_status: attendanceStatus,
      passed: evalRes.passed,
    });
    marksByStudent.set(m.student_id, list);
  }

  // Diagnostic check: missing subject marks for enrolled students
  const filteredEnrollments = (enrollments || []).filter(
    (e: any) => !exam.section_id || e.section_id === exam.section_id
  );
  const existingMarkSet = new Set((marks || []).map((m: any) => `${m.student_id}:${m.subject_id}`));
  for (const enr of filteredEnrollments) {
    for (const es of examSubjects || []) {
      if (!existingMarkSet.has(`${enr.student_id}:${es.subject_id}`)) {
        missingEntries.push({ studentId: enr.student_id, subjectId: es.subject_id });
      }
    }
  }

  const summaries: Array<{
    student_id: string;
    enrollment_id: string | null;
    section_id: string | null;
    roll_number: number | null;
    total_full_marks: number;
    obtained_marks: number;
    gpa: number;
    optional_bonus_gpa: number;
    grade_letter: string;
    result_status: 'pass' | 'fail' | 'withheld' | 'absent';
    passed_subject_count: number;
    failed_subject_count: number;
    absent_subject_count: number;
    exempted_subject_count: number;
  }> = [];

  for (const [studentId, subjRows] of marksByStudent.entries()) {
    const enr = enrollmentByStudent.get(studentId);
    const overall = evaluateOverallResultV3(subjRows, gradingConfig);
    summaries.push({
      student_id: studentId,
      enrollment_id: enr?.id || null,
      section_id: enr?.section_id || exam.section_id || null,
      roll_number: enr?.roll_number ?? null,
      ...overall,
    });
  }

  const meritMap = rankMeritPositions(
    summaries.map((s) => ({
      student_id: s.student_id,
      gpa: s.gpa,
      obtained_marks: s.obtained_marks,
      roll_number: s.roll_number,
      result_status: s.result_status,
    })),
    gradingConfig.tie_breaker_rule
  );

  const summaryApprovalStatus =
    nextApprovalStatus ||
    (exam.status === 'published'
      ? 'published'
      : exam.status === 'approved'
      ? 'approved'
      : exam.status === 'reviewed'
      ? 'reviewed'
      : exam.status === 'submitted_for_approval'
      ? 'submitted'
      : 'pending');

  for (const s of summaries) {
    await (db.from('exam_results_summary') as any).upsert(
      {
        exam_id: exam.id,
        student_id: s.student_id,
        enrollment_id: s.enrollment_id,
        section_id: s.section_id,
        total_full_marks: s.total_full_marks,
        obtained_marks: s.obtained_marks,
        gpa: s.gpa,
        optional_bonus_gpa: s.optional_bonus_gpa,
        grade_letter: s.grade_letter,
        merit_position: meritMap.get(s.student_id) || null,
        passed_subject_count: s.passed_subject_count,
        failed_subject_count: s.failed_subject_count,
        absent_subject_count: s.absent_subject_count,
        exempted_subject_count: s.exempted_subject_count,
        result_status: s.result_status,
        approval_status: summaryApprovalStatus,
        ...(publishedAt !== undefined ? { published_at: publishedAt } : {}),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'exam_id,student_id' }
    );
  }

  return {
    studentsEvaluated: summaries.length,
    missingMarksCount: missingEntries.length,
    gradingScaleName: gradingConfig.name || 'BISE Dhaka Default',
  };
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ExamWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid exam workflow request.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      examId,
      action,
      reason,
      subjectId,
      studentId,
      sectionId,
      scheduledPublishAt,
      announcementBn,
      announcementEn,
      correction,
    } = parsed.data;

    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    const adminOnlyActions = [
      'review',
      'approve',
      'publish',
      'withdraw',
      'reopen_subject',
      'correct_published',
    ];
    if (adminOnlyActions.includes(action) && !isAdmin) {
      return NextResponse.json(
        { error: 'Only authorized Administrators can review, approve, publish, withdraw, or correct results.' },
        { status: 403 }
      );
    }

    const db = auth.dbClient;
    const { data: exam, error: examErr } = await (db.from('exams') as any)
      .select('*')
      .eq('id', examId)
      .single();

    if (examErr || !exam) {
      return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });
    }

    // 1. Reopen a specific subject's marks for correction
    if (action === 'reopen_subject') {
      if (!subjectId || !reason?.trim()) {
        return NextResponse.json(
          { error: 'বিষয় পুনরায় খোলার জন্য বিষয় এবং কারণ উল্লেখ করা বাধ্যতামূলক।' },
          { status: 400 }
        );
      }

      await (db.from('exam_subjects') as any)
        .update({ marks_status: 'reopened' })
        .eq('exam_id', examId)
        .eq('subject_id', subjectId);

      await (db.from('exam_marks') as any)
        .update({ is_locked: false, is_draft: true, updated_at: new Date().toISOString() })
        .eq('exam_id', examId)
        .eq('subject_id', subjectId);

      if (['submitted_for_approval', 'reviewed', 'approved'].includes(exam.status)) {
        await (db.from('exams') as any)
          .update({ status: 'marks_entry', is_locked: false, updated_at: new Date().toISOString() })
          .eq('id', examId);
      }

      await recordResultAudit(db, {
        examId,
        subjectId,
        actorUserId: auth.user.id,
        action: 'MARKS_REOPENED',
        reason: reason.trim(),
      });

      return NextResponse.json({ ok: true, status: 'marks_entry', reopenedSubjectId: subjectId }, { status: 200 });
    }

    // 2. Withdraw published results safely with reason
    if (action === 'withdraw') {
      if (!reason?.trim()) {
        return NextResponse.json(
          { error: 'ফলাফল প্রত্যাহারের জন্য স্পষ্ট কারণ উল্লেখ করা বাধ্যতামূলক।' },
          { status: 400 }
        );
      }
      const nowIso = new Date().toISOString();

      await (db.from('exams') as any)
        .update({
          status: 'withdrawn',
          is_locked: false,
          withdrawn_at: nowIso,
          withdrawal_reason: reason.trim(),
          updated_at: nowIso,
        })
        .eq('id', examId);

      await (db.from('exam_results_summary') as any)
        .update({ approval_status: 'withdrawn', updated_at: nowIso })
        .eq('exam_id', examId);

      await (db.from('result_publications') as any)
        .update({
          status: 'withdrawn',
          withdrawn_at: nowIso,
          withdrawn_by: auth.user.id,
          withdrawal_reason: reason.trim(),
        })
        .eq('exam_id', examId)
        .eq('status', 'published');

      await recordResultAudit(db, {
        examId,
        actorUserId: auth.user.id,
        action: 'RESULT_WITHDRAWN',
        reason: reason.trim(),
        beforeData: { status: exam.status },
        afterData: { status: 'withdrawn' },
      });

      return NextResponse.json({ ok: true, status: 'withdrawn' }, { status: 200 });
    }

    // 3. Controlled Post-Publish Correction (mandatory reason + immutable before/after snapshot)
    if (action === 'correct_published') {
      if (!studentId || !subjectId || !correction || !reason?.trim()) {
        return NextResponse.json(
          { error: 'প্রকাশিত ফলাফল সংশোধনের জন্য শিক্ষার্থী, বিষয়, সংশোধিত নম্বর এবং কারণ বাধ্যতামূলক।' },
          { status: 400 }
        );
      }

      const [{ data: existingMark }, { data: examSub }, { data: subjectRow }] = await Promise.all([
        (db.from('exam_marks') as any)
          .select('*')
          .eq('exam_id', examId)
          .eq('student_id', studentId)
          .eq('subject_id', subjectId)
          .maybeSingle(),
        (db.from('exam_subjects') as any)
          .select('*')
          .eq('exam_id', examId)
          .eq('subject_id', subjectId)
          .maybeSingle(),
        (db.from('subjects') as any).select('*').eq('id', subjectId).maybeSingle(),
      ]);

      const fullMarks = Number(examSub?.full_marks ?? subjectRow?.full_marks ?? 100);
      const isPresent = correction.attendance_status === 'present';
      const newTotal = isPresent
        ? Number(correction.written_marks || 0) +
          Number(correction.mcq_marks || 0) +
          Number(correction.practical_marks || 0)
        : 0;

      if (isPresent && (newTotal < 0 || newTotal > fullMarks)) {
        return NextResponse.json(
          { error: `সংশোধিত মোট নম্বর (${newTotal}) পূর্ণমান (${fullMarks})-এর বাইরে।` },
          { status: 400 }
        );
      }

      const nowIso = new Date().toISOString();
      await (db.from('exam_marks') as any).upsert(
        {
          exam_id: examId,
          student_id: studentId,
          subject_id: subjectId,
          exam_subject_id: examSub?.id || null,
          written_marks: isPresent ? correction.written_marks : 0,
          mcq_marks: isPresent ? correction.mcq_marks : 0,
          practical_marks: isPresent ? correction.practical_marks : 0,
          component_scores: correction.component_scores || {},
          total_marks: newTotal,
          attendance_status: correction.attendance_status,
          is_absent: correction.attendance_status === 'absent',
          is_exempted: correction.attendance_status === 'exempted',
          is_draft: false,
          is_locked: true,
          entered_by: auth.user.id,
          updated_at: nowIso,
        },
        { onConflict: 'exam_id,student_id,subject_id' }
      );

      const calcRes = await recalculateExamResults(
        db,
        exam,
        exam.status === 'published' ? 'published' : 'approved',
        exam.published_at || null
      );

      await (db.from('exam_results_summary') as any)
        .update({
          correction_reason: reason.trim(),
          corrected_by: auth.user.id,
          corrected_at: nowIso,
        })
        .eq('exam_id', examId)
        .eq('student_id', studentId);

      await recordResultAudit(db, {
        examId,
        studentId,
        subjectId,
        actorUserId: auth.user.id,
        action: 'POST_PUBLISH_CORRECTION',
        reason: reason.trim(),
        beforeData: existingMark
          ? {
              written_marks: existingMark.written_marks,
              mcq_marks: existingMark.mcq_marks,
              practical_marks: existingMark.practical_marks,
              total_marks: existingMark.total_marks,
              attendance_status: existingMark.attendance_status,
            }
          : null,
        afterData: {
          written_marks: correction.written_marks,
          mcq_marks: correction.mcq_marks,
          practical_marks: correction.practical_marks,
          total_marks: newTotal,
          attendance_status: correction.attendance_status,
        },
      });

      return NextResponse.json(
        { ok: true, status: exam.status, ...calcRes, processedStudents: calcRes.studentsEvaluated },
        { status: 200 }
      );
    }

    // 4. Prevent silent recalculation overwrites on already published results
    if (exam.status === 'published' && (action === 'calculate' || action === 'calculate_only')) {
      return NextResponse.json(
        {
          error:
            'প্রকাশিত ফলাফল নীরবে পরিবর্তন করা যাবে না। সংশোধনের জন্য অনুমোদিত "ফলাফল সংশোধন" বা "প্রত্যাহার" প্রক্রিয়া ব্যবহার করুন।',
        },
        { status: 409 }
      );
    }

    // Map workflow transitions
    const nextSummaryStatus =
      action === 'publish'
        ? 'published'
        : action === 'approve'
        ? 'approved'
        : action === 'review'
        ? 'reviewed'
        : action === 'submit_for_approval'
        ? 'submitted'
        : undefined;

    const nextExamStatus =
      action === 'publish'
        ? 'published'
        : action === 'approve'
        ? 'approved'
        : action === 'review'
        ? 'reviewed'
        : action === 'submit_for_approval'
        ? 'submitted_for_approval'
        : exam.status;

    const nowIso = new Date().toISOString();
    const publishedAt =
      action === 'publish'
        ? scheduledPublishAt && new Date(scheduledPublishAt).getTime() > Date.now()
          ? new Date(scheduledPublishAt).toISOString()
          : nowIso
        : exam.published_at;

    const calcRes = await recalculateExamResults(db, exam, nextSummaryStatus, action === 'publish' ? publishedAt : undefined);

    const examUpdates: Record<string, unknown> = {
      status: nextExamStatus,
      updated_at: nowIso,
    };
    if (action === 'review') {
      examUpdates.reviewed_by = auth.user.id;
      examUpdates.reviewed_at = nowIso;
    }
    if (action === 'approve' || action === 'publish') {
      examUpdates.approved_by = auth.user.id;
      examUpdates.is_locked = true;
      await (db.from('exam_marks') as any)
        .update({ is_locked: true, is_draft: false })
        .eq('exam_id', examId);
      await (db.from('exam_subjects') as any)
        .update({ marks_status: 'approved' })
        .eq('exam_id', examId);
    }
    if (action === 'publish') {
      examUpdates.published_at = publishedAt;
      examUpdates.scheduled_publish_at = scheduledPublishAt || null;
      examUpdates.withdrawn_at = null;
      examUpdates.withdrawal_reason = null;
    }

    await (db.from('exams') as any).update(examUpdates).eq('id', examId);

    if (action === 'publish') {
      const isFutureSchedule = scheduledPublishAt && new Date(scheduledPublishAt).getTime() > Date.now();
      await (db.from('result_publications') as any).insert({
        exam_id: examId,
        session_id: exam.session_id,
        class_id: exam.class_id,
        section_id: sectionId || exam.section_id || null,
        status: isFutureSchedule ? 'scheduled' : 'published',
        scheduled_at: scheduledPublishAt || null,
        published_at: publishedAt,
        published_by: auth.user.id,
        announcement_bn:
          announcementBn || `${exam.name_bn} — আনুষ্ঠানিক ফলাফল প্রকাশিত হয়েছে।`,
        announcement_en:
          announcementEn || `${exam.name_en} — Official results have been published.`,
      });

      if (!isFutureSchedule && calcRes.studentsEvaluated > 0) {
        const resultTitle = `${exam.name_bn} — ফলাফল প্রকাশিত হয়েছে`;
        const resultBody =
          announcementBn ||
          'শিক্ষার্থী ও অভিভাবক পোর্টালে ফলাফল এবং PDF মার্কশিট এখন দেখা যাবে।';
        await (db.from('portal_notifications') as any).insert({
          target_role: 'student',
          title_bn: resultTitle,
          title_en: `${exam.name_en} — Results Published`,
          body: resultBody,
          link_url: '/student-portal',
        });

        try {
          const { queueSchoolAlerts } = await import('@/lib/erp/alerts');
          await queueSchoolAlerts(
            db,
            [
              {
                eventType: 'result_published',
                channel: 'sms_only',
                targetRole: 'guardian',
                titleBn: resultTitle,
                messageBn: `${resultTitle}। ${resultBody} — মদনপুর রহমানিয়া উচ্চ বিদ্যালয়`,
                createdBy: auth.user.id,
                metadata: { examId, studentsEvaluated: calcRes.studentsEvaluated },
              },
            ],
            { alsoInAppNotification: false }
          );
        } catch {
          // Non-blocking alert queue
        }
      }
    }

    await recordResultAudit(db, {
      examId,
      actorUserId: auth.user.id,
      action: `EXAM_WORKFLOW_${action.toUpperCase()}`,
      reason: reason || null,
      beforeData: { status: exam.status },
      afterData: {
        status: nextExamStatus,
        studentsEvaluated: calcRes.studentsEvaluated,
        missingMarksCount: calcRes.missingMarksCount,
      },
    });

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: `EXAM_WORKFLOW_${action.toUpperCase()}`,
      entityType: 'exams',
      entityId: examId,
      metadata: {
        studentsEvaluated: calcRes.studentsEvaluated,
        nextExamStatus,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        studentsEvaluated: calcRes.studentsEvaluated,
        processedStudents: calcRes.studentsEvaluated,
        missingMarksCount: calcRes.missingMarksCount,
        gradingScaleName: calcRes.gradingScaleName,
        status: nextExamStatus,
        publishedAt,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Exam calculation failed' }, { status: 500 });
  }
}
