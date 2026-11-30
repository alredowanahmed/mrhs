'use client';

import React, { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatCard, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
import {
  erpCard,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function TeacherResultsPage() {
  const { accessibleExams, summaries, students, enrollments, classes, sessions } = useTeacherPortal();
  const [selectedId, setSelectedId] = useState('');

  const activeExamId = useMemo(() => {
    if (selectedId && accessibleExams.some((e) => e.id === selectedId)) return selectedId;
    return accessibleExams[0]?.id || '';
  }, [selectedId, accessibleExams]);

  const examSummaries = useMemo(
    () =>
      summaries
        .filter((s) => s.exam_id === activeExamId)
        .sort((a, b) => (a.merit_position ?? 9999) - (b.merit_position ?? 9999)),
    [summaries, activeExamId]
  );

  const passCount = examSummaries.filter((s) => s.result_status === 'pass').length;
  const failCount = examSummaries.filter((s) => s.result_status === 'fail').length;
  const avgGpa =
    examSummaries.length > 0
      ? (examSummaries.reduce((acc, s) => acc + Number(s.gpa || 0), 0) / examSummaries.length).toFixed(2)
      : '0.00';

  return (
    <div className="space-y-6">
      <PageHeader
        title="পরীক্ষার ফলাফল সারসংক্ষেপ"
        description="প্রকাশিত ও প্রস্তুতকৃত পরীক্ষার শ্রেণিভিত্তিক জিপিএ, গ্রেড ও মেধাক্রম দেখুন"
      />

      {accessibleExams.length === 0 ? (
        <EmptyState
          icon={Award}
          title="কোনো পরীক্ষা পাওয়া যায়নি"
          description="আপনার নির্ধারিত পরীক্ষার ফলাফল তৈরি হলে এখানে প্রদর্শিত হবে।"
        />
      ) : (
        <>
          <div className={`${erpCard} p-4 flex flex-wrap items-center gap-3`}>
            <select
              value={activeExamId}
              onChange={(e) => setSelectedId(e.target.value)}
              className={`${erpSelect} flex-1 min-w-[260px]`}
            >
              {accessibleExams.map((ex) => {
                const cls = classes.find((c) => c.id === ex.class_id);
                const ses = sessions.find((s) => s.id === ex.session_id);
                return (
                  <option key={ex.id} value={ex.id}>
                    {ex.name_bn} — {cls?.name_bn || ''} ({ses?.name || ''})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="মোট ফলাফল" value={examSummaries.length} />
            <StatCard label="উত্তীর্ণ" value={passCount} tone="green" />
            <StatCard label="অনুত্তীর্ণ" value={failCount} tone={failCount > 0 ? 'error' : 'neutral'} />
            <StatCard label="গড় জিপিএ" value={avgGpa} tone="green" />
          </div>

          {examSummaries.length === 0 ? (
            <EmptyState
              icon={Award}
              title="এখনো ফলাফল প্রক্রিয়াকরণ হয়নি"
              description="অ্যাডমিন পোর্টাল থেকে ফলাফল ক্যালকুলেশন সম্পন্ন হলে এখানে মেধাক্রম দেখা যাবে।"
            />
          ) : (
            <div className={erpTableWrap}>
              <table className={erpTable}>
                <thead className={erpThead}>
                  <tr>
                    <th className={erpTh}>মেধাক্রম</th>
                    <th className={erpTh}>রোল</th>
                    <th className={erpTh}>শিক্ষার্থী</th>
                    <th className={erpTh}>প্রাপ্ত নম্বর</th>
                    <th className={erpTh}>GPA</th>
                    <th className={erpTh}>গ্রেড</th>
                    <th className={erpTh}>ফলাফল</th>
                  </tr>
                </thead>
                <tbody>
                  {examSummaries.map((sum) => {
                    const st = students.find((s) => s.id === sum.student_id);
                    const enr = enrollments.find((e) => e.id === sum.enrollment_id);
                    return (
                      <tr key={sum.id} className={erpTr}>
                        <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                          {sum.merit_position ? `#${sum.merit_position}` : '—'}
                        </td>
                        <td className={`${erpTd} font-mono tabular-nums`}>
                          {enr ? `#${enr.roll_number}` : '—'}
                        </td>
                        <td className={erpTd}>
                          <div className="font-semibold text-[#172033]">
                            {st?.full_name_bn || '—'}
                          </div>
                          <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                            {st?.student_code || ''}
                          </div>
                        </td>
                        <td className={`${erpTd} font-mono font-semibold tabular-nums`}>
                          {sum.obtained_marks} / {sum.total_full_marks}
                        </td>
                        <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                          {Number(sum.gpa).toFixed(2)}
                        </td>
                        <td className={`${erpTd} font-mono font-bold`}>{sum.grade_letter}</td>
                        <td className={erpTd}>
                          <StatusBadge tone={getSemanticTone(sum.result_status)}>
                            {sum.result_status}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
