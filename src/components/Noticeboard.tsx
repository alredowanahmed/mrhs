'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { formatDate } from '@/lib/utils';
import { FileText, Download, Calendar, Tag, ChevronDown, CheckCircle2, ArrowRight } from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData, NoticeRecord } from '@/lib/data/school-store';

export type NoticeItem = NoticeRecord;

interface NoticeboardProps {
  isHighlight?: boolean;
}

export function Noticeboard({ isHighlight = false }: NoticeboardProps) {
  const { t, locale } = useI18n();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadNotices = React.useCallback(async () => {
    try {
      const data = await getSchoolData<NoticeItem>('notices', {
        onlyPublished: true,
        throwOnError: true,
      });
      setFetchError(null);
      setNotices(data);
    } catch (err: any) {
      console.warn('Noticeboard fetch note:', err);
      setFetchError(err?.message || 'Database connection failed');
      setNotices([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function runInitialFetch() {
      try {
        const data = await getSchoolData<NoticeItem>('notices', {
          onlyPublished: true,
          throwOnError: true,
        });
        if (!isMounted) return;
        setFetchError(null);
        setNotices(data);
      } catch (err: any) {
        console.warn('Noticeboard fetch note:', err);
        if (!isMounted) return;
        setFetchError(err?.message || 'Database connection failed');
        setNotices([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void runInitialFetch();

    const unsubscribe = subscribeToTable('notices', () => {
      if (isMounted) void loadNotices();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadNotices]);

  const categories = [
    { id: 'all', label: t.notices.allFilter },
    { id: 'academic', label: t.notices.academicFilter },
    { id: 'exam', label: t.notices.examFilter },
    { id: 'admission', label: t.notices.admissionFilter },
    { id: 'administrative', label: t.notices.adminFilter },
  ];

  const filteredNotices =
    activeCategory === 'all'
      ? notices
      : notices.filter((n) => n.category === activeCategory);

  const toggleExpand = (id: string) => {
    setExpandedNoticeId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="notices" className="py-16 md:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-sky-800 mb-1">
              {t.institution.name} · {t.institution.eiinLabel}: {t.institution.eiinValue}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              দাপ্তরিক প্রজ্ঞাপন ও <span className="font-serif italic font-normal text-amber-800">বিজ্ঞপ্তি ফলক</span>
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-1">
              {t.notices.sectionSubtitle}
            </p>
          </div>

          {isHighlight ? (
            <Link
              href="/notices"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>
                {locale === 'en'
                  ? `View All Notices (${notices.length})`
                  : `সকল প্রজ্ঞাপন দেখুন (${notices.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          ) : (
            <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeCategory === cat.id
                      ? 'bg-white text-[#0F2C59] shadow-sm'
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse space-y-2">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-200 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 font-medium text-sm">
              {fetchError
                ? locale === 'en'
                  ? 'Unable to load notices from the database right now.'
                  : 'ডাটাবেজ থেকে নোটিশ বোর্ডের তথ্য লোড করা যায়নি।'
                : notices.length === 0
                  ? t.notices.emptyNotice
                  : t.notices.emptyFilteredNotice}
            </p>
            {fetchError && (
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  void loadNotices();
                }}
                className="mt-4 inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-4 py-2 rounded-lg text-xs font-semibold transition-all"
              >
                <span>{locale === 'en' ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {(isHighlight ? filteredNotices.slice(0, 3) : filteredNotices).map((notice) => {
              const isExpanded = expandedNoticeId === notice.id;
              const title = locale === 'bn' ? notice.title_bn : notice.title_en;
              const content = locale === 'bn' ? notice.content_bn : notice.content_en;

              return (
                <div
                  key={notice.id}
                  className={`bg-white border rounded-xl p-5 transition-all shadow-sm ${
                    notice.is_pinned
                      ? 'border-amber-300 ring-1 ring-amber-200/50 bg-amber-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="sm:w-36 flex-shrink-0 flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-sky-700" />
                        <span>{formatDate(notice.published_at, locale)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 uppercase">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <span>{notice.category}</span>
                      </div>
                      {notice.is_pinned && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-amber-600" />
                          <span>Pinned</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <h3
                        onClick={() => toggleExpand(notice.id)}
                        className="text-base sm:text-lg font-bold text-slate-900 hover:text-sky-700 cursor-pointer transition-colors leading-snug"
                      >
                        {title}
                      </h3>

                      <p className={`mt-2 text-sm text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                        {content}
                      </p>

                      <button
                        onClick={() => toggleExpand(notice.id)}
                        className="mt-2 text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1"
                      >
                        <span>
                          {isExpanded
                            ? locale === 'bn'
                              ? 'সংক্ষেপ করুন'
                              : 'Show less'
                            : locale === 'bn'
                              ? 'সম্পূর্ণ পড়ুন'
                              : 'Read details'}
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                    </div>

                    {notice.file_url && (
                      <div className="sm:flex-shrink-0 pt-2 sm:pt-0">
                        <a
                          href={notice.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-medium px-3.5 py-2 rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-300" />
                          <span>{t.notices.downloadPdf}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
