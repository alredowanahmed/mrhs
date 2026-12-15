'use client';

import React from 'react';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentNoticesPage() {
  const { notifications, myAdmissions, notices, handleMarkNotificationRead } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="বিজ্ঞপ্তি, পোর্টাল আপডেট ও ভর্তি অবস্থা"
        description="আপনার ব্যক্তিগত নোটিফিকেশন, ভর্তি আবেদন ট্র্যাকিং ও বিদ্যালয়ের প্রকাশিত সার্কুলার।"
      />

      {myAdmissions.length > 0 && (
        <SectionCard title="অনলাইন ভর্তি আবেদনের অবস্থা" subtitle="আপনার অ্যাকাউন্টের সাথে সংযুক্ত আবেদনসমূহ">
          <div className="space-y-2.5">
            {myAdmissions.map((adm) => (
              <div key={adm.id} className={`${erpSubCard} p-3.5 text-xs space-y-1`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#15803D] tabular-nums">{adm.application_no}</span>
                  <StatusBadge tone={getSemanticTone(adm.status)}>{adm.status}</StatusBadge>
                </div>
                <div className="font-semibold text-[#172033]">
                  {adm.student_name_bn} · {adm.applying_for_class}
                </div>
                {adm.review_notes && <div className="text-[#64748B]">{adm.review_notes}</div>}
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="পোর্টাল নোটিফিকেশন" subtitle="ব্যক্তিগত ও শ্রেণিভিত্তিক আপডেট">
          {notifications.length === 0 ? (
            <EmptyState icon={Bell} title="কোনো নতুন পোর্টাল নোটিফিকেশন নেই" />
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div key={n.id} className={`${erpSubCard} p-3.5 text-xs flex items-start justify-between gap-3`}>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#172033]">{n.title_bn}</span>
                      {!n.is_read && <StatusBadge tone="brand">নতুন</StatusBadge>}
                    </div>
                    <p className="text-[#475569] leading-relaxed">{n.body}</p>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {new Date(n.created_at).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkNotificationRead(n.id)}
                      className={`${erpBtnSecondary} min-h-[32px] px-2.5 py-1 shrink-0`}
                    >
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>পঠিত</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="বিদ্যালয় নোটিশ বোর্ড" subtitle="সর্বশেষ প্রকাশিত অফিসিয়াল বিজ্ঞপ্তি">
          {notices.length === 0 ? (
            <EmptyState icon={Bell} title="কোনো প্রকাশিত বিজ্ঞপ্তি নেই" />
          ) : (
            <div className="space-y-2.5">
              {notices.map((n) => (
                <div key={n.id} className={`${erpSubCard} p-3.5 text-xs space-y-1.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#172033]">{n.title_bn}</span>
                    <StatusBadge tone="neutral">{n.category}</StatusBadge>
                  </div>
                  <p className="text-[#475569] line-clamp-3 leading-relaxed">{n.content_bn}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {n.published_at?.split('T')[0]}
                    </span>
                    {sanitizeHttpUrl(n.file_url) && (
                      <a
                        href={sanitizeHttpUrl(n.file_url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#15803D] font-semibold hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>সংযুক্তি</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
