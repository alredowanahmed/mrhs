'use client';

import React from 'react';
import { BookMarked, ExternalLink } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function StudentHomeworkPage() {
  const { studentHomeworks, subjects, classes } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="বাড়ির কাজ ও অ্যাসাইনমেন্ট"
        description="আপনার শ্রেণির শিক্ষকদের দেওয়া নির্ধারিত বাড়ির কাজ এবং জমাদানের শেষ তারিখ।"
      />

      {studentHomeworks.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="কোনো চলমান বাড়ির কাজ নেই"
          description="শিক্ষক নতুন বাড়ির কাজ প্রকাশ করলে এখানে দেখতে পাবেন।"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {studentHomeworks.map((hw) => {
            const sub = subjects.find((s) => s.id === hw.subject_id);
            const cls = classes.find((c) => c.id === hw.class_id);
            return (
              <div key={hw.id} className={`${erpCard} p-4 sm:p-5 space-y-2.5`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#172033]">{hw.title_bn}</div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      {cls?.name_bn || '—'} {sub ? `· ${sub.name_bn}` : ''}
                    </div>
                  </div>
                  <StatusBadge tone={hw.status === 'published' ? 'warning' : 'neutral'}>
                    জমা: {hw.due_date}
                  </StatusBadge>
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">{hw.description}</p>

                {sanitizeHttpUrl(hw.attachment_url) && (
                  <div className="pt-2 border-t border-[#E2E8F0]">
                    <a
                      href={sanitizeHttpUrl(hw.attachment_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={erpBtnSecondary}
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>সংযুক্ত ফাইল দেখুন</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
