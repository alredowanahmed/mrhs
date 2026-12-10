'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { useHeaderData } from '@/lib/data/use-header-data';
import { Bell, ArrowRight } from 'lucide-react';

export function NoticeTicker() {
  const { t, locale } = useI18n();
  const { latestNotices } = useHeaderData();

  if (!latestNotices || latestNotices.length === 0) {
    return null;
  }

  const top = latestNotices[0];
  const urgentNotice =
    locale === 'en' ? top.title_en || top.title_bn : top.title_bn || top.title_en;

  if (!urgentNotice) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Latest Announcements Ticker"
      className="bg-amber-50 border-b border-amber-200 text-slate-800 text-xs sm:text-[13px] py-2 px-3 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5 flex-shrink-0 font-bold text-amber-900 bg-amber-200/80 px-2 sm:px-2.5 py-0.5 rounded">
          <Bell className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline whitespace-nowrap">{t.notices.latestCirculars}:</span>
        </div>

        <Link
          href="/notices"
          className="flex-1 min-w-0 truncate font-medium text-slate-800 hover:text-amber-900 hover:underline transition-colors"
        >
          {urgentNotice}
        </Link>

        <Link
          href="/notices"
          className="flex-shrink-0 inline-flex items-center gap-1 font-semibold text-amber-900 hover:text-amber-950 hover:underline whitespace-nowrap"
        >
          <span>{t.notices.viewAll}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
