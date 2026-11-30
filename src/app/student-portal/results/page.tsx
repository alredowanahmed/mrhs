'use client';

import React, { useMemo, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpCard, erpSelect, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentResultsPage() {
  const {
    sessions,
    classes,
    exams,
    studentSummaries,
    studentPublications,
    setMarksheetSummary,
    setShowTranscript,
  } = useStudentPortal();

  const [sessionFilter, setSessionFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredSummaries = useMemo(() => {
    return studentSummaries.filter((sum) => {
      const ex = exams.find((e) => e.id === sum.exam_id);
      if (!ex) return false;
      if (sessionFilter !== 'all' && ex.session_id !== sessionFilter) return false;
      if (typeFilter !== 'all' && ex.exam_type !== typeFilter) return false;
      return true;
    });
  }, [studentSummaries, exams, sessionFilter, typeFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="প্রকাশিত পরীক্ষার ফলাফল"
        description="প্রতিটি প্রকাশিত পরীক্ষার GPA, লেটার গ্রেড, মেধাক্রম এবং প্রিন্টযোগ্য মার্কশিট দেখুন।"
        actions={
          studentSummaries.length > 0 ? (
            <button type="button" onClick={() => setShowTranscript(true)} className={erpBtnPrimary}>
              <Printer className="w-4 h-4" />
              <span>পূর্ণাঙ্গ ট্রান্সক্রিপ্ট (PDF)</span>
            </button>
          ) : undefined
        }
      />

      {studentPublications.length > 0 && (
        <SectionCard title="ফলাফল প্রকাশের বিজ্ঞপ্তি">
          <div className="space-y-2">
            {studentPublications.slice(0, 3).map((pub) => {
              const ex = exams.find((e) => e.id === pub.exam_id);
              return (
                <div key={pub.id} className={`${erpSubCard} p-3 text-xs flex flex-wrap items-center justify-between gap-2`}>
                  <span className="font-medium text-[#172033]">
                    {pub.announcement_bn || `${ex?.name_bn || 'পরীক্ষা'}-এর ফলাফল প্রকাশিত হয়েছে`}
                  </span>
                  {pub.published_at && (
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {String(pub.published_at).split('T')[0]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* Filter Bar */}
      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-wrap items-center gap-3`}>
        <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} className={erpSelect}>
          <option value="all">সকল শিক্ষাবর্ষ</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={erpSelect}>
          <option value="all">সকল পরীক্ষার ধরন</option>
          <option value="class_test">Class Test</option>
          <option value="monthly">Monthly</option>
          <option value="mid_term">Mid-Term</option>
          <option value="half_yearly">Half-Yearly</option>
          <option value="pre_test">Pre-Test</option>
          <option value="test">Test Exam</option>
          <option value="final">Final</option>
          <option value="annual">Annual</option>
        </select>
      </div>

      {filteredSummaries.length === 0 ? (
        <EmptyState
          icon={Award}
          title="কোনো প্রকাশিত ফলাফল পাওয়া যায়নি"
          description="নির্বাচিত ফিল্টার অনুযায়ী কোনো প্রকাশিত পরীক্ষার ফলাফল নেই।"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSummaries.map((sum) => {
            const ex = exams.find((e) => e.id === sum.exam_id);
            const ses = ex ? sessions.find((s) => s.id === ex.session_id) : null;
            const cls = ex ? classes.find((c) => c.id === ex.class_id) : null;
            return (
              <div key={sum.id} className={`${erpCard} p-4 sm:p-5 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#172033]">{ex?.name_bn || 'Exam Result'}</div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      {cls?.name_bn || '—'} · শিক্ষাবর্ষ {ses?.name || '—'}
                    </div>
                  </div>
                  <StatusBadge tone={getSemanticTone(sum.result_status)}>
                    {sum.result_status === 'pass' ? 'উত্তীর্ণ' : sum.result_status}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className={`${erpSubCard} p-2.5`}>
                    <div className="text-[11px] text-[#64748B]">GPA</div>
                    <div className="text-base font-bold font-mono text-[#15803D] tabular-nums">
                      {Number(sum.gpa).toFixed(2)}
                    </div>
                  </div>
                  <div className={`${erpSubCard} p-2.5`}>
                    <div className="text-[11px] text-[#64748B]">গ্রেড</div>
                    <div className="text-base font-bold text-[#172033]">{sum.grade_letter}</div>
                  </div>
                  <div className={`${erpSubCard} p-2.5`}>
                    <div className="text-[11px] text-[#64748B]">মোট নম্বর</div>
                    <div className="text-sm font-bold font-mono text-[#172033] tabular-nums">
                      {sum.obtained_marks}/{sum.total_full_marks}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">
                    {sum.merit_position ? `মেধাক্রম: #${sum.merit_position}` : 'মেধাক্রম প্রযোজ্য নয়'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMarksheetSummary(sum)}
                    className={`${erpBtnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>মার্কশিট প্রিন্ট</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
