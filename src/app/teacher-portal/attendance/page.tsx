'use client';

import React, { useMemo } from 'react';
import { CalendarCheck, Save, Send } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="দৈনিক উপস্থিতি গ্রহণ"
        description="সেশন, শ্রেণি ও তারিখ নির্বাচন করে উপস্থিতি সংরক্ষণ অথবা সংশোধন অনুরোধ পাঠান"
        actions={
          <button
            type="button"
            disabled={classEnrollments.length === 0}
            onClick={handleSaveAttendance}
            className={erpBtnPrimary}
          >
            <Save className="w-3.5 h-3.5" />
            <span>উপস্থিতি সংরক্ষণ করুন</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="মোট শিক্ষার্থী" value={classEnrollments.length} />
        <StatCard label="উপস্থিত" value={summaryCounts.present} tone="green" />
        <StatCard label="অনুপস্থিত" value={summaryCounts.absent} tone="error" />
        <StatCard label="বিলম্ব / ছুটি" value={summaryCounts.late + summaryCounts.excused} tone="warning" />
      </div>

      <div className={`${erpCard} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className={erpSelect}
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
            className={erpSelect}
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
            className={`${erpInput} w-auto`}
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
            className={erpBtnSecondary}
          >
            সবাইকে উপস্থিত চিহ্নিত করুন
          </button>
        </div>

        <input
          type="text"
          value={correctionReason}
          onChange={(e) => setCorrectionReason(e.target.value)}
          placeholder="আগে সংরক্ষিত উপস্থিতি সংশোধনের অনুরোধ করতে চাইলে এখানে কারণ লিখে নিচে 'সংশোধন পাঠান' চাপুন..."
          className={erpInput}
        />
      </div>

      {classEnrollments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="এই শ্রেণিতে তালিকাভুক্ত শিক্ষার্থী নেই"
          description="উপস্থিতি গ্রহণের জন্য শিক্ষার্থী তালিকাভুক্ত আছে এমন শ্রেণি নির্বাচন করুন।"
        />
      ) : (
        <div className="space-y-2">
          {classEnrollments.map((enr) => {
            const st = students.find((s) => s.id === enr.student_id);
            const val = attDraft[enr.student_id] || 'present';
            const existing = attendanceRecords.find(
              (r) => r.student_id === enr.student_id && r.attendance_date === attDate
            );

            return (
              <div
                key={enr.id}
                className={`${erpCard} px-4 py-3 flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#15803D] tabular-nums">
                      #{enr.roll_number}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-[#172033]">
                      {st?.full_name_bn || 'শিক্ষার্থী'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                    {st?.student_code || ''}
                    {existing ? ` · সংরক্ষিত অবস্থা: ${existing.status}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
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
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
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
                      className={erpBtnSecondary}
                    >
                      <Send className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>সংশোধন পাঠান</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
