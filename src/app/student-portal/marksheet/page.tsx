'use client';

import React from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { EmptyState, PageHeader, SectionCard, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentMarksheetPage() {
  const { exams, classes, sessions, studentSummaries, setMarksheetSummary, setShowTranscript } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="মার্কশিট ও একাডেমিক ট্রান্সক্রিপ্ট"
        description="প্রতিটি পরীক্ষার অফিশিয়াল মার্কশিট এবং সকল সেশনের সম্মিলিত একাডেমিক ট্রান্সক্রিপ্ট প্রিন্ট/PDF করুন।"
        actions={
          studentSummaries.length > 0 ? (
            <button type="button" onClick={() => setShowTranscript(true)} className={erpBtnPrimary}>
              <Printer className="w-4 h-4" />
              <span>সম্মিলিত ট্রান্সক্রিপ্ট প্রিন্ট</span>
            </button>
          ) : undefined
        }
      />

      {studentSummaries.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="কোনো মার্কশিট এখনো প্রস্তুত নয়"
          description="পরীক্ষার ফলাফল প্রকাশিত হলে এখান থেকে প্রিন্টযোগ্য মার্কশিট সংগ্রহ করা যাবে।"
        />
      ) : (
        <SectionCard title="উপলব্ধ মার্কশিট তালিকা" subtitle="প্রিন্ট বা PDF সংরক্ষণের জন্য যেকোনো পরীক্ষায় ক্লিক করুন">
          <div className="space-y-2.5">
            {studentSummaries.map((sum) => {
              const ex = exams.find((e) => e.id === sum.exam_id);
              const cls = ex ? classes.find((c) => c.id === ex.class_id) : null;
              const ses = ex ? sessions.find((s) => s.id === ex.session_id) : null;
              return (
                <div
                  key={sum.id}
                  className={`${erpSubCard} p-3.5 flex flex-wrap items-center justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#172033]">{ex?.name_bn || 'Exam'}</span>
                      <StatusBadge tone={getSemanticTone(sum.result_status)}>
                        {sum.result_status}
                      </StatusBadge>
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                      {cls?.name_bn || '—'} · {ses?.name || '—'} · GPA {Number(sum.gpa).toFixed(2)} ({sum.grade_letter})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMarksheetSummary(sum)}
                    className={erpBtnSecondary}
                  >
                    <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>মার্কশিট ওপেন করুন</span>
                  </button>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
