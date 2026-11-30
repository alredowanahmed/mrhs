'use client';

import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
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

export default function TeacherStudentsPage() {
  const {
    sessions,
    classes,
    sections,
    students,
    classEnrollments,
    selectedSessionId,
    setSelectedSessionId,
    selectedClassId,
    setSelectedClassId,
  } = useTeacherPortal();

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return classEnrollments;
    return classEnrollments.filter((enr) => {
      const st = students.find((s) => s.id === enr.student_id);
      return (
        String(enr.roll_number).includes(q) ||
        (st?.full_name_bn || '').toLowerCase().includes(q) ||
        (st?.full_name_en || '').toLowerCase().includes(q) ||
        (st?.student_code || '').toLowerCase().includes(q)
      );
    });
  }, [classEnrollments, students, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="শ্রেণিভিত্তিক শিক্ষার্থী তালিকা"
        description="সেশন ও শ্রেণি অনুযায়ী নিবন্ধিত শিক্ষার্থীদের রোল, স্টুডেন্ট আইডি ও যোগাযোগের বিবরণ"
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

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম, রোল বা স্টুডেন্ট আইডি দিয়ে খুঁজুন..."
            className={`${erpInput} pl-9`}
          />
        </div>

        <span className="text-xs font-mono text-[#64748B] tabular-nums">
          মোট {filtered.length} জন
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="কোনো শিক্ষার্থী পাওয়া যায়নি"
          description="নির্বাচিত সেশন বা শ্রেণিতে তালিকাভুক্ত শিক্ষার্থী নেই অথবা অনুসন্ধানের সাথে মেলেনি।"
        />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>রোল</th>
                <th className={erpTh}>স্টুডেন্ট আইডি</th>
                <th className={erpTh}>শিক্ষার্থীর নাম</th>
                <th className={erpTh}>শাখা ও বিভাগ</th>
                <th className={erpTh}>মোবাইল</th>
                <th className={erpTh}>অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((enr) => {
                const st = students.find((s) => s.id === enr.student_id);
                const sec = sections.find((s) => s.id === enr.section_id);
                return (
                  <tr key={enr.id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                      #{enr.roll_number}
                    </td>
                    <td className={`${erpTd} font-mono text-xs tabular-nums text-[#475569]`}>
                      {st?.student_code || '—'}
                    </td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{st?.full_name_bn || '—'}</div>
                      {st?.full_name_en && (
                        <div className="text-[11px] text-[#64748B]">{st.full_name_en}</div>
                      )}
                    </td>
                    <td className={erpTd}>
                      {sec?.name_bn || 'সাধারণ'} · {enr.stream}
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#475569]`}>
                      {st?.phone || '—'}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone={getSemanticTone(enr.enrollment_status)}>
                        {enr.enrollment_status}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
