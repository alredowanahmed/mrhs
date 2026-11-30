'use client';

import React from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpTable, erpTableWrap, erpTd, erpTh, erpThead, erpTr } from '@/components/erp/ui/erp-styles';

export default function TeacherSubjectsPage() {
  const { assignments, subjects, classes, sections, sessions } = useTeacherPortal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="নির্ধারিত পাঠ্যবিষয়"
        description="আপনার পাঠদানকৃত প্রতিটি বিষয়ের পূর্ণমান, পাস নম্বর ও শ্রেণি বণ্টন"
      />

      {assignments.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="কোনো পাঠ্যবিষয় নির্ধারিত নেই"
          description="অ্যাডমিন পোর্টাল থেকে বিষয় বণ্টন সম্পন্ন হলে এখানে তালিকা দেখা যাবে।"
        />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>কোড</th>
                <th className={erpTh}>বিষয়ের নাম</th>
                <th className={erpTh}>শ্রেণি ও শাখা</th>
                <th className={erpTh}>বিভাগ (Stream)</th>
                <th className={erpTh}>পূর্ণমান / পাস</th>
                <th className={erpTh}>ধরন</th>
                <th className={erpTh}>সেশন</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => {
                const sub = subjects.find((s) => s.id === a.subject_id);
                const cls = classes.find((c) => c.id === a.class_id);
                const sec = sections.find((s) => s.id === a.section_id);
                const ses = sessions.find((s) => s.id === a.session_id);
                return (
                  <tr key={a.id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-semibold text-[#15803D] tabular-nums`}>
                      {sub?.code || '—'}
                    </td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{sub?.name_bn || 'বিষয়'}</div>
                      {sub?.name_en && <div className="text-[11px] text-[#64748B]">{sub.name_en}</div>}
                    </td>
                    <td className={erpTd}>
                      {cls?.name_bn || '—'}
                      {sec ? ` (${sec.name_bn})` : ''}
                    </td>
                    <td className={erpTd}>{sub?.stream || 'All'}</td>
                    <td className={`${erpTd} font-mono tabular-nums`}>
                      {sub?.full_marks ?? 100} / {sub?.pass_marks ?? 33}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone={sub?.is_optional ? 'warning' : 'brand'}>
                        {sub?.is_optional ? 'ঐচ্ছিক' : 'বাধ্যতামূলক'}
                      </StatusBadge>
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                      {ses?.name || '—'}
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
