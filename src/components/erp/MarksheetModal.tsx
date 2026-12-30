'use client';

import React from 'react';
import Image from 'next/image';
import { Printer, X, Award } from 'lucide-react';
import type {
  ExamMarkRecord,
  ExamRecord,
  ExamResultSummary,
  ExamSubjectConfig,
  StudentRecord,
  SubjectItem,
} from '@/types/erp';

interface MarksheetModalProps {
  student: StudentRecord;
  exam: ExamRecord;
  summary: ExamResultSummary;
  marks: ExamMarkRecord[];
  subjects: SubjectItem[];
  examSubjects?: ExamSubjectConfig[];
  sessionName?: string;
  classLabel?: string;
  sectionLabel?: string;
  rollNumber?: number | null;
  stream?: string | null;
  onClose: () => void;
}

export function MarksheetModal({
  student,
  exam,
  summary,
  marks,
  subjects,
  examSubjects,
  sessionName,
  classLabel,
  sectionLabel,
  rollNumber,
  stream,
  onClose,
}: MarksheetModalProps) {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const examSubMap = new Map((examSubjects || []).map((es) => [es.subject_id, es]));
  const pubDate = summary.published_at || exam.published_at || exam.result_publication_date;

  return (
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="print-modal-panel w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Award className="w-4 h-4 text-[#15803D]" />
            <span>একাডেমিক ট্রান্সক্রিপ্ট / মার্কশিট (A4 Print / PDF)</span>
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

        {/* Printable Marksheet Document (A4 Portrait) */}
        <div className="printable-document print-marksheet print-document-frame relative p-6 sm:p-8 bg-white text-slate-900 space-y-5 print:space-y-3.5">
          {/* Subtle Institutional Crest Watermark */}
          <div
            aria-hidden="true"
            className="print-watermark-crest absolute inset-0 flex items-center justify-center opacity-[0.035] overflow-hidden"
          >
            <div className="relative w-72 h-72">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt=""
                fill
                sizes="288px"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            </div>
          </div>

          <div className="relative z-10 space-y-5 print:space-y-3.5">
            {/* Institutional Header */}
            <div className="print-keep-together border-b-2 border-[#0F2C59] pb-3.5 print:pb-2.5 flex flex-col sm:flex-row items-center justify-between gap-3">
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
                  <h2 className="text-xl print:text-[17pt] font-bold tracking-tight text-[#0F2C59] leading-tight">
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
                <div className="inline-block px-3 py-1 rounded bg-[#0F2C59] text-white text-[11px] print:text-[8.5pt] font-bold tracking-wider uppercase">
                  Academic Marksheet
                </div>
                <div className="text-xs print:text-[9.5pt] font-bold text-slate-900 mt-1">{exam.name_bn}</div>
                <div className="text-[11px] print:text-[8pt] text-slate-600">{exam.name_en}</div>
                {pubDate && (
                  <div className="text-[10px] print:text-[7.5pt] text-slate-500 mt-0.5 tabular-nums">
                    প্রকাশের তারিখ: {String(pubDate).split('T')[0]}
                  </div>
                )}
              </div>
            </div>

            {/* Student Particulars */}
            <div className="print-keep-together grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5 bg-slate-50 border border-slate-300 rounded-lg p-3.5 print:p-2.5 text-xs print:text-[8.5pt]">
              <div className="col-span-2">
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  শিক্ষার্থীর নাম (Student Name)
                </span>
                <span className="font-bold text-slate-900 text-sm print:text-[10pt]">
                  {student.full_name_bn}
                </span>
                {student.full_name_en && (
                  <span className="block text-[11px] print:text-[8.5pt] font-medium text-slate-700">
                    {student.full_name_en}
                  </span>
                )}
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  স্থায়ী আইডি (ID)
                </span>
                <span className="font-mono font-bold text-[#0F2C59] tabular-nums">{student.student_code}</span>
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  শিক্ষাবর্ষ (Session)
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{sessionName || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  শ্রেণি ও শাখা
                </span>
                <span className="font-bold text-slate-900">
                  {classLabel || '—'}
                  {sectionLabel ? ` (${sectionLabel})` : ''}
                </span>
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  রোল নম্বর (Roll)
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{rollNumber ?? '—'}</span>
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  বিভাগ (Group)
                </span>
                <span className="font-semibold text-slate-800">{stream || 'General'}</span>
              </div>
              <div>
                <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                  মেধাক্রম (Merit)
                </span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {summary.merit_position ? `#${summary.merit_position}` : '—'}
                </span>
              </div>
            </div>

            {/* Subject-wise Marks Table */}
            <div className="print-table-wrap overflow-x-auto border border-slate-400 rounded-lg">
              <table className="print-table w-full text-xs print:text-[8.5pt] text-left border-collapse tabular-nums">
                <thead className="bg-[#0F2C59] text-white">
                  <tr>
                    <th className="px-2.5 py-2 border-r border-slate-400/40 w-14">কোড</th>
                    <th className="px-2.5 py-2 border-r border-slate-400/40">বিষয় (Subject)</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">পূর্ণমান</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">লিখিত</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-16">বহুনির্বাচনি</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">ব্যবহারিক</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">মোট</th>
                    <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">গ্রেড</th>
                    <th className="px-2 py-2 text-center w-14">GPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {marks.map((m, idx) => {
                    const subj = subjectMap.get(m.subject_id);
                    const es = examSubMap.get(m.subject_id);
                    const fullMarks = es?.full_marks ?? subj?.full_marks ?? 100;
                    const isOptional = es?.is_optional ?? subj?.is_optional;
                    const att = m.attendance_status || (m.is_absent ? 'absent' : 'present');
                    const statusMarker =
                      att === 'absent' ? 'AB' : att === 'exempted' ? 'EX' : att === 'withheld' ? 'WH' : null;
                    return (
                      <tr
                        key={m.id}
                        className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                      >
                        <td className="px-2.5 py-1.5 border-r border-slate-200 font-mono text-slate-600">
                          {subj?.code || '—'}
                        </td>
                        <td className="px-2.5 py-1.5 border-r border-slate-200 font-semibold text-slate-900">
                          {subj?.name_bn || 'Subject'}
                          {isOptional && (
                            <span className="ml-1 text-[10px] print:text-[7.5pt] font-normal text-slate-500">
                              (ঐচ্ছিক)
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">{fullMarks}</td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                          {statusMarker || m.written_marks}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                          {statusMarker ? '—' : m.mcq_marks}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                          {statusMarker ? '—' : m.practical_marks}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono font-bold text-slate-900">
                          {statusMarker || m.total_marks}
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-200 text-center font-bold">
                          {m.grade_letter || '—'}
                        </td>
                        <td className="px-2 py-1.5 text-center font-mono font-semibold">
                          {att === 'exempted'
                            ? '—'
                            : typeof m.gpa_point === 'number'
                            ? m.gpa_point.toFixed(2)
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Result Summary Strip */}
            <div className="print-keep-together grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-lg p-3.5 print:p-2.5 text-center tabular-nums">
              <div className="border-r border-slate-200 last:border-r-0">
                <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">সর্বমোট প্রাপ্ত নম্বর</div>
                <div className="text-base print:text-[11pt] font-bold font-mono text-slate-900">
                  {summary.obtained_marks} / {summary.total_full_marks}
                </div>
              </div>
              <div className="sm:border-r border-slate-200">
                <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">গড় জিপিএ (GPA)</div>
                <div className="text-base print:text-[11pt] font-bold font-mono text-[#0F2C59]">
                  {Number(summary.gpa).toFixed(2)}
                </div>
                {Number(summary.optional_bonus_gpa || 0) > 0 && (
                  <div className="text-[10px] print:text-[7pt] text-emerald-700">
                    +{Number(summary.optional_bonus_gpa).toFixed(2)} ঐচ্ছিক বোনাসসহ
                  </div>
                )}
              </div>
              <div className="border-r border-slate-200">
                <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">লেটার গ্রেড (Grade)</div>
                <div className="text-base print:text-[11pt] font-bold text-slate-900">{summary.grade_letter}</div>
              </div>
              <div>
                <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">ফলাফলের অবস্থা</div>
                <div
                  className={`text-sm print:text-[10pt] font-bold uppercase ${
                    summary.result_status === 'pass'
                      ? 'text-emerald-700'
                      : summary.result_status === 'withheld'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {summary.result_status === 'pass'
                    ? 'উত্তীর্ণ (PASS)'
                    : summary.result_status === 'withheld'
                    ? 'স্থগিত (WITHHELD)'
                    : summary.result_status === 'absent'
                    ? 'অনুপস্থিত (ABSENT)'
                    : 'অকৃতকার্য (FAIL)'}
                </div>
              </div>
            </div>

            {/* Compact Grading Scale Reference (Bangladesh Secondary Standard) */}
            <div className="print-keep-together border border-slate-200 rounded-md px-2.5 py-1.5 text-[9.5px] print:text-[7pt] text-slate-600 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 bg-white">
              <span className="font-bold text-[#0F2C59]">গ্রেড স্কেল:</span>
              <span>A+ (80–100) = 5.00</span>
              <span>A (70–79) = 4.00</span>
              <span>A- (60–69) = 3.50</span>
              <span>B (50–59) = 3.00</span>
              <span>C (40–49) = 2.00</span>
              <span>D (33–39) = 1.00</span>
              <span>F (&lt;33) = 0.00</span>
              <span className="text-slate-400">· AB=অনুপস্থিত, EX=অব্যাহতি</span>
            </div>

            {/* Signatures */}
            <div className="print-signature-block pt-10 grid grid-cols-3 gap-8 text-center text-xs print:text-[8.5pt] text-slate-700">
              <div className="border-t border-slate-500 pt-1.5">
                <div className="font-semibold text-slate-800">শ্রেণি শিক্ষক</div>
                <div className="text-[10px] print:text-[7pt] text-slate-500">Class Teacher</div>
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

            {/* Footer Verification Note */}
            <div className="print-keep-together border-t border-dashed border-slate-300 pt-2 flex items-center justify-between text-[9.5px] print:text-[7pt] text-slate-500">
              <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · কম্পিউটার জেনারেটেড একাডেমিক মার্কশিট</span>
              <span className="font-mono tabular-nums">
                ID: {student.student_code} · Printed: {new Date().toISOString().split('T')[0]}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
