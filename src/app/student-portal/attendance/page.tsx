'use client';

import React from 'react';
import { CalendarCheck2 } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpTable, erpTableWrap, erpTd, erpTh, erpThead, erpTr } from '@/components/erp/ui/erp-styles';

export default function StudentAttendancePage() {
  const { studentAttendance, attendancePct } = useStudentPortal();

  const presentCount = studentAttendance.filter((a) => a.status === 'present').length;
  const lateCount = studentAttendance.filter((a) => a.status === 'late').length;
  const absentCount = studentAttendance.filter((a) => a.status === 'absent').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="দৈনিক উপস্থিতি ও হাজিরা রেকর্ড"
        description="আপনার শ্রেণির দৈনিক উপস্থিতির হার এবং তারিখভিত্তিক হাজিরা বিবরণ।"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="উপস্থিতির হার" value={`${attendancePct}%`} icon={CalendarCheck2} tone="green" />
        <StatCard label="মোট উপস্থিত (Present)" value={presentCount} tone="green" />
        <StatCard label="বিলম্বিত (Late)" value={lateCount} tone="warning" />
        <StatCard label="অনুপস্থিত (Absent)" value={absentCount} tone={absentCount > 0 ? 'error' : 'neutral'} />
      </div>

      {studentAttendance.length === 0 ? (
        <EmptyState icon={CalendarCheck2} title="কোনো উপস্থিতির রেকর্ড পাওয়া যায়নি" />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>তারিখ</th>
                <th className={erpTh}>অবস্থা (Status)</th>
                <th className={erpTh}>মন্তব্য</th>
              </tr>
            </thead>
            <tbody>
              {studentAttendance.map((a) => (
                <tr key={a.id} className={erpTr}>
                  <td className={`${erpTd} font-mono font-semibold tabular-nums`}>{a.attendance_date}</td>
                  <td className={erpTd}>
                    <StatusBadge tone={getSemanticTone(a.status)}>{a.status}</StatusBadge>
                  </td>
                  <td className={`${erpTd} text-[#64748B]`}>{a.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
