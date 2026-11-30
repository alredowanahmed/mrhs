'use client';

import React, { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, SectionCard, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
import {
  erpCard,
  erpInput,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function TeacherAttendanceHistoryPage() {
  const {
    sessions,
    classes,
    students,
    enrollments,
    attendanceRecords,
    attendanceCorrections,
    selectedSessionId,
    setSelectedSessionId,
    selectedClassId,
    setSelectedClassId,
  } = useTeacherPortal();

  const [dateFilter, setDateFilter] = useState('');

  const filteredRecords = useMemo(() => {
    return attendanceRecords
      .filter((r) => (!dateFilter ? true : r.attendance_date === dateFilter))
      .slice(0, 100);
  }, [attendanceRecords, dateFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="উপস্থিতি ইতিহাস ও সংশোধন অনুরোধ"
        description="সংরক্ষিত উপস্থিতি রেকর্ড এবং অ্যাডমিনের কাছে প্রেরিত সংশোধন অনুরোধের অবস্থা"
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

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className={`${erpInput} w-auto`}
        />
      </div>

      <SectionCard
        title="উপস্থিতি রেকর্ডসমূহ"
        subtitle={`সর্বশেষ ${filteredRecords.length}টি রেকর্ড`}
      >
        {filteredRecords.length === 0 ? (
          <EmptyState
            icon={History}
            title="কোনো উপস্থিতি রেকর্ড নেই"
            description="নির্বাচিত শ্রেণি ও তারিখে এখনো কোনো হাজিরা রেকর্ড সংরক্ষিত হয়নি।"
          />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>তারিখ</th>
                  <th className={erpTh}>রোল</th>
                  <th className={erpTh}>শিক্ষার্থী</th>
                  <th className={erpTh}>অবস্থা</th>
                  <th className={erpTh}>মন্তব্য</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => {
                  const st = students.find((s) => s.id === rec.student_id);
                  const enr = enrollments.find((e) => e.id === rec.enrollment_id);
                  return (
                    <tr key={rec.id} className={erpTr}>
                      <td className={`${erpTd} font-mono tabular-nums`}>{rec.attendance_date}</td>
                      <td className={`${erpTd} font-mono font-semibold text-[#15803D] tabular-nums`}>
                        {enr ? `#${enr.roll_number}` : '—'}
                      </td>
                      <td className={`${erpTd} font-medium`}>{st?.full_name_bn || '—'}</td>
                      <td className={erpTd}>
                        <StatusBadge tone={getSemanticTone(rec.status)}>{rec.status}</StatusBadge>
                      </td>
                      <td className={`${erpTd} text-[#64748B]`}>{rec.remarks || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="উপস্থিতি সংশোধন অনুরোধসমূহ"
        subtitle="অ্যাডমিন অনুমোদনের অবস্থা"
      >
        {attendanceCorrections.length === 0 ? (
          <p className="text-xs text-[#64748B]">কোনো সংশোধন অনুরোধ এখনো পাঠানো হয়নি।</p>
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>শিক্ষার্থী</th>
                  <th className={erpTh}>পূর্বের অবস্থা</th>
                  <th className={erpTh}>অনুরোধকৃত অবস্থা</th>
                  <th className={erpTh}>কারণ</th>
                  <th className={erpTh}>অনুমোদন অবস্থা</th>
                </tr>
              </thead>
              <tbody>
                {attendanceCorrections.map((c) => {
                  const st = students.find((s) => s.id === c.student_id);
                  return (
                    <tr key={c.id} className={erpTr}>
                      <td className={`${erpTd} font-medium`}>{st?.full_name_bn || '—'}</td>
                      <td className={erpTd}>
                        <StatusBadge tone={getSemanticTone(c.previous_status)}>
                          {c.previous_status}
                        </StatusBadge>
                      </td>
                      <td className={erpTd}>
                        <StatusBadge tone={getSemanticTone(c.requested_status)}>
                          {c.requested_status}
                        </StatusBadge>
                      </td>
                      <td className={`${erpTd} text-[#475569]`}>{c.reason}</td>
                      <td className={erpTd}>
                        <StatusBadge tone={getSemanticTone(c.approval_status)}>
                          {c.approval_status}
                        </StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
