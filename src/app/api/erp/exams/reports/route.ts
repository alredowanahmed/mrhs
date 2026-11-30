import { NextRequest, NextResponse } from 'next/server';
import { verifyServerAuth, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { rankMeritPositions } from '@/lib/erp/grading';
import { resolveExamGradingConfig } from '@/lib/erp/exam-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const examId = req.nextUrl.searchParams.get('examId');
  const sectionId = req.nextUrl.searchParams.get('sectionId');

  if (!examId) {
    return NextResponse.json({ error: 'examId is required.' }, { status: 400 });
  }

  const db = auth.dbClient;

  try {
    const { data: exam } = await (db.from('exams') as any)
      .select('*')
      .eq('id', examId)
      .maybeSingle();

    if (!exam) {
      return NextResponse.json({ error: 'Exam not found.' }, { status: 404 });
    }

    const gradingConfig = await resolveExamGradingConfig(db, exam);

    const [
      { data: sessions },
      { data: classes },
      { data: sections },
      { data: subjects },
      { data: examSubjects },
      { data: enrollments },
      { data: students },
      { data: marks },
      { data: summaries },
    ] = await Promise.all([
      (db.from('academic_sessions') as any).select('*').eq('id', exam.session_id),
      (db.from('school_classes') as any).select('*').eq('id', exam.class_id),
      (db.from('class_sections') as any).select('*').eq('class_id', exam.class_id),
      (db.from('subjects') as any).select('*').order('code', { ascending: true }),
      (db.from('exam_subjects') as any)
        .select('*')
        .eq('exam_id', examId)
        .order('display_order', { ascending: true }),
      (db.from('student_enrollments') as any)
        .select('*')
        .eq('session_id', exam.session_id)
        .eq('class_id', exam.class_id)
        .order('roll_number', { ascending: true }),
      (db.from('students') as any).select('id, student_code, full_name_bn, full_name_en, status'),
      (db.from('exam_marks') as any).select('*').eq('exam_id', examId),
      (db.from('exam_results_summary') as any).select('*').eq('exam_id', examId),
    ]);

    const subjectMap = new Map<string, any>((subjects || []).map((s: any) => [s.id, s]));
    const sectionMap = new Map<string, any>((sections || []).map((s: any) => [s.id, s]));
    const studentMap = new Map<string, any>((students || []).map((s: any) => [s.id, s]));

    // Active subjects in this exam (configured exam_subjects, or fallback to subjects present in marks)
    const activeSubjectIds: string[] =
      examSubjects && examSubjects.length > 0
        ? examSubjects.map((es: any) => es.subject_id)
        : Array.from(new Set((marks || []).map((m: any) => m.subject_id)));

    const reportSubjects = activeSubjectIds
      .map((sid) => {
        const s = subjectMap.get(sid);
        const es = (examSubjects || []).find((x: any) => x.subject_id === sid);
        if (!s) return null;
        return {
          subject_id: sid,
          code: s.code,
          name_bn: s.name_bn,
          name_en: s.name_en,
          full_marks: Number(es?.full_marks ?? s.full_marks ?? 100),
          pass_marks: Number(es?.pass_marks ?? s.pass_marks ?? 33),
          is_optional: Boolean(es?.is_optional ?? s.is_optional),
          marks_status: es?.marks_status || 'pending',
        };
      })
      .filter(Boolean) as any[];

    const targetSectionFilter = sectionId || exam.section_id || null;
    const filteredEnrollments: any[] = ((enrollments || []) as any[]).filter(
      (e: any) => !targetSectionFilter || e.section_id === targetSectionFilter
    );

    const summaryByStudent = new Map<string, any>((summaries || []).map((s: any) => [s.student_id, s]));
    const marksByStudentSubject = new Map<string, any>();
    for (const m of marks || []) {
      marksByStudentSubject.set(`${m.student_id}:${m.subject_id}`, m);
    }

    // Section-aware merit positions using configured tie-breaker
    const sectionMeritMap = rankMeritPositions(
      filteredEnrollments
        .map((e: any) => {
          const sum = summaryByStudent.get(e.student_id);
          if (!sum) return null;
          return {
            student_id: e.student_id,
            gpa: Number(sum.gpa || 0),
            obtained_marks: Number(sum.obtained_marks || 0),
            roll_number: Number(e.roll_number || 0),
            result_status: sum.result_status,
          };
        })
        .filter(Boolean) as any[],
      gradingConfig.tie_breaker_rule
    );

    const tabulationRows = filteredEnrollments.map((enr: any) => {
      const st = studentMap.get(enr.student_id);
      const sum = summaryByStudent.get(enr.student_id);
      const sec = enr.section_id ? sectionMap.get(enr.section_id) : null;

      const subjectMarks: Record<string, any> = {};
      for (const sub of reportSubjects) {
        const m = marksByStudentSubject.get(`${enr.student_id}:${sub.subject_id}`);
        subjectMarks[sub.subject_id] = m
          ? {
              total_marks: Number(m.total_marks || 0),
              written_marks: Number(m.written_marks || 0),
              mcq_marks: Number(m.mcq_marks || 0),
              practical_marks: Number(m.practical_marks || 0),
              grade_letter: m.grade_letter || '—',
              gpa_point: Number(m.gpa_point || 0),
              attendance_status: m.attendance_status || (m.is_absent ? 'absent' : 'present'),
            }
          : null;
      }

      return {
        student_id: enr.student_id,
        student_code: st?.student_code || '—',
        full_name_bn: st?.full_name_bn || 'Student',
        full_name_en: st?.full_name_en || '',
        roll_number: enr.roll_number,
        section_id: enr.section_id || null,
        section_name_bn: sec?.name_bn || 'সাধারণ',
        stream: enr.stream,
        subject_marks: subjectMarks,
        total_full_marks: Number(sum?.total_full_marks || 0),
        obtained_marks: Number(sum?.obtained_marks || 0),
        gpa: Number(sum?.gpa || 0),
        grade_letter: sum?.grade_letter || '—',
        result_status: sum?.result_status || 'pending',
        class_merit_position: sum?.merit_position || null,
        scoped_merit_position: sectionMeritMap.get(enr.student_id) || null,
      };
    });

    const meritList = [...tabulationRows]
      .filter((r) => r.result_status === 'pass')
      .sort(
        (a, b) =>
          (a.scoped_merit_position ?? 999999) - (b.scoped_merit_position ?? 999999) ||
          a.roll_number - b.roll_number
      );

    // Subject performance & weak subject analysis
    const subjectAnalytics = reportSubjects.map((sub) => {
      const entries = filteredEnrollments
        .map((enr: any) => marksByStudentSubject.get(`${enr.student_id}:${sub.subject_id}`))
        .filter((m: any) => m && m.attendance_status !== 'exempted');

      const presentEntries = entries.filter((m: any) => !m.is_absent && m.attendance_status !== 'absent');
      const absentCount = entries.filter((m: any) => m.is_absent || m.attendance_status === 'absent').length;
      const scores = presentEntries.map((m: any) => Number(m.total_marks || 0));
      const passedCount = presentEntries.filter(
        (m: any) => m.grade_letter && m.grade_letter !== 'F' && Number(m.gpa_point || 0) > 0
      ).length;
      const failCount = entries.length - passedCount;
      const highest = scores.length > 0 ? Math.max(...scores) : 0;
      const lowest = scores.length > 0 ? Math.min(...scores) : 0;
      const average =
        scores.length > 0
          ? Math.round((scores.reduce((a: number, b: number) => a + b, 0) / scores.length) * 100) / 100
          : 0;
      const passRate = entries.length > 0 ? Math.round((passedCount / entries.length) * 1000) / 10 : 0;

      return {
        ...sub,
        evaluated_count: entries.length,
        missing_count: Math.max(0, filteredEnrollments.length - entries.length),
        absent_count: absentCount,
        passed_count: passedCount,
        fail_count: failCount,
        highest_marks: highest,
        lowest_marks: lowest,
        average_marks: average,
        pass_rate: passRate,
      };
    });

    const evaluatedSummaries = tabulationRows.filter((r: any) => r.result_status !== 'pending');
    const passCount = evaluatedSummaries.filter((r: any) => r.result_status === 'pass').length;
    const failCount = evaluatedSummaries.filter(
      (r: any) => r.result_status === 'fail' || r.result_status === 'absent'
    ).length;
    const withheldCount = evaluatedSummaries.filter((r: any) => r.result_status === 'withheld').length;
    const avgGpa =
      evaluatedSummaries.length > 0
        ? Math.round(
            (evaluatedSummaries.reduce((a: number, b: any) => a + b.gpa, 0) /
              evaluatedSummaries.length) *
              100
          ) / 100
        : 0;

    return NextResponse.json(
      {
        exam: {
          ...exam,
          session_name: sessions?.[0]?.name || '',
          class_name_bn: classes?.[0]?.name_bn || '',
          class_name_en: classes?.[0]?.name_en || '',
        },
        subjects: reportSubjects,
        tabulation: tabulationRows,
        meritList,
        subjectAnalytics,
        overallStats: {
          enrolledCount: filteredEnrollments.length,
          evaluatedCount: evaluatedSummaries.length,
          passCount,
          failCount,
          withheldCount,
          passRate:
            evaluatedSummaries.length > 0
              ? Math.round((passCount / evaluatedSummaries.length) * 1000) / 10
              : 0,
          averageGpa: avgGpa,
          weakestSubjects: [...subjectAnalytics]
            .filter((s) => s.evaluated_count > 0)
            .sort((a, b) => a.pass_rate - b.pass_rate)
            .slice(0, 3),
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Report generation failed.' }, { status: 500 });
  }
}
