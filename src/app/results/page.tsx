'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Award,
  Search,
  Printer,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Lock,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

interface PublicMetaSession {
  id: string;
  name: string;
  is_current: boolean;
}

interface PublicMetaClass {
  id: string;
  name_bn: string;
  name_en: string;
  display_order: number;
}

interface PublicMetaExam {
  id: string;
  session_id: string;
  class_id: string;
  name_bn: string;
  name_en: string;
  exam_type: string;
  published_at: string | null;
}

interface PublicResultMark {
  subject_code: string;
  subject_name_bn: string;
  subject_name_en: string;
  is_optional: boolean;
  full_marks: number;
  written_marks: number;
  mcq_marks: number;
  practical_marks: number;
  total_marks: number;
  grade_letter: string | null;
  gpa_point: number | null;
  attendance_status?: string | null;
  is_absent?: boolean;
  is_exempted?: boolean;
}

interface PublicResultData {
  exam: {
    id: string;
    name_bn: string;
    name_en: string;
    exam_type: string;
    published_at: string | null;
    session_name: string;
    class_name_bn: string;
    class_name_en: string;
    section_name_bn: string | null;
  };
  student: {
    student_code: string;
    full_name_bn: string;
    full_name_en: string;
    photo_url: string | null;
    roll_number: number | null;
    stream: string | null;
  };
  summary: {
    total_full_marks: number;
    obtained_marks: number;
    gpa: number;
    grade_letter: string;
    merit_position: number | null;
    result_status: 'pass' | 'fail' | 'withheld' | 'absent';
    passed_subject_count?: number;
    failed_subject_count?: number;
    absent_subject_count?: number;
    exempted_subject_count?: number;
  };
  marks: PublicResultMark[];
}

