'use client';

import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Save, Search, Send } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatCard } from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpSelect,
} from '@/components/erp/ui/erp-styles';

const ATT_STATUSES = [
  { value: 'present', label: 'উপস্থিত' },
  { value: 'absent', label: 'অনুপস্থিত' },
  { value: 'late', label: 'বিলম্ব' },
  { value: 'excused', label: 'ছুটি' },
] as const;

export default function TeacherAttendancePage() {
  const [studentQuery, setStudentQuery] = useState('');
  const {
    sessions,
    classes,
    students,
    classEnrollments,
    selectedSessionId,
    setSelectedSessionId,
    selectedClassId,
    setSelectedClassId,
    attDate,
    setAttDate,
    attDraft,
    setAttOverrides,
    attendanceRecords,
    correctionReason,
    setCorrectionReason,
    handleSaveAttendance,
    handleRequestCorrection,
  } = useTeacherPortal();

  const summaryCounts = useMemo(() => {
    const counts = { present: 0, absent: 0, late: 0, excused: 0 };
    for (const enr of classEnrollments) {
      const s = attDraft[enr.student_id] || 'present';
      counts[s]++;
    }
    return counts;
  }, [classEnrollments, attDraft]);

  const filteredEnrollments = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return classEnrollments;
    return classEnrollments.filter((enr) => {
      const st = students.find((s) => s.id === enr.student_id);
      return (
        String(enr.roll_number).toLowerCase().includes(q) ||
        (st?.full_name_bn || '').toLowerCase().includes(q) ||
        (st?.full_name_en || '').toLowerCase().includes(q) ||
        (st?.student_code || '').toLowerCase().includes(q)
      );
    });
  }, [classEnrollments, students, studentQuery]);

  const presentPct =
    classEnrollments.length > 0
      ? Math.round((summaryCounts.present / classEnrollments.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="দৈনিক উপস্থিতি গ্রহণ"
        description="সেশন, শ্রেণি ও তারিখ নির্বাচন করে সহজে ১ ট্যাপে উপস্থিতি সংরক্ষণ করুন"
        actions={
          <button
            type="button"
            disabled={classEnrollments.length === 0}
            onClick={handleSaveAttendance}
            className={erpBtnPrimary}
          >
            <Save className="w-4 h-4" />
            <span>উপস্থিতি সংরক্ষণ করুন</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="মোট শিক্ষার্থী" value={classEnrollments.length} />
        <StatCard
          label="উপস্থিত"
          value={summaryCounts.present}
          sublabel={`${presentPct}% উপস্থিতি`}
          tone="green"
        />
        <StatCard label="অনুপস্থিত" value={summaryCounts.absent} tone="error" />
        <StatCard
          label="বিলম্ব / ছুটি"
          value={summaryCounts.late + summaryCounts.excused}
          tone="warning"
        />
      </div>

      <div className={`${erpCard} p-4 space-y-3.5`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className={`${erpSelect} w-full`}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                সেশন: {s.name}
              </option>
            ))}
          </select>

          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className={`${erpSelect} w-full`}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_bn}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={attDate}
            onChange={(e) => setAttDate(e.target.value)}
            className={`${erpInput} w-full`}
          />

          <button
            type="button"
            onClick={() => {
              const allPresent: Record<string, 'present'> = {};
              classEnrollments.forEach((enr) => {
                allPresent[`${attDate}:${enr.student_id}`] = 'present';
              });
              setAttOverrides((prev) => ({ ...prev, ...allPresent }));
            }}
            className={`${erpBtnSecondary} w-full`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
            <span>সবাইকে উপস্থিত করুন</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="রোল নম্বর বা নাম লিখে দ্রুত খুঁজুন..."
              className={`${erpInput} pl-10`}
            />
          </div>

          <input
            type="text"
            value={correctionReason}
            onChange={(e) => setCorrectionReason(e.target.value)}
            placeholder="আগের সংরক্ষিত হাজিরা সংশোধনের কারণ লিখুন (প্রয়োজনে)..."
            className={erpInput}
          />
        </div>
      </div>

      {classEnrollments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="এই শ্রেণিতে তালিকাভুক্ত শিক্ষার্থী নেই"
          description="উপস্থিতি গ্রহণের জন্য শিক্ষার্থী তালিকাভুক্ত আছে এমন শ্রেণি নির্বাচন করুন।"
        />
      ) : (
        <div className="space-y-3">
          {filteredEnrollments.map((enr) => {
            const st = students.find((s) => s.id === enr.student_id);
            const val = attDraft[enr.student_id] || 'present';
            const existing = attendanceRecords.find(
              (r) => r.student_id === enr.student_id && r.attendance_date === attDate
            );

            return (
              <div
                key={enr.id}
                className={`${erpCard} p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] font-mono font-bold text-xs sm:text-sm text-[#15803D] tabular-nums">
                      #{enr.roll_number}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#172033]">
                      {st?.full_name_bn || 'শিক্ষার্থী'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[#64748B] mt-1 tabular-nums">
                    {st?.student_code || ''}
                    {existing ? ` · সংরক্ষিত অবস্থা: ${existing.status}` : ''}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  {ATT_STATUSES.map((opt) => {
                    const active = val === opt.value;
                    const activeCls =
                      opt.value === 'present'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : opt.value === 'absent'
                        ? 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-[#D97706] text-white border-[#D97706]';

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setAttOverrides((prev) => ({
                            ...prev,
                            [`${attDate}:${enr.student_id}`]: opt.value,
                          }))
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? activeCls
                            : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}

                  {existing && existing.status !== val && (
                    <button
                      type="button"
                      onClick={() => handleRequestCorrection(existing, val)}
                      className={`col-span-2 sm:col-span-1 ${erpBtnSecondary}`}
                    >
                      <Send className="w-4 h-4 text-[#15803D]" />
                      <span>সংশোধন পাঠান</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <div className={`${erpCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div className="text-xs sm:text-[13px] text-[#475569]">
              উপস্থিত: <strong className="text-[#15803D] font-mono">{summaryCounts.present}</strong> · অনুপস্থিত:{' '}
              <strong className="text-[#DC2626] font-mono">{summaryCounts.absent}</strong> · বিলম্ব/ছুটি:{' '}
              <strong className="text-[#B45309] font-mono">{summaryCounts.late + summaryCounts.excused}</strong>
            </div>
            <button
              type="button"
              disabled={classEnrollments.length === 0}
              onClick={handleSaveAttendance}
              className={`${erpBtnPrimary} w-full sm:w-auto`}
            >
              <Save className="w-4 h-4" />
              <span>আজকের উপস্থিতি সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
