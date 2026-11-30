'use client';

import React, { useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
import {
  erpCard,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function TeacherPerformancePage() {
  const {
    sessions,
    classes,
    students,
    classEnrollments,
    attendanceRecords,
    summaries,
    selectedSessionId,
    setSelectedSessionId,
    selectedClassId,
    setSelectedClassId,
  } = useTeacherPortal();

  const rows = useMemo(() => {
    return classEnrollments.map((enr) => {
      const st = students.find((s) => s.id === enr.student_id);
      const recs = attendanceRecords.filter((r) => r.student_id === enr.student_id);
      const presentCount = recs.filter((r) => r.status === 'present' || r.status === 'late').length;
      const attPct = recs.length > 0 ? Math.round((presentCount / recs.length) * 100) : null;

      const stuSums = summaries.filter((s) => s.student_id === enr.student_id);
      const latestSum = stuSums[0] || null;

      return {
        enr,
        st,
        attPct,
        attTotal: recs.length,
        latestSum,
      };
    });
  }, [classEnrollments, students, attendanceRecords, summaries]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="শিক্ষার্থী পারফরম্যান্স ট্র্যাকার"
        description="শ্রেণির প্রতিটি শিক্ষার্থীর উপস্থিতি ও সর্বশেষ পরীক্ষার জিপিএ সমন্বিত পর্যবেক্ষণ"
      />

      <div className={`${erpCard} p-4 flex flex-wrap items-center gap-3`}>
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
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি"
          description="নির্বাচিত শ্রেণিতে শিক্ষার্থী নিবন্ধিত থাকলে এখানে তাদের পারফরম্যান্স দেখা যাবে।"
        />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>রোল</th>
                <th className={erpTh}>শিক্ষার্থী</th>
                <th className={erpTh}>উপস্থিতির হার</th>
                <th className={erpTh}>সর্বশেষ নম্বর</th>
                <th className={erpTh}>সর্বশেষ GPA / গ্রেড</th>
                <th className={erpTh}>মূল্যায়ন</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ enr, st, attPct, attTotal, latestSum }) => (
                <tr key={enr.id} className={erpTr}>
                  <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                    #{enr.roll_number}
                  </td>
                  <td className={erpTd}>
                    <div className="font-semibold text-[#172033]">{st?.full_name_bn || '—'}</div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {st?.student_code || ''}
                    </div>
                  </td>
                  <td className={`${erpTd} font-mono tabular-nums`}>
                    {attPct !== null ? `${attPct}% (${attTotal} দিন)` : 'রেকর্ড নেই'}
                  </td>
                  <td className={`${erpTd} font-mono tabular-nums`}>
                    {latestSum
                      ? `${latestSum.obtained_marks} / ${latestSum.total_full_marks}`
                      : '—'}
                  </td>
                  <td className={`${erpTd} font-mono font-semibold tabular-nums`}>
                    {latestSum ? `${Number(latestSum.gpa).toFixed(2)} (${latestSum.grade_letter})` : '—'}
                  </td>
                  <td className={erpTd}>
                    {latestSum ? (
                      <StatusBadge tone={getSemanticTone(latestSum.result_status)}>
                        {latestSum.result_status}
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">অপেক্ষমাণ</StatusBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
