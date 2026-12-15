'use client';

import React from 'react';
import { Calendar, Download, FileText } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function TeacherRoutinePage() {
  const { routines } = useTeacherPortal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="ক্লাস রুটিন, সিলেবাস ও একাডেমিক ক্যালেন্ডার"
        description="বিদ্যালয় প্রশাসন কর্তৃক প্রকাশিত রুটিন, পাঠ্যসূচি ও পরীক্ষার সময়সূচি ডাউনলোড করুন"
      />

      {routines.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="কোনো রুটিন বা সিলেবাস পাওয়া যায়নি"
          description="প্রকাশিত রুটিন ও সিলেবাস ফাইলসমূহ এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {routines.map((item) => (
            <div key={item.id} className={`${erpCard} p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D] shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <StatusBadge tone="brand">{item.category}</StatusBadge>
                </div>
                <h3 className="text-sm font-bold text-[#172033] leading-snug">{item.title_bn}</h3>
                {item.title_en && <p className="text-xs text-[#64748B]">{item.title_en}</p>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
                <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                  {item.created_at ? item.created_at.split('T')[0] : ''}
                </span>
                {sanitizeHttpUrl(item.file_url) && (
                  <a
                    href={sanitizeHttpUrl(item.file_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={erpBtnSecondary}
                  >
                    <Download className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>ডাউনলোড</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
