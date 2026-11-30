'use client';

import React from 'react';
import { History, Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function StudentExamHistoryPage() {
  const {
    sessions,
    classes,
    sections,
    exams,
    studentEnrollments,
    studentSummaries,
    setMarksheetSummary,
    setShowTranscript,
  } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="একাডেমিক ও পরীক্ষার ইতিহাস"
        description="সেশনভিত্তিক রোল নম্বর, প্রমোশন ইতিহাস এবং পূর্ববর্তী সকল পরীক্ষার ফলাফল।"
        actions={
          studentSummaries.length > 0 ? (
            <button type="button" onClick={() => setShowTranscript(true)} className={erpBtnPrimary}>
              <Printer className="w-4 h-4" />
              <span>পূর্ণাঙ্গ ট্রান্সক্রিপ্ট</span>
            </button>
          ) : undefined
        }
      />

      {/* Enrollment History */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-[#172033]">শিক্ষাবর্ষ ও রোল ইতিহাস (Session Enrollments)</h2>
        {studentEnrollments.length === 0 ? (
          <EmptyState icon={History} title="কোনো সেশন এনরোলমেন্ট ইতিহাস নেই" />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>শিক্ষাবর্ষ</th>
                  <th className={erpTh}>শ্রেণি ও শাখা</th>
                  <th className={erpTh}>বিভাগ (Stream)</th>
                  <th className={erpTh}>রোল নম্বর</th>
                  <th className={erpTh}>অবস্থা</th>
                </tr>
              </thead>
              <tbody>
                {studentEnrollments.map((enr) => {
                  const ses = sessions.find((s) => s.id === enr.session_id);
                  const cls = classes.find((c) => c.id === enr.class_id);
                  const sec = sections.find((s) => s.id === enr.section_id);
                  return (
                    <tr key={enr.id} className={erpTr}>
                      <td className={`${erpTd} font-mono font-bold tabular-nums`}>{ses?.name || '—'}</td>
                      <td className={erpTd}>
                        {cls?.name_bn || '—'} {sec ? `(${sec.name_bn})` : ''}
                      </td>
                      <td className={erpTd}>{enr.stream}</td>
                      <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                        #{enr.roll_number}
                      </td>
                      <td className={erpTd}>
                        <StatusBadge tone={getSemanticTone(enr.enrollment_status)}>
                          {enr.enrollment_status}
                        </StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exam History Table */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-[#172033]">সকল পরীক্ষার ফলাফলের ইতিহাস</h2>
        {studentSummaries.length === 0 ? (
          <EmptyState
            icon={History}
            title="কোনো পরীক্ষার ফলাফল নেই"
            description="প্রকাশিত পরীক্ষাসমূহের তালিকা এখানে প্রদর্শিত হবে।"
          />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>পরীক্ষার নাম</th>
                  <th className={erpTh}>শ্রেণি ও সেশন</th>
                  <th className={erpTh}>প্রাপ্ত নম্বর</th>
                  <th className={erpTh}>GPA / গ্রেড</th>
                  <th className={erpTh}>মেধাক্রম</th>
                  <th className={erpTh}>মার্কশিট</th>
                </tr>
              </thead>
              <tbody>
                {studentSummaries.map((sum) => {
                  const ex = exams.find((e) => e.id === sum.exam_id);
                  const ses = ex ? sessions.find((s) => s.id === ex.session_id) : null;
                  const cls = ex ? classes.find((c) => c.id === ex.class_id) : null;
                  return (
                    <tr key={sum.id} className={erpTr}>
                      <td className={`${erpTd} font-semibold text-[#172033]`}>{ex?.name_bn || '—'}</td>
                      <td className={`${erpTd} text-[#64748B]`}>
                        {cls?.name_bn || '—'} · {ses?.name || '—'}
                      </td>
                      <td className={`${erpTd} font-mono tabular-nums`}>
                        {sum.obtained_marks}/{sum.total_full_marks}
                      </td>
                      <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                        {Number(sum.gpa).toFixed(2)} ({sum.grade_letter})
                      </td>
                      <td className={`${erpTd} font-mono tabular-nums`}>
                        {sum.merit_position ? `#${sum.merit_position}` : '—'}
                      </td>
                      <td className={erpTd}>
                        <button
                          type="button"
                          onClick={() => setMarksheetSummary(sum)}
                          className={`${erpBtnSecondary} min-h-[32px] px-2.5 py-1`}
                        >
                          <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>দেখুন</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
