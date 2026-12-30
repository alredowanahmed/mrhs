'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { formatDate } from '@/lib/utils';
import {
  FileText,
  Download,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Search,
  X,
  Pin,
  RefreshCw,
} from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData, NoticeRecord } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { isCareerNotice } from './CareerPageView';

export type NoticeItem = NoticeRecord;

interface NoticeboardProps {
  isHighlight?: boolean;
}

const NOTICES_PER_PAGE = 6;

export function Noticeboard({ isHighlight = false }: NoticeboardProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadNotices = useCallback(async () => {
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

    async function runInitialLoad() {
      try {
        const data = await getSchoolData<NoticeItem>('notices', {
          onlyPublished: true,
          throwOnError: true,
        });
        if (!isMounted) return;
        setFetchError(null);
        setNotices(data);
      } catch (err: any) {
        if (!isMounted) return;
        console.warn('Noticeboard fetch note:', err);
        setFetchError(err?.message || 'Database connection failed');
        setNotices([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void runInitialLoad();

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
    { id: 'career', label: isEn ? 'Careers' : 'নিয়োগ বিজ্ঞপ্তি' },
    { id: 'administrative', label: t.notices.adminFilter },
    { id: 'emergency', label: isEn ? 'Urgent' : 'জরুরি' },
  ];

  // Dynamic month options extracted strictly from published notice dates
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const n of notices) {
      const ym = (n.published_at || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) months.add(ym);
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [notices]);

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = notices.filter((n) => {
      if (activeCategory === 'career') {
        if (!isCareerNotice(n)) return false;
      } else if (activeCategory !== 'all' && n.category !== activeCategory) {
        return false;
      }

      const pubDate = (n.published_at || '').slice(0, 10);
      if (selectedDate && pubDate !== selectedDate) return false;
      if (selectedMonth !== 'all' && pubDate.slice(0, 7) !== selectedMonth) return false;

      if (q) {
        const haystack = `${n.title_bn || ''} ${n.title_en || ''} ${n.content_bn || ''} ${n.content_en || ''} ${n.category || ''} ${n.file_name || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
        return a.is_pinned ? -1 : 1;
      }
      const timeA = new Date(a.published_at).getTime() || 0;
      const timeB = new Date(b.published_at).getTime() || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [notices, activeCategory, searchQuery, selectedMonth, selectedDate, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredNotices.length / NOTICES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedNotices = useMemo(() => {
    if (isHighlight) return filteredNotices.slice(0, 3);
    const start = (safePage - 1) * NOTICES_PER_PAGE;
    return filteredNotices.slice(start, start + NOTICES_PER_PAGE);
  }, [filteredNotices, isHighlight, safePage]);

  const hasActiveFilters =
    activeCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    selectedMonth !== 'all' ||
    selectedDate !== '';

  const resetFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setSelectedMonth('all');
    setSelectedDate('');
    setSortOrder('newest');
    setCurrentPage(1);
  };

  const toggleExpand = (id: string) => {
    setExpandedNoticeId((prev) => (prev === id ? null : id));
  };

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
      year: 'numeric',
      month: 'long',
    });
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

          {isHighlight && (
            <Link
              href="/notices"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>
                {isEn
                  ? `View All Notices (${notices.length})`
                  : `সকল প্রজ্ঞাপন দেখুন (${notices.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          )}
        </div>

        {/* Smart Notice Search & Filter Bar (Full Archive View) */}
        {!isHighlight && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 mb-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Keyword / Title Search */}
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label={isEn ? 'Search notices by title or keyword' : 'নোটিশের শিরোনাম বা বিষয়বস্তু খুঁজুন'}
                  placeholder={
                    isEn
                      ? 'Search by title, keyword, or circular...'
                      : 'শিরোনাম, কীওয়ার্ড বা বিষয়বস্তু দিয়ে নোটিশ খুঁজুন...'
                  }
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2C59] focus:bg-white transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label={isEn ? 'Clear search' : 'সার্চ মুছুন'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Month Filter */}
              <div className="md:col-span-3">
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setSelectedDate('');
                    setCurrentPage(1);
                  }}
                  aria-label={isEn ? 'Filter by month' : 'মাস অনুযায়ী ফিল্টার'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#0F2C59]"
                >
                  <option value="all">{isEn ? 'All Months' : 'সকল মাস'}</option>
                  {availableMonths.map((ym) => (
                    <option key={ym} value={ym}>
                      {formatMonthLabel(ym)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Exact Date Filter */}
              <div className="md:col-span-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    if (e.target.value) setSelectedMonth('all');
                    setCurrentPage(1);
                  }}
                  aria-label={isEn ? 'Filter by exact date' : 'নির্দিষ্ট তারিখ'}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 font-mono focus:outline-none focus:border-[#0F2C59]"
                />
              </div>

              {/* Sort Order */}
              <div className="md:col-span-2">
                <select
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value as 'newest' | 'oldest');
                    setCurrentPage(1);
                  }}
                  aria-label={isEn ? 'Sort notices' : 'ক্রম নির্বাচন'}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#0F2C59]"
                >
                  <option value="newest">{isEn ? 'Newest First' : 'সর্বশেষ প্রথম'}</option>
                  <option value="oldest">{isEn ? 'Oldest First' : 'পুরাতন প্রথম'}</option>
                </select>
              </div>
            </div>

            {/* Category Filter Tabs + Result Count */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat.id
                        ? 'bg-white text-[#0F2C59] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums shrink-0">
                <span>
                  {isEn
                    ? `Showing ${filteredNotices.length} of ${notices.length} notices`
                    : `মোট ${notices.length}টির মধ্যে ${filteredNotices.length}টি নোটিশ`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-sky-800 font-semibold hover:underline cursor-pointer"
                  >
                    {isEn ? 'Reset' : 'রিসেট'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse space-y-2.5">
                <div className="h-3.5 bg-slate-200 rounded w-1/4" />
                <div className="h-4 bg-slate-200 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : paginatedNotices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 font-medium text-sm">
              {fetchError
                ? isEn
                  ? 'Unable to load notices from the database right now.'
                  : 'ডাটাবেজ থেকে নোটিশ বোর্ডের তথ্য লোড করা যায়নি।'
                : notices.length === 0
                  ? t.notices.emptyNotice
                  : t.notices.emptyFilteredNotice}
            </p>
            {fetchError ? (
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  void loadNotices();
                }}
                className="mt-4 inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-4 py-2 rounded-lg text-xs font-semibold transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isEn ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
              </button>
            ) : (
              hasActiveFilters &&
              !isHighlight && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>{isEn ? 'Clear all filters' : 'সব ফিল্টার মুছে ফেলুন'}</span>
                </button>
              )
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedNotices.map((notice) => {
              const isExpanded = expandedNoticeId === notice.id;
              const title = locale === 'bn' ? notice.title_bn : notice.title_en;
              const content = locale === 'bn' ? notice.content_bn : notice.content_en;
              const resolvedFileUrl = notice.file_url ? resolveStorageUrl(notice.file_url) || notice.file_url : null;

              return (
                <article
                  key={notice.id}
                  className={`bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
                    notice.is_pinned
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Clean Unboxed Metadata Line */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                          <Calendar className="w-3.5 h-3.5 text-sky-700" />
                          <span>{formatDate(notice.published_at, locale)}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-sky-800 capitalize">{notice.category}</span>
                        {notice.is_pinned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                              <Pin className="w-3 h-3" />
                              <span>{isEn ? 'Pinned' : 'গুরুত্বপূর্ণ'}</span>
                            </span>
                          </>
                        )}
                      </div>

                      <h3
                        onClick={() => toggleExpand(notice.id)}
                        className="text-base sm:text-lg font-bold text-slate-900 hover:text-[#0F2C59] cursor-pointer transition-colors leading-snug"
                      >
                        {title}
                      </h3>

                      <p className={`mt-2 text-sm text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                        {content}
                      </p>

                      <button
                        type="button"
                        onClick={() => toggleExpand(notice.id)}
                        aria-expanded={isExpanded}
                        className="mt-2.5 text-xs font-semibold text-sky-800 hover:text-[#0F2C59] inline-flex items-center gap-1 cursor-pointer"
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

                    {sanitizeHttpUrl(resolvedFileUrl) && (
                      <div className="sm:flex-shrink-0 pt-1 sm:pt-0">
                        <a
                          href={sanitizeHttpUrl(resolvedFileUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={notice.file_name || undefined}
                          className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-300" />
                          <span>{t.notices.downloadPdf}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination Controls (Full Archive View) */}
        {!isHighlight && !isLoading && filteredNotices.length > NOTICES_PER_PAGE && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200">
            <div className="text-xs text-slate-500 tabular-nums">
              {isEn
                ? `Page ${safePage} of ${totalPages}`
                : `পৃষ্ঠা ${safePage} / ${totalPages}`}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{isEn ? 'Previous' : 'আগের'}</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    pageNum === safePage
                      ? 'bg-[#0F2C59] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>{isEn ? 'Next' : 'পরের'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
