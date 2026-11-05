'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Bell, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { subscribeToTable } from '@/lib/supabase/realtime';

export function NoticeTicker() {
  const { t, locale } = useI18n();
  const [tickerText, setTickerText] = useState<{ bn: string; en: string }>({
    bn: 'জরুরি বিজ্ঞপ্তি: ২০২৬ শিক্ষাবর্ষের ভর্তি কার্যক্রম ও ষাণ্মাসিক মূল্যায়ন সংক্রান্ত বিস্তারিত নির্দেশনা প্রকাশিত হয়েছে।',
    en: 'Notice: Admission instructions and mid-term evaluation directives have been officially published.'
  });

  useEffect(() => {
    async function fetchLatestNotice() {
      try {
        const { data } = await (supabase.from('notices') as any)
          .select('title_bn, title_en')
          .eq('status', 'published')
          .order('is_pinned', { ascending: false })
          .order('published_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (data) {
          setTickerText({
            bn: data.title_bn,
            en: data.title_en || data.title_bn
          });
        }
      } catch {
        // Fallback
      }
    }

    fetchLatestNotice();

    const unsubscribe = subscribeToTable('notices', () => {
      fetchLatestNotice();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const urgentNotice = locale === 'bn' ? tickerText.bn : tickerText.en;

  return (
    <div
      role="region"
      aria-label="Urgent Announcements Ticker"
      className="bg-amber-50 border-y border-amber-200 text-slate-800 text-xs sm:text-sm py-2 px-4"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-shrink-0 font-bold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded">
          <Bell className="w-3.5 h-3.5 text-amber-800 animate-pulse" aria-hidden="true" />
          <span>{t.notices.latestCirculars}:</span>
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="truncate font-medium text-slate-800">
            {urgentNotice}
          </div>
        </div>

        <a
          href="#notices"
          className="flex-shrink-0 inline-flex items-center gap-1 font-semibold text-amber-900 hover:text-amber-950 hover:underline"
        >
          <span>{t.notices.viewAll}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
