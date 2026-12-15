'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  useTeacherPortal,
  type MarkAttendanceStatus,
  type MarkRowDraft,
} from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

const ATTENDANCE_OPTIONS: Array<{ value: MarkAttendanceStatus; short: string; label: string }> = [
  { value: 'present', short: 'উপস্থিত', label: 'উপস্থিত (Present)' },
  { value: 'absent', short: 'অনুপস্থিত', label: 'অনুপস্থিত (AB)' },
  { value: 'exempted', short: 'অব্যাহতি', label: 'অব্যাহতি (EX)' },
  { value: 'withheld', short: 'স্থগিত', label: 'স্থগিত (WH)' },
];

export default function TeacherMarksEntryPage() {
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [studentQuery, setStudentQuery] = useState('');

  const {
    accessibleExams,
    effectiveExamId,
    setSelectedExamId,
    currentExam,
    accessibleSubjectsForExam,
    effectiveSubjectId,
    setSelectedSubjectId,
    currentExamSubject,
    activeComponents,
    subjectFullMarks,
    subjectPassMarks,
    isMarksLocked,
    examEnrollments,
    markDraft,
    setMarkOverrides,
    setDirtyScopeKey,
    currentScopeKey,
    savingMarks,
    autoSaveState,
    lastSavedAt,
    confirmSubmitOpen,
    setConfirmSubmitOpen,
    hasValidationErrors,
    computeRowTotal,
    persistMarks,
    handleDownloadCsvTemplate,
    handleCsvImport,
    classes,
    sessions,
    students,
  } = useTeacherPortal();

  const filteredEnrollments = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return examEnrollments;
    return examEnrollments.filter((enr) => {
      const st = students.find((s) => s.id === enr.student_id);
      return (
        String(enr.roll_number).toLowerCase().includes(q) ||
        (st?.full_name_bn || '').toLowerCase().includes(q) ||
        (st?.full_name_en || '').toLowerCase().includes(q) ||
        (st?.student_code || '').toLowerCase().includes(q)
      );
    });
  }, [examEnrollments, students, studentQuery]);

  const entryProgress = useMemo(() => {
    let completed = 0;
    let errors = 0;
    for (const enr of examEnrollments) {
      const d = markDraft[enr.student_id];
      if (!d) continue;
      const { total, invalidReason } = computeRowTotal(d);
      if (invalidReason) errors++;
      if (d.attendance_status !== 'present' || total > 0) completed++;
    }
    const totalCount = examEnrollments.length;
    const pct = totalCount > 0 ? Math.round((completed / totalCount) * 100) : 0;
    return { completed, totalCount, pct, errors };
  }, [examEnrollments, markDraft, computeRowTotal]);

  const handleEnterMoveNext = (
    e: React.KeyboardEvent<HTMLInputElement>,
    colKey: string,
    rowIndex: number
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const nextEl = document.querySelector<HTMLInputElement>(
      `input[data-mark-cell="${colKey}:${rowIndex + 1}"]`
    );
    if (nextEl) {
      nextEl.focus();
      nextEl.select();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="পরীক্ষার নম্বর এন্ট্রি ও অনুমোদন"
        description="পরীক্ষা ও বিষয় নির্বাচন করে রোল অনুযায়ী নম্বর লিখুন — মোট নম্বর ও খসড়া স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।"
        actions={
          accessibleExams.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className={erpBtnSecondary}
              >
                <Download className="w-4 h-4 text-[#15803D]" />
                <span>CSV ডাউনলোড</span>
              </button>
              {!isMarksLocked && (
                <>
                  <label className={erpBtnSecondary}>
                    <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
                    <span>CSV ইমপোর্ট</span>
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCsvImport(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={savingMarks || hasValidationErrors}
                    onClick={() => persistMarks('draft', false)}
                    className={erpBtnSecondary}
                  >
                    <Save className="w-4 h-4" />
                    <span>খসড়া সেভ</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingMarks || hasValidationErrors}
                    onClick={() => setConfirmSubmitOpen(true)}
                    className={erpBtnPrimary}
                  >
                    <Send className="w-4 h-4" />
                    <span>চূড়ান্ত জমা ও লক</span>
                  </button>
                </>
              )}
            </>
          )
        }
      />

      {accessibleExams.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="নির্ধারিত পরীক্ষার নম্বর এন্ট্রি তালিকা ফাঁকা"
          description="আপনাকে এখনো কোনো চলমান পরীক্ষায় বিষয়ভিত্তিক শিক্ষক হিসেবে নির্ধারণ করা হয়নি। অনুগ্রহ করে বিদ্যালয় প্রশাসনের সাথে যোগাযোগ করুন।"
        />
      ) : (
        <>
          {/* Senior-Friendly 3-Step Tip + Progress Bar */}
          <div className={`${erpCard} p-4 space-y-4`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  ১. পরীক্ষা ও শ্রেণি নির্বাচন করুন
                </label>
                <select
                  value={effectiveExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className={`${erpSelect} w-full`}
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

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  ২. বিষয় নির্বাচন করুন
                </label>
                <select
                  value={effectiveSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className={`${erpSelect} w-full font-semibold`}
                >
                  {accessibleSubjectsForExam.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_bn} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search + Metadata + Progress Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0] items-center">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="রোল নম্বর বা শিক্ষার্থীর নাম লিখে দ্রুত খুঁজুন..."
                  className={`${erpInput} pl-10`}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-[13px]">
                  <span className="font-semibold text-[#172033]">
                    এন্ট্রি অগ্রগতি: {entryProgress.completed} / {entryProgress.totalCount} জন
                  </span>
                  <span className="font-mono font-bold text-[#15803D] tabular-nums">
                    {entryProgress.pct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                    style={{ width: `${entryProgress.pct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] text-xs sm:text-[13px]">
              <div className="flex flex-wrap items-center gap-3 text-[#475569]">
                <span>
                  পূর্ণমান:{' '}
                  <strong className="font-mono text-[#172033] tabular-nums">
                    {subjectFullMarks}
                  </strong>{' '}
                  · পাস নম্বর:{' '}
                  <strong className="font-mono text-[#15803D] tabular-nums">
                    {subjectPassMarks}
                  </strong>
                </span>
                {currentExam?.marks_deadline && (
                  <span className="inline-flex items-center gap-1 text-[#64748B] font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    শেষ সময়: {currentExam.marks_deadline.split('T')[0]}
                  </span>
                )}
                {currentExamSubject?.marks_status === 'reopened' && (
                  <StatusBadge tone="warning">অ্যাডমিন কর্তৃক পুনরায় খোলা</StatusBadge>
                )}
              </div>

              <div className="flex items-center gap-2">
                {entryProgress.errors > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold">
                    <AlertCircle className="w-4 h-4" /> {entryProgress.errors}টি নম্বরে ভুল আছে
                  </span>
                )}
                {isMarksLocked ? (
                  <StatusBadge tone="error">
                    <Lock className="w-3.5 h-3.5 mr-1" />
                    নম্বর লক করা আছে
                  </StatusBadge>
                ) : autoSaveState === 'saving' ? (
                  <span className="inline-flex items-center gap-1.5 text-[#B45309] font-medium">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> খসড়া সেভ হচ্ছে...
                  </span>
                ) : autoSaveState === 'saved' && lastSavedAt ? (
                  <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium tabular-nums">
                    <CheckCircle2 className="w-4 h-4" /> স্বয়ংক্রিয় সেভ হয়েছে ({lastSavedAt})
                  </span>
                ) : autoSaveState === 'error' ? (
                  <span className="text-[#DC2626] font-medium">খসড়া সেভ ব্যর্থ হয়েছে</span>
                ) : (
                  <span className="text-[#64748B]">
                    টিপস: কম্পিউটারে <kbd className="px-1.5 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11px]">Enter</kbd> চাপলে পরের রোলে যাবে
                  </span>
                )}
              </div>
            </div>
          </div>

          {filteredEnrollments.length === 0 ? (
            <div className={`${erpCard} p-8 text-center text-sm text-[#64748B]`}>
              কোনো শিক্ষার্থী পাওয়া যায়নি।
            </div>
          ) : (
            <>
              {/* MOBILE CARD MODE (Senior-Friendly Large Touch Inputs) */}
              <div className="md:hidden space-y-3">
                {filteredEnrollments.map((enr) => {
                  const st = students.find((s) => s.id === enr.student_id);
                  const d = markDraft[enr.student_id] || {
                    written: '0',
                    mcq: '0',
                    practical: '0',
                    componentScores: {},
                    attendance_status: 'present' as MarkAttendanceStatus,
                    remarks: '',
                  };
                  const overrideKey = `${effectiveExamId}:${effectiveSubjectId}:${enr.student_id}`;
                  const { total, invalidReason } = computeRowTotal(d);
                  const disabledInputs = isMarksLocked || d.attendance_status !== 'present';

                  const updateRow = (updater: (cur: MarkRowDraft) => MarkRowDraft) => {
                    setMarkOverrides((prev) => ({
                      ...prev,
                      [overrideKey]: updater(d),
                    }));
                    setDirtyScopeKey(currentScopeKey);
                  };

                  return (
                    <div
                      key={enr.id}
                      className={`${erpCard} p-4 space-y-3.5 ${
                        invalidReason ? 'border-[#DC2626] bg-[#FEF2F2]/40' : ''
                      }`}
                    >
                      {/* Student Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] font-mono text-sm font-bold text-[#15803D] tabular-nums">
                              রোল #{enr.roll_number}
                            </span>
                            <span className="text-base font-bold text-[#172033] truncate">
                              {st?.full_name_bn || '—'}
                            </span>
                          </div>
                          {st?.student_code && (
                            <div className="text-xs font-mono text-[#64748B] mt-1 tabular-nums">
                              আইডি: {st.student_code}
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-medium text-[#64748B]">মোট নম্বর</div>
                          <div
                            className={`text-xl font-mono font-bold tabular-nums ${
                              invalidReason
                                ? 'text-[#DC2626]'
                                : d.attendance_status !== 'present'
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                            }`}
                          >
                            {d.attendance_status === 'absent'
                              ? 'AB'
                              : d.attendance_status === 'exempted'
                              ? 'EX'
                              : d.attendance_status === 'withheld'
                              ? 'WH'
                              : total}
                          </div>
                        </div>
                      </div>

                      {/* Quick Attendance Toggle */}
                      <div className="grid grid-cols-2 gap-2">
                        {ATTENDANCE_OPTIONS.slice(0, 2).map((opt) => {
                          const active = d.attendance_status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={isMarksLocked}
                              onClick={() =>
                                updateRow((cur) => ({
                                  ...cur,
                                  attendance_status: opt.value,
                                }))
                              }
                              className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                                active
                                  ? opt.value === 'present'
                                    ? 'bg-[#15803D] text-white border-[#15803D]'
                                    : 'bg-[#DC2626] text-white border-[#DC2626]'
                                  : 'bg-white text-[#475569] border-[#E2E8F0]'
                              }`}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>

                      {/* Marks Inputs */}
                      {activeComponents.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3">
                          {activeComponents.map((comp) => (
                            <div key={comp.id}>
                              <label className="block text-xs font-semibold text-[#475569] mb-1">
                                {comp.title_bn} (/{comp.full_marks})
                              </label>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                min={0}
                                max={comp.full_marks}
                                disabled={disabledInputs}
                                value={
                                  d.attendance_status === 'present'
                                    ? d.componentScores[comp.id] ?? '0'
                                    : '0'
                                }
                                onChange={(e) =>
                                  updateRow((cur) => ({
                                    ...cur,
                                    componentScores: {
                                      ...cur.componentScores,
                                      [comp.id]: e.target.value,
                                    },
                                  }))
                                }
                                className={`${erpInput} min-h-[48px] text-base font-mono font-bold text-center tabular-nums`}
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-[#475569] mb-1">
                              লিখিত
                            </label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min={0}
                              max={subjectFullMarks}
                              disabled={disabledInputs}
                              value={d.attendance_status === 'present' ? d.written : '0'}
                              onChange={(e) =>
                                updateRow((cur) => ({ ...cur, written: e.target.value }))
                              }
                              className={`${erpInput} min-h-[48px] text-base font-mono font-bold text-center tabular-nums`}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#475569] mb-1">
                              MCQ
                            </label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min={0}
                              max={subjectFullMarks}
                              disabled={disabledInputs}
                              value={d.attendance_status === 'present' ? d.mcq : '0'}
                              onChange={(e) =>
                                updateRow((cur) => ({ ...cur, mcq: e.target.value }))
                              }
                              className={`${erpInput} min-h-[48px] text-base font-mono font-bold text-center tabular-nums`}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#475569] mb-1">
                              ব্যবহারিক
                            </label>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min={0}
                              max={subjectFullMarks}
                              disabled={disabledInputs}
                              value={d.attendance_status === 'present' ? d.practical : '0'}
                              onChange={(e) =>
                                updateRow((cur) => ({ ...cur, practical: e.target.value }))
                              }
                              className={`${erpInput} min-h-[48px] text-base font-mono font-bold text-center tabular-nums`}
                            />
                          </div>
                        </div>
                      )}

                      {invalidReason && (
                        <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626] flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{invalidReason}</span>
                        </div>
                      )}

                      <input
                        type="text"
                        disabled={isMarksLocked}
                        value={d.remarks}
                        onChange={(e) =>
                          updateRow((cur) => ({ ...cur, remarks: e.target.value }))
                        }
                        placeholder="ঐচ্ছিক মন্তব্য লিখুন (যেমন: ভালো করেছে)"
                        className={erpInput}
                      />
                    </div>
                  );
                })}

                {!isMarksLocked && (
                  <div className={`${erpCard} p-3.5 grid grid-cols-2 gap-2.5`}>
                    <button
                      type="button"
                      disabled={savingMarks || hasValidationErrors}
                      onClick={() => persistMarks('draft', false)}
                      className={erpBtnSecondary}
                    >
                      <Save className="w-4 h-4" />
                      <span>খসড়া সেভ</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingMarks || hasValidationErrors}
                      onClick={() => setConfirmSubmitOpen(true)}
                      className={erpBtnPrimary}
                    >
                      <Send className="w-4 h-4" />
                      <span>চূড়ান্ত জমা</span>
                    </button>
                  </div>
                )}
              </div>

              {/* DESKTOP KEYBOARD-FIRST TABLE */}
              <div className={`hidden md:block ${erpTableWrap}`}>
                <table className={erpTable}>
                  <thead className={erpThead}>
                    <tr>
                      <th className={erpTh}>রোল</th>
                      <th className={erpTh}>শিক্ষার্থী ও আইডি</th>
                      <th className={erpTh}>উপস্থিতি</th>
                      {activeComponents.length > 0 ? (
                        activeComponents.map((comp) => (
                          <th key={comp.id} className={erpTh}>
                            {comp.title_bn}{' '}
                            <span className="text-xs font-mono text-[#15803D] tabular-nums">
                              (/{comp.full_marks})
                            </span>
                          </th>
                        ))
                      ) : (
                        <>
                          <th className={erpTh}>লিখিত</th>
                          <th className={erpTh}>MCQ</th>
                          <th className={erpTh}>ব্যবহারিক</th>
                        </>
                      )}
                      <th className={`${erpTh} text-center`}>মোট</th>
                      <th className={erpTh}>মন্তব্য</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEnrollments.map((enr, rowIdx) => {
                      const st = students.find((s) => s.id === enr.student_id);
                      const d = markDraft[enr.student_id] || {
                        written: '0',
                        mcq: '0',
                        practical: '0',
                        componentScores: {},
                        attendance_status: 'present' as MarkAttendanceStatus,
                        remarks: '',
                      };
                      const overrideKey = `${effectiveExamId}:${effectiveSubjectId}:${enr.student_id}`;
                      const { total, invalidReason } = computeRowTotal(d);
                      const disabledInputs = isMarksLocked || d.attendance_status !== 'present';

                      const updateRow = (updater: (cur: MarkRowDraft) => MarkRowDraft) => {
                        setMarkOverrides((prev) => ({
                          ...prev,
                          [overrideKey]: updater(d),
                        }));
                        setDirtyScopeKey(currentScopeKey);
                      };

                      return (
                        <tr
                          key={enr.id}
                          className={`${erpTr} ${invalidReason ? 'bg-[#FEF2F2]' : ''}`}
                        >
                          <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                            #{enr.roll_number}
                          </td>
                          <td className={erpTd}>
                            <div className="font-semibold text-[#172033]">
                              {st?.full_name_bn || '—'}
                            </div>
                            <div className="text-xs font-mono text-[#64748B] tabular-nums">
                              {st?.student_code || ''}
                            </div>
                          </td>
                          <td className={erpTd}>
                            <select
                              disabled={isMarksLocked}
                              value={d.attendance_status}
                              onChange={(e) =>
                                updateRow((cur) => ({
                                  ...cur,
                                  attendance_status: e.target.value as MarkAttendanceStatus,
                                }))
                              }
                              className={`${erpSelect} min-h-[38px] py-1 text-xs`}
                            >
                              {ATTENDANCE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>

                          {activeComponents.length > 0 ? (
                            activeComponents.map((comp) => (
                              <td key={comp.id} className={erpTd}>
                                <input
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={comp.full_marks}
                                  disabled={disabledInputs}
                                  data-mark-cell={`comp-${comp.id}:${rowIdx}`}
                                  onKeyDown={(e) =>
                                    handleEnterMoveNext(e, `comp-${comp.id}`, rowIdx)
                                  }
                                  value={
                                    d.attendance_status === 'present'
                                      ? d.componentScores[comp.id] ?? '0'
                                      : '0'
                                  }
                                  onChange={(e) =>
                                    updateRow((cur) => ({
                                      ...cur,
                                      componentScores: {
                                        ...cur.componentScores,
                                        [comp.id]: e.target.value,
                                      },
                                    }))
                                  }
                                  className={`${erpInput} w-24 min-h-[38px] py-1 font-mono font-semibold text-center tabular-nums`}
                                />
                              </td>
                            ))
                          ) : (
                            <>
                              <td className={erpTd}>
                                <input
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={subjectFullMarks}
                                  disabled={disabledInputs}
                                  data-mark-cell={`written:${rowIdx}`}
                                  onKeyDown={(e) => handleEnterMoveNext(e, 'written', rowIdx)}
                                  value={d.attendance_status === 'present' ? d.written : '0'}
                                  onChange={(e) =>
                                    updateRow((cur) => ({ ...cur, written: e.target.value }))
                                  }
                                  className={`${erpInput} w-24 min-h-[38px] py-1 font-mono font-semibold text-center tabular-nums`}
                                />
                              </td>
                              <td className={erpTd}>
                                <input
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={subjectFullMarks}
                                  disabled={disabledInputs}
                                  data-mark-cell={`mcq:${rowIdx}`}
                                  onKeyDown={(e) => handleEnterMoveNext(e, 'mcq', rowIdx)}
                                  value={d.attendance_status === 'present' ? d.mcq : '0'}
                                  onChange={(e) =>
                                    updateRow((cur) => ({ ...cur, mcq: e.target.value }))
                                  }
                                  className={`${erpInput} w-24 min-h-[38px] py-1 font-mono font-semibold text-center tabular-nums`}
                                />
                              </td>
                              <td className={erpTd}>
                                <input
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={subjectFullMarks}
                                  disabled={disabledInputs}
                                  data-mark-cell={`practical:${rowIdx}`}
                                  onKeyDown={(e) => handleEnterMoveNext(e, 'practical', rowIdx)}
                                  value={d.attendance_status === 'present' ? d.practical : '0'}
                                  onChange={(e) =>
                                    updateRow((cur) => ({ ...cur, practical: e.target.value }))
                                  }
                                  className={`${erpInput} w-24 min-h-[38px] py-1 font-mono font-semibold text-center tabular-nums`}
                                />
                              </td>
                            </>
                          )}

                          <td className={`${erpTd} text-center`}>
                            <span
                              className={`font-mono text-sm font-bold tabular-nums ${
                                invalidReason
                                  ? 'text-[#DC2626]'
                                  : d.attendance_status !== 'present'
                                  ? 'text-[#B45309]'
                                  : 'text-[#15803D]'
                              }`}
                            >
                              {d.attendance_status === 'absent'
                                ? 'AB'
                                : d.attendance_status === 'exempted'
                                ? 'EX'
                                : d.attendance_status === 'withheld'
                                ? 'WH'
                                : total}
                            </span>
                            {invalidReason && (
                              <div className="text-[11px] text-[#DC2626] mt-0.5">
                                {invalidReason}
                              </div>
                            )}
                          </td>
                          <td className={erpTd}>
                            <input
                              type="text"
                              disabled={isMarksLocked}
                              value={d.remarks}
                              onChange={(e) =>
                                updateRow((cur) => ({ ...cur, remarks: e.target.value }))
                              }
                              placeholder="মন্তব্য"
                              className={`${erpInput} w-32 min-h-[38px] py-1 text-xs`}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* Confirm Final Submission Modal */}
      {confirmSubmitOpen && (
        <div
          className={erpModalOverlay}
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            className={`${erpModalPanel} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-base font-bold text-[#172033]">
              <Lock className="w-4 h-4 text-[#D97706]" />
              <span>নম্বর চূড়ান্ত জমা ও লক নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
              আপনি কি নিশ্চিত যে এই বিষয়ের সকল শিক্ষার্থীর ({examEnrollments.length} জন) নম্বর
              চূড়ান্তভাবে জমা দিতে চান? জমা দেওয়ার পর এই বিষয়ের নম্বর লক হয়ে যাবে এবং অ্যাডমিন
              পুনরায় না খোলা পর্যন্ত আর পরিবর্তন করা যাবে না।
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className={erpBtnSecondary}
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={savingMarks}
                onClick={() => persistMarks('submit', false)}
                className={erpBtnPrimary}
              >
                <Send className="w-4 h-4" />
                <span>{savingMarks ? 'জমা হচ্ছে...' : 'নিশ্চিত জমা দিন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
