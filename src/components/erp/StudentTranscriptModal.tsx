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
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="print-modal-panel w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Award className="w-4 h-4 text-[#15803D]" />
            <span>পূর্ণাঙ্গ একাডেমিক ইতিহাস / ট্রান্সক্রিপ্ট (A4 PDF)</span>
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

        <div className="printable-document print-transcript print-document-frame p-6 sm:p-8 bg-white text-slate-900 space-y-5 print:space-y-4">
          <div className="print-keep-together border-b-2 border-[#0F2C59] pb-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="relative w-14 h-14 print:w-12 print:h-12 shrink-0">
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
                <h2 className="text-xl print:text-[16pt] font-bold tracking-tight text-[#0F2C59] leading-tight">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                </h2>
                <div className="text-xs print:text-[8.5pt] font-semibold text-slate-700">
                  Madanpur Rahmania High School · EIIN: 112380 · Center Code: 848 · Est. 1937
                </div>
                <div className="text-[11px] print:text-[8pt] text-slate-600 mt-0.5">
                  মদনপুর, বন্দর, নারায়ণগঞ্জ · মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা
                </div>
              </div>
            </div>
            <div className="text-center sm:text-right shrink-0">
              <span className="inline-block px-3 py-1 rounded bg-[#0F2C59] text-white text-[11px] print:text-[8pt] font-bold tracking-wider uppercase">
                Cumulative Academic Transcript
              </span>
              <div className="text-[11px] print:text-[7.5pt] text-slate-500 mt-1 tabular-nums">
                মুদ্রণের তারিখ: {new Date().toISOString().split('T')[0]}
              </div>
            </div>
          </div>

          <div className="print-keep-together grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-lg p-3.5 print:p-2.5 text-xs print:text-[8.5pt]">
            <div className="col-span-2">
              <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                শিক্ষার্থীর নাম (Student Name)
              </span>
              <strong className="text-sm print:text-[10pt] text-slate-900 block">
                {student.full_name_bn}
              </strong>
              {student.full_name_en && (
                <span className="text-[11px] print:text-[8pt] text-slate-700 font-medium">
                  {student.full_name_en}
                </span>
              )}
            </div>
            <div>
              <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                স্থায়ী স্টুডেন্ট আইডি
              </span>
              <strong className="font-mono text-[#0F2C59] tabular-nums">{student.student_code}</strong>
            </div>
            <div>
              <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                জন্ম তারিখ
              </span>
              <strong className="font-mono tabular-nums">{student.date_of_birth}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="print-section-heading text-xs print:text-[8.5pt] font-bold uppercase tracking-wider text-[#0F2C59]">
              সকল শিক্ষাবর্ষের পরীক্ষার ফলাফল ইতিহাস
            </h3>
            <div className="print-table-wrap overflow-x-auto border border-slate-400 rounded-lg">
              <table className="print-table w-full text-xs print:text-[8.2pt] text-left border-collapse tabular-nums">
                <thead className="bg-[#0F2C59] text-white">
                  <tr>
                    <th className="px-2.5 py-2 border-r border-slate-400/40">শিক্ষাবর্ষ</th>
                    <th className="px-2.5 py-2 border-r border-slate-400/40">শ্রেণি ও রোল</th>
                    <th className="px-2.5 py-2 border-r border-slate-400/40">পরীক্ষার নাম</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center">প্রাপ্ত / পূর্ণমান</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center">GPA</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center">গ্রেড</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center">মেধাক্রম</th>
                    <th className="px-2 py-2 text-center">অবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        এখনো কোনো প্রকাশিত পরীক্ষার ফলাফল রেকর্ড নেই।
                      </td>
                    </tr>
                  ) : (
                    rows.map(({ sum, ex, ses, cls, enr }, idx) => (
                      <tr key={sum.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td className="px-2.5 py-1.5 border-r border-slate-200 font-mono font-bold">
                          {ses?.name || '—'}
                        </td>
                        <td className="px-2.5 py-1.5 border-r border-slate-200">
                          {cls?.name_bn || '—'} {enr ? `(রোল #${enr.roll_number})` : ''}
                        </td>
                        <td className="px-2.5 py-1.5 border-r border-slate-200 font-semibold">{ex.name_bn}</td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                          {sum.obtained_marks} / {sum.total_full_marks}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono font-bold text-[#0F2C59]">
                          {Number(sum.gpa).toFixed(2)}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-bold">
                          {sum.grade_letter}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                          {sum.merit_position ? `#${sum.merit_position}` : '—'}
                        </td>
                        <td
                          className={`px-2 py-1.5 text-center font-bold uppercase ${
                            sum.result_status === 'pass'
                              ? 'text-emerald-700'
                              : sum.result_status === 'withheld'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {sum.result_status === 'pass' ? 'PASS' : sum.result_status.toUpperCase()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="print-keep-together border border-slate-200 rounded-md px-2.5 py-1.5 text-[9.5px] print:text-[7pt] text-slate-600 flex flex-wrap items-center justify-between gap-2 bg-white">
            <span className="font-bold text-[#0F2C59]">গ্রেড স্কেল:</span>
            <span>A+ (80–100)=5.00</span>
            <span>A (70–79)=4.00</span>
            <span>A- (60–69)=3.50</span>
            <span>B (50–59)=3.00</span>
            <span>C (40–49)=2.00</span>
            <span>D (33–39)=1.00</span>
            <span>F (&lt;33)=0.00</span>
          </div>

          <div className="print-signature-block pt-10 grid grid-cols-3 gap-8 text-center text-xs print:text-[8.5pt] text-slate-700">
            <div className="border-t border-slate-500 pt-1.5">
              <div className="font-semibold text-slate-800">একাডেমিক সমন্বয়কারী</div>
              <div className="text-[10px] print:text-[7pt] text-slate-500">Academic Coordinator</div>
            </div>
            <div className="border-t border-slate-500 pt-1.5">
              <div className="font-semibold text-slate-800">পরীক্ষা নিয়ন্ত্রক</div>
              <div className="text-[10px] print:text-[7pt] text-slate-500">Controller of Examinations</div>
            </div>
            <div className="border-t border-slate-500 pt-1.5">
              <div className="font-bold text-[#0F2C59]">প্রধান শিক্ষক</div>
              <div className="text-[10px] print:text-[7pt] text-slate-500">Head Teacher</div>
            </div>
          </div>

          <div className="print-keep-together border-t border-dashed border-slate-300 pt-2 flex items-center justify-between text-[9.5px] print:text-[7pt] text-slate-500">
            <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · সম্মিলিত একাডেমিক ট্রান্সক্রিপ্ট</span>
            <span className="font-mono tabular-nums">ID: {student.student_code}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
