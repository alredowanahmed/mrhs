'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, CalendarCheck, ClipboardCheck } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { EmptyState, PageHeader, SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function TeacherClassesPage() {
  const {
    assignments,
    sessions,
    classes,
    sections,
    subjects,
    enrollments,
    setSelectedClassId,
    setSelectedSessionId,
  } = useTeacherPortal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="আমার নির্ধারিত শ্রেণি ও শাখা"
        description="আপনার জন্য নির্ধারিত শ্রেণি, শাখা এবং শ্রেণি-শিক্ষক দায়িত্বের পূর্ণ তালিকা"
      />

      {assignments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="কোনো শ্রেণি অ্যাসাইনমেন্ট পাওয়া যায়নি"
          description="অ্যাডমিনের মাধ্যমে আপনার অ্যাকাউন্টে শ্রেণি ও বিষয় যুক্ত হলে এখানে প্রদর্শিত হবে।"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignments.map((a) => {
            const ses = sessions.find((s) => s.id === a.session_id);
            const cls = classes.find((c) => c.id === a.class_id);
            const sec = sections.find((s) => s.id === a.section_id);
            const sub = subjects.find((s) => s.id === a.subject_id);
            const count = enrollments.filter(
              (e) =>
                e.session_id === a.session_id &&
                e.class_id === a.class_id &&
                (!a.section_id || e.section_id === a.section_id)
            ).length;

            return (
              <div key={a.id} className={`${erpCard} p-5 flex flex-col justify-between gap-4`}>
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#172033]">
                        {cls?.name_bn || 'শ্রেণি'}
                        {sec ? ` (${sec.name_bn})` : ''}
                      </h3>
                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                        সেশন {ses?.name || '—'} · {count} জন শিক্ষার্থী
                      </div>
                    </div>
                    <StatusBadge tone={a.is_class_teacher ? 'success' : 'neutral'}>
                      {a.is_class_teacher ? 'শ্রেণি শিক্ষক' : 'বিষয় শিক্ষক'}
                    </StatusBadge>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">পাঠ্যবিষয়</div>
                    <div className="text-xs font-semibold text-[#172033] mt-0.5">
                      {sub?.name_bn || 'বিষয়'} ({sub?.code || '—'})
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/teacher-portal/attendance"
                    onClick={() => {
                      setSelectedSessionId(a.session_id);
                      setSelectedClassId(a.class_id);
                    }}
                    className={erpBtnSecondary}
                  >
                    <CalendarCheck className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>উপস্থিতি</span>
                  </Link>
                  <Link href="/teacher-portal/marks" className={erpBtnSecondary}>
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>নম্বর এন্ট্রি</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SectionCard
        title="শ্রেণিভিত্তিক নির্দেশনা"
        subtitle="উপস্থিতি এবং পরীক্ষার নম্বর এন্ট্রির নিয়মাবলি"
      >
        <p className="text-xs text-[#64748B] leading-relaxed">
          উপস্থিতি ও পরীক্ষার নম্বর কেবল আপনার নির্ধারিত শ্রেণি ও বিষয়ের জন্য প্রযোজ্য। কোনো শ্রেণি বা বিষয় অনুপস্থিত থাকলে অ্যাডমিন পোর্টালের একাডেমিক অ্যাসাইনমেন্ট সেকশন থেকে যুক্ত করে নিতে হবে।
        </p>
      </SectionCard>
    </div>
  );
}