export default function PublicResultsPage() {
  const [metaLoading, setMetaLoading] = useState(true);
  const [sessions, setSessions] = useState<PublicMetaSession[]>([]);
  const [classes, setClasses] = useState<PublicMetaClass[]>([]);
  const [exams, setExams] = useState<PublicMetaExam[]>([]);

  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [examId, setExamId] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultData, setResultData] = useState<PublicResultData | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/results/search');
        const json = await res.json();
        if (!active) return;
        const sesList: PublicMetaSession[] = json.sessions || [];
        const clsList: PublicMetaClass[] = json.classes || [];
        const exList: PublicMetaExam[] = json.exams || [];
        setSessions(sesList);
        setClasses(clsList);
        setExams(exList);

        const defaultSes = sesList.find((s) => s.is_current)?.id || sesList[0]?.id || '';
        const defaultCls = clsList[0]?.id || '';
        setSessionId(defaultSes);
        setClassId(defaultCls);
      } catch {
        if (active) setErrorMsg('প্রকাশিত পরীক্ষার তথ্য লোড করতে সমস্যা হয়েছে।');
      } finally {
        if (active) setMetaLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const matchingExams = useMemo(
    () => exams.filter((ex) => ex.session_id === sessionId && ex.class_id === classId),
    [exams, sessionId, classId]
  );

  const effectiveExamId = useMemo(() => {
    if (examId && matchingExams.some((e) => e.id === examId)) return examId;
    return matchingExams[0]?.id || '';
  }, [examId, matchingExams]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResultData(null);

    if (!sessionId || !classId || !effectiveExamId || !identifier.trim() || !dateOfBirth) {
      setErrorMsg('অনুগ্রহ করে শিক্ষাবর্ষ, শ্রেণি, পরীক্ষা, রোল/আইডি এবং জন্ম তারিখ প্রদান করুন।');
      return;
    }

    setSearching(true);
    try {
      const res = await fetch('/api/results/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          classId,
          examId: effectiveExamId,
          identifier: identifier.trim(),
          dateOfBirth,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.found || !json.result) {
        setErrorMsg(
          json.error ||
            'প্রদত্ত তথ্যের সাথে মিলে এমন কোনো প্রকাশিত ফলাফল পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।'
        );
        return;
      }
      setResultData(json.result as PublicResultData);
    } catch {
      setErrorMsg('ফলাফল অনুসন্ধানের সময় সংযোগ বিচ্ছিন্ন হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="no-print">
        <Navbar />
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Institutional Header Banner */}
        <section className="no-print bg-[#0F2C59] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#1E3A8A]/40">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-14 h-14 bg-white rounded-2xl p-1.5 shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="Madanpur Rahmania High School Crest"
                  fill
                  sizes="56px"
                  referrerPolicy="no-referrer"
                  className="object-contain p-1"
                />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Official Academic Result Portal · EIIN: 112380
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                  অনলাইন পরীক্ষার ফলাফল অনুসন্ধান
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয় — অনুমোদিত ও প্রকাশিত ফলাফল ও প্রিন্ট-যোগ্য মার্কশিট
                </p>
              </div>
            </div>

            <Link
              href="/portal/login"
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-300 border border-white/15 inline-flex items-center gap-1.5 shrink-0"
            >
              <span>পূর্ণাঙ্গ ইতিহাস (পোর্টাল লগইন)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Verified Search Form */}
        <section className="no-print bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3 bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs text-sky-900">
            <Lock className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div>
              <strong>নিরাপত্তা ও গোপনীয়তা সুরক্ষা:</strong> কেবলমাত্র অনুমোদিত ও প্রকাশিত পরীক্ষার ফলাফল এখানে প্রদর্শিত হয়।
              ব্যক্তিগত তথ্য সুরক্ষায় শিক্ষার্থীর রোল নম্বর অথবা স্থায়ী আইডির সাথে <strong>জন্ম তারিখ যাচাই</strong> বাধ্যতামূলক।
            </div>
          </div>

          <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">শিক্ষাবর্ষ (Session) *</label>
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                disabled={metaLoading}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold"
              >
                {sessions.length === 0 ? (
                  <option value="">লোড হচ্ছে...</option>
                ) : (
                  sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_current ? '(চলমান)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">শ্রেণি (Class) *</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                disabled={metaLoading}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold"
              >
                {classes.length === 0 ? (
                  <option value="">লোড হচ্ছে...</option>
                ) : (
                  classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_bn} ({c.name_en})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">প্রকাশিত পরীক্ষা (Published Exam) *</label>
              <select
                value={effectiveExamId}
                onChange={(e) => setExamId(e.target.value)}
                disabled={metaLoading || matchingExams.length === 0}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold disabled:opacity-60"
              >
                {matchingExams.length === 0 ? (
                  <option value="">এই শ্রেণিতে প্রকাশিত পরীক্ষা নেই</option>
                ) : (
                  matchingExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name_bn}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                রোল নম্বর অথবা স্থায়ী আইডি *
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="যেমন: 1 অথবা MRHS-2026-0001"
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">জন্ম তারিখ (Date of Birth) *</label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={searching || !effectiveExamId}
                className="flex-1 min-h-[42px] px-4 py-2 bg-[#0F2C59] hover:bg-blue-900 disabled:opacity-50 text-white font-bold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {searching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>অনুসন্ধান হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 text-amber-400" />
                    <span>ফলাফল দেখুন</span>
                  </>
                )}
              </button>
              {resultData && (
                <button
                  type="button"
                  onClick={() => {
                    setResultData(null);
                    setErrorMsg(null);
                  }}
                  title="নতুন অনুসন্ধান"
                  className="min-h-[42px] px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </section>

        {/* Verified Printable Result Marksheet */}
        {resultData && (
          <section className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>যাচাইকৃত ও অনুমোদিত পরীক্ষার ফলাফল পাওয়া গেছে</span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#0F2C59] hover:bg-blue-900 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-amber-300" />
                <span>প্রিন্ট / PDF ডাউনলোড</span>
              </button>
            </div>

            <div className="printable-document print-inline-root print-marksheet print-document-frame relative bg-white border border-slate-200 rounded-3xl shadow-sm p-6 sm:p-8 text-slate-900 space-y-5 print:space-y-3.5 overflow-hidden">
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
                    <span className="inline-block px-3 py-1 rounded bg-[#0F2C59] text-white text-[11px] print:text-[8.5pt] font-bold tracking-wider uppercase">
                      Academic Marksheet
                    </span>
                    <div className="text-xs print:text-[9.5pt] font-bold text-slate-900 mt-1">
                      {resultData.exam.name_bn}
                    </div>
                    <div className="text-[11px] print:text-[8pt] text-slate-600">{resultData.exam.name_en}</div>
                    {resultData.exam.published_at && (
                      <div className="text-[10px] print:text-[7.5pt] text-slate-500 mt-0.5 tabular-nums">
                        প্রকাশের তারিখ: {String(resultData.exam.published_at).split('T')[0]}
                      </div>
                    )}
                  </div>
                </div>

                <div className="print-keep-together grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5 bg-slate-50 border border-slate-300 rounded-xl p-4 print:p-2.5 text-xs print:text-[8.5pt]">
                  <div className="col-span-2">
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      শিক্ষার্থীর নাম (Student Name)
                    </span>
                    <strong className="text-sm print:text-[10pt] text-slate-900 block">
                      {resultData.student.full_name_bn}
                    </strong>
                    {resultData.student.full_name_en && (
                      <span className="text-[11px] print:text-[8.5pt] text-slate-700 font-medium">
                        {resultData.student.full_name_en}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      স্থায়ী আইডি (Permanent ID)
                    </span>
                    <strong className="font-mono text-[#0F2C59] tabular-nums">
                      {resultData.student.student_code}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      শিক্ষাবর্ষ (Session)
                    </span>
                    <strong className="text-slate-900 tabular-nums">{resultData.exam.session_name}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      শ্রেণি ও শাখা
                    </span>
                    <strong className="text-slate-900">
                      {resultData.exam.class_name_bn}
                      {resultData.exam.section_name_bn ? ` (${resultData.exam.section_name_bn})` : ''}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      রোল নম্বর (Roll No.)
                    </span>
                    <strong className="font-mono text-slate-900 tabular-nums">
                      {resultData.student.roll_number ?? '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      বিভাগ (Stream)
                    </span>
                    <strong className="text-slate-800">{resultData.student.stream || 'General'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] print:text-[7.5pt] text-slate-500 uppercase tracking-wide block">
                      মেধাক্রম (Merit Position)
                    </span>
                    <strong className="text-emerald-700 font-mono tabular-nums">
                      {resultData.summary.merit_position ? `#${resultData.summary.merit_position}` : '—'}
                    </strong>
                  </div>
                </div>

                <div className="print-table-wrap overflow-x-auto border border-slate-400 rounded-xl">
                  <table className="print-table w-full text-xs print:text-[8.5pt] text-left border-collapse tabular-nums">
                    <thead className="bg-[#0F2C59] text-white">
                      <tr>
                        <th className="px-2.5 py-2 border-r border-slate-400/40 w-14">কোড</th>
                        <th className="px-2.5 py-2 border-r border-slate-400/40">বিষয় (Subject)</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">পূর্ণমান</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">লিখিত</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">MCQ</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-16">ব্যবহারিক</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">মোট</th>
                        <th className="px-2 py-2 border-r border-slate-400/40 text-center w-14">গ্রেড</th>
                        <th className="px-2 py-2 text-center w-14">GPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {resultData.marks.map((m, idx) => {
                        const att = m.attendance_status || (m.is_absent ? 'absent' : 'present');
                        const marker =
                          att === 'absent' ? 'AB' : att === 'exempted' ? 'EX' : att === 'withheld' ? 'WH' : null;
                        return (
                          <tr
                            key={`${m.subject_code}-${idx}`}
                            className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                          >
                            <td className="px-2.5 py-1.5 border-r border-slate-200 font-mono text-slate-600">
                              {m.subject_code}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 font-semibold text-slate-900">
                              {m.subject_name_bn}
                              {m.is_optional && (
                                <span className="ml-1 text-[10px] print:text-[7.5pt] font-normal text-slate-500">
                                  (ঐচ্ছিক)
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                              {m.full_marks}
                            </td>
                            <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                              {marker || m.written_marks}
                            </td>
                            <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                              {marker ? '—' : m.mcq_marks}
                            </td>
                            <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono">
                              {marker ? '—' : m.practical_marks}
                            </td>
                            <td className="px-2 py-1.5 border-r border-slate-200 text-center font-mono font-bold text-slate-900">
                              {marker || m.total_marks}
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

                <div className="print-keep-together grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-xl p-3.5 print:p-2.5 text-center tabular-nums">
                  <div className="border-r border-slate-200 last:border-r-0">
                    <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">সর্বমোট প্রাপ্ত নম্বর</div>
                    <div className="text-base print:text-[11pt] font-bold font-mono text-slate-900">
                      {resultData.summary.obtained_marks} / {resultData.summary.total_full_marks}
                    </div>
                  </div>
                  <div className="sm:border-r border-slate-200">
                    <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">গড় জিপিএ (GPA)</div>
                    <div className="text-base print:text-[11pt] font-bold font-mono text-[#0F2C59]">
                      {Number(resultData.summary.gpa).toFixed(2)}
                    </div>
                  </div>
                  <div className="border-r border-slate-200">
                    <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">লেটার গ্রেড (Grade)</div>
                    <div className="text-base print:text-[11pt] font-bold text-slate-900">
                      {resultData.summary.grade_letter}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] print:text-[7.5pt] text-slate-500">ফলাফলের অবস্থা</div>
                    <div
                      className={`text-sm print:text-[10pt] font-bold uppercase ${
                        resultData.summary.result_status === 'pass'
                          ? 'text-emerald-700'
                          : resultData.summary.result_status === 'withheld'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {resultData.summary.result_status === 'pass'
                        ? 'উত্তীর্ণ (PASS)'
                        : resultData.summary.result_status === 'withheld'
                        ? 'স্থগিত (WITHHELD)'
                        : resultData.summary.result_status === 'absent'
                        ? 'অনুপস্থিত (ABSENT)'
                        : 'অকৃতকার্য (FAIL)'}
                    </div>
                  </div>
                </div>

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

                <div className="print-keep-together border-t border-dashed border-slate-300 pt-2 flex items-center justify-between text-[9.5px] print:text-[7pt] text-slate-500">
                  <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · অনলাইন যাচাইকৃত একাডেমিক মার্কশিট</span>
                  <span className="font-mono tabular-nums">
                    ID: {resultData.student.student_code} · Printed: {new Date().toISOString().split('T')[0]}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {!resultData && !metaLoading && (
          <div className="no-print bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-500 shrink-0" />
              <span>
                শিক্ষার্থী ও অভিভাবক পোর্টালে লগইন করলে সকল পূর্ববর্তী শিক্ষাবর্ষের ফলাফল ও ক্রমবর্ধমান ট্রান্সক্রিপ্ট একসাথে দেখা যাবে।
              </span>
            </div>
            <Link
              href="/portal/login"
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-[#0F2C59] shrink-0"
            >
              পোর্টাল লগইন
            </Link>
          </div>
        )}
      </main>

      <div className="no-print">
        <Footer />
      </div>
    </div>
  );
}
