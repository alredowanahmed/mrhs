'use client';

import React, { useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useTeacherPortal, type MarkAttendanceStatus, type MarkRowDraft } from '@/components/erp/TeacherPortalContext';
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

export default function TeacherMarksEntryPage() {
  const csvInputRef = useRef<HTMLInputElement | null>(null);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="পরীক্ষার নম্বর এন্ট্রি ও অনুমোদন"
        description="নির্ধারিত পরীক্ষা ও বিষয়ে রোল অনুযায়ী নম্বর এন্ট্রি, CSV ইমপোর্ট/এক্সপোর্ট এবং স্বয়ংক্রিয় খসড়া সংরক্ষণ"
        actions={
          accessibleExams.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className={erpBtnSecondary}
              >
                <Download className="w-3.5 h-3.5 text-[#15803D]" />
                <span>CSV ডাউনলোড</span>
              </button>
              {!isMarksLocked && (
                <>
                  <label className={erpBtnSecondary}>
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803D]" />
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
                    <Save className="w-3.5 h-3.5" />
                    <span>খসড়া সংরক্ষণ</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingMarks || hasValidationErrors}
                    onClick={() => setConfirmSubmitOpen(true)}
                    className={erpBtnPrimary}
                  >
                    <Send className="w-3.5 h-3.5" />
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
          {/* Filters & Auto-Save Status */}
          <div className={`${erpCard} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={effectiveExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className={`${erpSelect} flex-1 min-w-[240px]`}
              >
                {accessibleExams.map((ex) => {
                  const cls = classes.find((c) => c.id === ex.class_id);
                  const ses = sessions.find((s) => s.id === ex.session_id);
                  return (
                    <option key={ex.id} value={ex.id}>
                      {ex.name_bn} — {cls?.name_bn || ''} ({ses?.name || ''}) [{ex.status}]
                    </option>
                  );
                })}
              </select>

              <select
                value={effectiveSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className={`${erpSelect} font-semibold min-w-[200px]`}
              >
                {accessibleSubjectsForExam.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_bn} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] text-xs">
              <div className="flex flex-wrap items-center gap-3 text-[#475569]">
                <span>
                  পূর্ণমান:{' '}
                  <strong className="font-mono text-[#172033] tabular-nums">{subjectFullMarks}</strong> · পাস
                  নম্বর:{' '}
                  <strong className="font-mono text-[#15803D] tabular-nums">{subjectPassMarks}</strong>
                </span>
                {currentExam?.marks_deadline && (
                  <span className="inline-flex items-center gap-1 text-[#64748B] font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    জমা দেওয়ার শেষ সময়: {currentExam.marks_deadline.split('T')[0]}
                  </span>
                )}
                {currentExamSubject?.marks_status === 'reopened' && (
                  <StatusBadge tone="warning">অ্যাডমিন কর্তৃক পুনরায় খোলা</StatusBadge>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isMarksLocked ? (
                  <StatusBadge tone="error">
                    <Lock className="w-3 h-3 mr-1" />
                    নম্বর লক করা আছে (সম্পাদনার জন্য অ্যাডমিনের অনুমতি প্রয়োজন)
                  </StatusBadge>
                ) : autoSaveState === 'saving' ? (
                  <span className="inline-flex items-center gap-1.5 text-[#D97706] font-medium">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> খসড়া সংরক্ষিত হচ্ছে...
                  </span>
                ) : autoSaveState === 'saved' && lastSavedAt ? (
                  <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-medium tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" /> স্বয়ংক্রিয় খসড়া সংরক্ষিত ({lastSavedAt})
                  </span>
                ) : autoSaveState === 'error' ? (
                  <span className="text-[#DC2626] font-medium">স্বয়ংক্রিয় খসড়া সংরক্ষণ ব্যর্থ</span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Marks Table */}
          <div className={erpTableWrap}>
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
                        <span className="text-[10px] font-mono text-[#15803D] tabular-nums">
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
                {examEnrollments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-xs text-[#64748B]">
                      এই পরীক্ষার শ্রেণিতে কোনো তালিকাভুক্ত শিক্ষার্থী পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  examEnrollments.map((enr) => {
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
                          <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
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
                            className={`${erpSelect} min-h-[34px] py-1 text-xs`}
                          >
                            <option value="present">উপস্থিত (Present)</option>
                            <option value="absent">অনুপস্থিত (AB)</option>
                            <option value="exempted">অব্যাহতি (EX)</option>
                            <option value="withheld">স্থগিত (WH)</option>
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
                                className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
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
                                value={d.attendance_status === 'present' ? d.written : '0'}
                                onChange={(e) =>
                                  updateRow((cur) => ({ ...cur, written: e.target.value }))
                                }
                                className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                              />
                            </td>
                            <td className={erpTd}>
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={subjectFullMarks}
                                disabled={disabledInputs}
                                value={d.attendance_status === 'present' ? d.mcq : '0'}
                                onChange={(e) =>
                                  updateRow((cur) => ({ ...cur, mcq: e.target.value }))
                                }
                                className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                              />
                            </td>
                            <td className={erpTd}>
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={subjectFullMarks}
                                disabled={disabledInputs}
                                value={d.attendance_status === 'present' ? d.practical : '0'}
                                onChange={(e) =>
                                  updateRow((cur) => ({ ...cur, practical: e.target.value }))
                                }
                                className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                              />
                            </td>
                          </>
                        )}

                        <td className={`${erpTd} text-center`}>
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              invalidReason
                                ? 'text-[#DC2626]'
                                : d.attendance_status !== 'present'
                                ? 'text-[#D97706]'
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
                            <div className="text-[10px] text-[#DC2626] mt-0.5">{invalidReason}</div>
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
                            className={`${erpInput} w-28 min-h-[34px] py-1 text-xs`}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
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
            <div className="flex items-center gap-2 text-sm font-bold text-[#172033]">
              <Lock className="w-4 h-4 text-[#D97706]" />
              <span>নম্বর চূড়ান্ত জমা ও লক নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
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
                <Send className="w-3.5 h-3.5" />
                <span>{savingMarks ? 'জমা হচ্ছে...' : 'নিশ্চিত জমা দিন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
