'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { Download, FileText, ArrowRight } from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData, DownloadRecord } from '@/lib/data/school-store';

interface DownloadItem {
  id: string;
  title_bn: string;
  title_en: string;
  category: 'syllabus' | 'routine' | 'forms' | 'calendar';
  size: string;
  file_url: string;
}

interface DownloadsCenterProps {
  isHighlight?: boolean;
}

export function DownloadsCenter({ isHighlight = false }: DownloadsCenterProps) {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadDownloads() {
      try {
        const data = await getSchoolData<DownloadRecord>('public_downloads');
        if (!isMounted) return;
        const mapped: DownloadItem[] = data.map((item, idx) => ({
          id: item.id || `dl-${idx}`,
          title_bn: item.title_bn,
          title_en: item.title_en || item.title_bn,
          category: (item.category === 'admission' || item.category === 'form'
            ? 'forms'
            : item.category === 'general'
              ? 'syllabus'
              : item.category) as DownloadItem['category'],
          size: item.file_size_bytes
            ? `${(item.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
            : 'PDF',
          file_url: item.file_url || '#',
        }));
        setDownloads(mapped);
      } catch {
        if (isMounted) setDownloads([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadDownloads();

    const unsubscribe = subscribeToTable('public_downloads', () => {
      loadDownloads();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const tabs = [
    { id: 'all', label: 'সকল নথি (All)' },
    { id: 'syllabus', label: t.downloads.syllabusTab },
    { id: 'routine', label: t.downloads.routineTab },
    { id: 'forms', label: t.downloads.formsTab },
    { id: 'calendar', label: t.downloads.calendarTab },
  ];

  const filteredDownloads =
    activeTab === 'all' ? downloads : downloads.filter((d) => d.category === activeTab);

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

          {isHighlight ? (
            <Link
              href="/downloads"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>
                {locale === 'en'
                  ? `View All Downloads (${downloads.length})`
                  : `সকল নথি ও সিলেবাস দেখুন (${downloads.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          ) : (
            <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === tab.id
                      ? 'bg-[#0F2C59] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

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
                      নথি তালিকা লোড হচ্ছে...
                    </td>
                  </tr>
                ) : filteredDownloads.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-xs text-slate-500">
                      বর্তমানে এই বিভাগে কোনো ডাউনলোডযোগ্য নথি প্রকাশিত নেই।
                    </td>
                  </tr>
                ) : (
                  (isHighlight ? filteredDownloads.slice(0, 4) : filteredDownloads).map((item) => {
                    const title = locale === 'bn' ? item.title_bn : item.title_en;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-3">
                          <FileText className="w-5 h-5 text-sky-700 flex-shrink-0" />
                          <span>{title}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">{item.size}</td>
                        <td className="px-6 py-4 text-right">
                          <a
                            href={item.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5 text-amber-300" />
                            <span>{t.downloads.downloadBtn}</span>
                          </a>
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
