'use client';

import React from 'react';
import Image from 'next/image';
import { Award, Printer, X } from 'lucide-react';
import type {
  AcademicSession,
  ExamRecord,
  ExamResultSummary,
  SchoolClass,
  StudentEnrollment,
  StudentRecord,
} from '@/types/erp';

interface StudentTranscriptModalProps {
  student: StudentRecord;
  sessions: AcademicSession[];
  classes: SchoolClass[];
  enrollments: StudentEnrollment[];
  exams: ExamRecord[];
  summaries: ExamResultSummary[];
  onClose: () => void;
}

export function StudentTranscriptModal({
  student,
  sessions,
  classes,
  enrollments,
  exams,
  summaries,
  onClose,
}: StudentTranscriptModalProps) {
  const sessionMap = new Map(sessions.map((s) => [s.id, s]));
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const examMap = new Map(exams.map((e) => [e.id, e]));

  const rows = summaries
    .map((sum) => {
      const ex = examMap.get(sum.exam_id);
      if (!ex) return null;
      const ses = sessionMap.get(ex.session_id);
      const cls = classMap.get(ex.class_id);
      const enr = enrollments.find(
        (e) =>
          e.id === sum.enrollment_id ||
          (e.student_id === student.id && e.session_id === ex.session_id && e.class_id === ex.class_id)
      );
      return { sum, ex, ses, cls, enr };
    })
    .filter(Boolean) as Array<{
    sum: ExamResultSummary;
    ex: ExamRecord;
    ses?: AcademicSession;
    cls?: SchoolClass;
    enr?: StudentEnrollment;
  }>;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Award className="w-4 h-4 text-[#15803D]" />
            <span>পূর্ণাঙ্গ একাডেমিক ইতিহাস / ট্রান্সক্রিপ্ট (PDF)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF সংরক্ষণ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="printable-document p-6 sm:p-8 bg-white text-slate-900 space-y-6">
          <div className="border-b-2 border-[#0F2C59] pb-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-14 h-14 shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="MRHS Crest"
                  fill
                  sizes="56px"
                  referrerPolicy="no-referrer"
                  className="object-contain"
                />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#0F2C59]">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                </h2>
                <div className="text-xs text-slate-600">
                  Madanpur Rahmania High School · EIIN: 112380 · Center Code: 848 · Est. 1937
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded bg-[#0F2C59] text-white text-xs font-bold">
                CUMULATIVE ACADEMIC TRANSCRIPT
              </span>
              <div className="text-[11px] text-slate-500 mt-1">
                মুদ্রণের তারিখ: {new Date().toISOString().split('T')[0]}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            <div className="col-span-2">
              <span className="text-slate-500 block">শিক্ষার্থীর নাম</span>
              <strong className="text-sm text-slate-900">
                {student.full_name_bn} ({student.full_name_en})
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">স্থায়ী স্টুডেন্ট আইডি</span>
              <strong className="font-mono text-[#0F2C59]">{student.student_code}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">জন্ম তারিখ</span>
              <strong className="font-mono">{student.date_of_birth}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2C59]">
              সকল শিক্ষাবর্ষের পরীক্ষার ফলাফল ইতিহাস
            </h3>
            <div className="overflow-x-auto border border-slate-300 rounded-xl">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#0F2C59] text-white">
                  <tr>
                    <th className="px-3 py-2">শিক্ষাবর্ষ</th>
                    <th className="px-3 py-2">শ্রেণি ও রোল</th>
                    <th className="px-3 py-2">পরীক্ষার নাম</th>
                    <th className="px-3 py-2 text-center">প্রাপ্ত / পূর্ণমান</th>
                    <th className="px-3 py-2 text-center">GPA</th>
                    <th className="px-3 py-2 text-center">গ্রেড</th>
                    <th className="px-3 py-2 text-center">মেধাক্রম</th>
                    <th className="px-3 py-2 text-center">অবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        এখনো কোনো প্রকাশিত পরীক্ষার ফলাফল রেকর্ড নেই।
                      </td>
                    </tr>
                  ) : (
                    rows.map(({ sum, ex, ses, cls, enr }) => (
                      <tr key={sum.id}>
                        <td className="px-3 py-2 font-mono font-bold">{ses?.name || '—'}</td>
                        <td className="px-3 py-2">
                          {cls?.name_bn || '—'} {enr ? `(রোল #${enr.roll_number})` : ''}
                        </td>
                        <td className="px-3 py-2 font-semibold">{ex.name_bn}</td>
                        <td className="px-3 py-2 text-center font-mono">
                          {sum.obtained_marks} / {sum.total_full_marks}
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-bold text-[#0F2C59]">
                          {Number(sum.gpa).toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-center font-bold">{sum.grade_letter}</td>
                        <td className="px-3 py-2 text-center font-mono">
                          {sum.merit_position ? `#${sum.merit_position}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-center font-bold uppercase text-emerald-700">
                          {sum.result_status === 'pass' ? 'PASS' : sum.result_status.toUpperCase()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs text-slate-600">
            <div className="border-t border-slate-300 pt-2">একাডেমিক সমন্বয়কারী</div>
            <div className="border-t border-slate-300 pt-2">পরীক্ষা নিয়ন্ত্রক</div>
            <div className="border-t border-slate-300 pt-2 font-semibold text-slate-800">
              প্রধান শিক্ষক
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
