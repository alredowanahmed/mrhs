'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { Download, FileText, ArrowRight, Search, X, RefreshCw } from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData, DownloadRecord } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';

interface DownloadItem {
  id: string;
  title_bn: string;
  title_en: string;
  category: 'syllabus' | 'routine' | 'forms' | 'calendar' | 'general';
  rawCategory: string;
  fileType: string;
  size: string;
  file_url: string;
  created_at?: string;
}

interface DownloadsCenterProps {
  isHighlight?: boolean;
}

export function DownloadsCenter({ isHighlight = false }: DownloadsCenterProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadDownloads = useCallback(async () => {
    try {
      const data = await getSchoolData<DownloadRecord>('public_downloads', { throwOnError: true });
      const mapped: DownloadItem[] = data.map((item, idx) => {
        const normalizedCategory: DownloadItem['category'] =
          item.category === 'admission' || item.category === 'form'
            ? 'forms'
            : item.category === 'routine' || item.category === 'calendar' || item.category === 'general'
              ? item.category
              : 'syllabus';

        const resolvedUrl = resolveStorageUrl(item.file_url) || item.file_url || '#';
        const shortType = item.file_type
          ? item.file_type.includes('pdf')
            ? 'PDF'
            : item.file_type.split('/').pop()?.toUpperCase() || 'FILE'
          : 'PDF';

        return {
          id: item.id || `dl-${idx}`,
          title_bn: item.title_bn,
          title_en: item.title_en || item.title_bn,
          category: normalizedCategory,
          rawCategory: item.category || normalizedCategory,
          fileType: shortType,
          size: item.file_size_bytes
            ? item.file_size_bytes >= 1024 * 1024
              ? `${(item.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.max(1, Math.round(item.file_size_bytes / 1024))} KB`
            : 'PDF',
          file_url: resolvedUrl,
          created_at: item.created_at,
        };
      });
      setFetchError(null);
      setDownloads(mapped);
    } catch (err: any) {
      setFetchError(err?.message || 'Failed to load downloads');
      setDownloads([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function runInitialLoad() {
      try {
        const data = await getSchoolData<DownloadRecord>('public_downloads', { throwOnError: true });
        if (!isMounted) return;
        const mapped: DownloadItem[] = data.map((item, idx) => {
          const normalizedCategory: DownloadItem['category'] =
            item.category === 'admission' || item.category === 'form'
              ? 'forms'
              : item.category === 'routine' || item.category === 'calendar' || item.category === 'general'
                ? item.category
                : 'syllabus';

          const resolvedUrl = resolveStorageUrl(item.file_url) || item.file_url || '#';
          const shortType = item.file_type
            ? item.file_type.includes('pdf')
              ? 'PDF'
              : item.file_type.split('/').pop()?.toUpperCase() || 'FILE'
            : 'PDF';

          return {
            id: item.id || `dl-${idx}`,
            title_bn: item.title_bn,
            title_en: item.title_en || item.title_bn,
            category: normalizedCategory,
            rawCategory: item.category || normalizedCategory,
            fileType: shortType,
            size: item.file_size_bytes
              ? item.file_size_bytes >= 1024 * 1024
                ? `${(item.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
                : `${Math.max(1, Math.round(item.file_size_bytes / 1024))} KB`
              : 'PDF',
            file_url: resolvedUrl,
            created_at: item.created_at,
          };
        });
        setFetchError(null);
        setDownloads(mapped);
      } catch (err: any) {
        if (!isMounted) return;
        setFetchError(err?.message || 'Failed to load downloads');
        setDownloads([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void runInitialLoad();

    const unsubscribe = subscribeToTable('public_downloads', () => {
      if (isMounted) void loadDownloads();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadDownloads]);

  const tabs = useMemo(() => {
    const countFor = (cat: string) =>
      cat === 'all' ? downloads.length : downloads.filter((d) => d.category === cat).length;

    return [
      { id: 'all', label: isEn ? `All (${countFor('all')})` : `সকল নথি (${countFor('all')})` },
      { id: 'syllabus', label: `${t.downloads.syllabusTab} (${countFor('syllabus')})` },
      { id: 'routine', label: `${t.downloads.routineTab} (${countFor('routine')})` },
      { id: 'forms', label: `${t.downloads.formsTab} (${countFor('forms')})` },
      { id: 'calendar', label: `${t.downloads.calendarTab} (${countFor('calendar')})` },
      { id: 'general', label: isEn ? `General (${countFor('general')})` : `সাধারণ (${countFor('general')})` },
    ];
  }, [downloads, isEn, t.downloads]);

  const filteredDownloads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return downloads.filter((d) => {
      if (activeTab !== 'all' && d.category !== activeTab) return false;
      if (q) {
        const hay = `${d.title_bn} ${d.title_en} ${d.category} ${d.rawCategory} ${d.fileType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [downloads, activeTab, searchQuery]);

  const visibleItems = isHighlight ? filteredDownloads.slice(0, 4) : filteredDownloads;

  return (
    <section id="downloads" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
              {t.institution.name}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              সিলেবাস ও পাবলিক <span className="font-serif italic font-normal text-amber-800">ডাউনলোড কর্নার</span>
            </h2>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">
              {t.downloads.sectionSubtitle}
            </p>
          </div>

          {isHighlight && (
            <Link
              href="/downloads"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>
                {isEn
                  ? `View All Downloads (${downloads.length})`
                  : `সকল নথি ও সিলেবাস দেখুন (${downloads.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          )}
        </div>

        {/* Smart Download Search & Category Tabs (Full Page View) */}
        {!isHighlight && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 mb-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xl">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={isEn ? 'Search downloadable files' : 'ডাউনলোডযোগ্য নথি খুঁজুন'}
                  placeholder={
                    isEn
                      ? 'Search syllabus, routine, admission form, or PDF...'
                      : 'সিলেবাস, ক্লাস রুটিন, ভর্তি ফরম বা নথির নাম খুঁজুন...'
                  }
                  className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2C59]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={isEn ? 'Clear search' : 'সার্চ মুছুন'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-500 tabular-nums shrink-0">
                {isEn
                  ? `${filteredDownloads.length} document(s) available`
                  : `${filteredDownloads.length}টি নথি পাওয়া গেছে`}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-lg">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#0F2C59] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4">
                    {t.downloads.fileNameCol}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t.downloads.categoryCol}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t.downloads.fileSizeCol}
                  </th>
                  <th scope="col" className="px-6 py-4 text-right">
                    {t.downloads.actionCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-xs text-slate-400">
                      {isEn ? 'Loading downloadable documents...' : 'নথি তালিকা লোড হচ্ছে...'}
                    </td>
                  </tr>
                ) : fetchError ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center">
                      <p className="text-xs sm:text-sm text-slate-600 mb-3">
                        {isEn ? 'Unable to load downloads from the database.' : 'ডাটাবেজ থেকে নথি তালিকা লোড করা যায়নি।'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsLoading(true);
                          void loadDownloads();
                        }}
                        className="inline-flex items-center gap-1.5 bg-[#0F2C59] text-white text-xs font-semibold px-4 py-2 rounded-lg"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
                      </button>
                    </td>
                  </tr>
                ) : visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-xs sm:text-sm text-slate-500">
                      {searchQuery || activeTab !== 'all'
                        ? isEn
                          ? 'No documents match your current search or filter.'
                          : 'আপনার অনুসন্ধান বা বিভাগে কোনো নথি পাওয়া যায়নি।'
                        : isEn
                          ? 'No downloadable documents are currently published.'
                          : 'বর্তমানে কোনো ডাউনলোডযোগ্য নথি প্রকাশিত নেই।'}
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((item) => {
                    const title = isEn ? item.title_en : item.title_bn;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-900">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-sky-700 flex-shrink-0" />
                            <div>
                              <div className="font-semibold text-slate-900">{title}</div>
                              {item.title_en && item.title_bn && item.title_en !== item.title_bn && (
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {isEn ? item.title_bn : item.title_en}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-semibold text-sky-800 capitalize whitespace-nowrap">
                          {item.rawCategory}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {item.fileType} · {item.size}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          {sanitizeHttpUrl(item.file_url) && (
                            <a
                              href={sanitizeHttpUrl(item.file_url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="inline-flex items-center gap-1.5 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5 text-amber-300" />
                              <span>{t.downloads.downloadBtn}</span>
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
