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
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Award className="w-4 h-4 text-[#15803D]" />
            <span>একাডেমিক ট্রান্সক্রিপ্ট / মার্কশিট (PDF Print)</span>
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

        {/* Printable Marksheet Document */}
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
                <div className="text-xs font-semibold text-slate-800 mt-0.5">
                  মদনপুর, বন্দর, নারায়ণগঞ্জ
                </div>
              </div>
            </div>
            <div className="text-center sm:text-right">
              <div className="inline-block px-3 py-1 rounded-md bg-[#0F2C59] text-white text-xs font-bold">
                ACADEMIC MARKSHEET
              </div>
              <div className="text-xs font-bold text-slate-800 mt-1">{exam.name_bn}</div>
              <div className="text-[11px] text-slate-500">{exam.name_en}</div>
              {pubDate && (
                <div className="text-[10px] text-slate-500 mt-0.5">
                  প্রকাশের তারিখ: {String(pubDate).split('T')[0]}
                </div>
              )}
            </div>
          </div>

          {/* Student Particulars */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            <div className="col-span-2">
              <span className="text-slate-500 block">শিক্ষার্থীর নাম (Student Name)</span>
              <span className="font-bold text-slate-900 text-sm">
                {student.full_name_bn} ({student.full_name_en})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">স্থায়ী আইডি (Permanent ID)</span>
              <span className="font-mono font-bold text-[#0F2C59]">{student.student_code}</span>
            </div>
            <div>
              <span className="text-slate-500 block">শিক্ষাবর্ষ (Session)</span>
              <span className="font-bold text-slate-900">{sessionName || '—'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">শ্রেণি ও শাখা</span>
              <span className="font-bold text-slate-900">
                {classLabel || '—'}
                {sectionLabel ? ` (${sectionLabel})` : ''}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">রোল নম্বর (Roll No.)</span>
              <span className="font-mono font-bold text-slate-900">{rollNumber ?? '—'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">বিভাগ (Stream/Group)</span>
              <span className="font-semibold text-slate-800">{stream || 'General'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">মেধাক্রম (Merit Position)</span>
              <span className="font-bold text-emerald-700">
                {summary.merit_position ? `#${summary.merit_position}` : '—'}
              </span>
            </div>
          </div>

          {/* Subject-wise Marks Table */}
          <div className="overflow-x-auto border border-slate-300 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#0F2C59] text-white">
                <tr>
                  <th className="px-3 py-2.5">কোড</th>
                  <th className="px-3 py-2.5">বিষয় (Subject)</th>
                  <th className="px-3 py-2.5 text-center">পূর্ণমান</th>
                  <th className="px-3 py-2.5 text-center">লিখিত</th>
                  <th className="px-3 py-2.5 text-center">বহুনির্বাচনি</th>
                  <th className="px-3 py-2.5 text-center">ব্যবহারিক</th>
                  <th className="px-3 py-2.5 text-center">মোট</th>
                  <th className="px-3 py-2.5 text-center">গ্রেড</th>
                  <th className="px-3 py-2.5 text-center">GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {marks.map((m) => {
                  const subj = subjectMap.get(m.subject_id);
                  const es = examSubMap.get(m.subject_id);
                  const fullMarks = es?.full_marks ?? subj?.full_marks ?? 100;
                  const isOptional = es?.is_optional ?? subj?.is_optional;
                  const att = m.attendance_status || (m.is_absent ? 'absent' : 'present');
                  const statusMarker =
                    att === 'absent' ? 'AB' : att === 'exempted' ? 'EX' : att === 'withheld' ? 'WH' : null;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-slate-600">{subj?.code || '—'}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {subj?.name_bn || 'Subject'}
                        {isOptional && (
                          <span className="ml-1.5 text-[10px] text-slate-500">(ঐচ্ছিক)</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">{fullMarks}</td>
                      <td className="px-3 py-2 text-center font-mono">
                        {statusMarker || m.written_marks}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">
                        {statusMarker ? '—' : m.mcq_marks}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">
                        {statusMarker ? '—' : m.practical_marks}
                      </td>
                      <td className="px-3 py-2 text-center font-mono font-bold text-slate-900">
                        {statusMarker || m.total_marks}
                      </td>
                      <td className="px-3 py-2 text-center font-bold">{m.grade_letter || '—'}</td>
                      <td className="px-3 py-2 text-center font-mono font-semibold">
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

          {/* Summary Box */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
            <div>
              <div className="text-[11px] text-slate-500">সর্বমোট প্রাপ্ত নম্বর</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {summary.obtained_marks} / {summary.total_full_marks}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">গড় জিপিএ (GPA)</div>
              <div className="text-base font-bold font-mono text-[#0F2C59]">
                {Number(summary.gpa).toFixed(2)}
              </div>
              {Number(summary.optional_bonus_gpa || 0) > 0 && (
                <div className="text-[10px] text-emerald-700">
                  +{Number(summary.optional_bonus_gpa).toFixed(2)} ঐচ্ছিক বোনাসসহ
                </div>
              )}
            </div>
            <div>
              <div className="text-[11px] text-slate-500">লেটার গ্রেড (Grade)</div>
              <div className="text-base font-bold text-slate-900">{summary.grade_letter}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">ফলাফলের অবস্থা</div>
              <div
                className={`text-base font-bold uppercase ${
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

          {/* Signatures */}
          <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs text-slate-600">
            <div className="border-t border-slate-300 pt-2">শ্রেণি শিক্ষক</div>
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
