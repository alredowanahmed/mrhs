'use client';

import React from 'react';
import { Calendar, Download, FileText } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function StudentRoutinePage() {
  const { routines } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="ক্লাস রুটিন, সিলেবাস ও একাডেমিক ক্যালেন্ডার"
        description="বিদ্যালয়ের প্রকাশিত ক্লাস রুটিন, পরীক্ষার সময়সূচি ও সিলেবাস পিডিএফ ডাউনলোড করুন।"
      />

      {routines.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="কোনো রুটিন বা সিলেবাস ফাইল পাওয়া যায়নি"
          description="বিদ্যালয় থেকে রুটিন বা সিলেবাস আপলোড করা হলে এখানে তালিকাভুক্ত হবে।"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routines.map((dl) => (
            <div key={dl.id} className={`${erpCard} p-4 flex items-center justify-between gap-3`}>
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#172033] truncate">{dl.title_bn}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge tone="brand">{dl.category}</StatusBadge>
                    {dl.created_at && (
                      <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                        {dl.created_at.split('T')[0]}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {sanitizeHttpUrl(dl.file_url) && (
                <a
                  href={sanitizeHttpUrl(dl.file_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={erpBtnSecondary}
                >
                  <Download className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>ডাউনলোড</span>
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
