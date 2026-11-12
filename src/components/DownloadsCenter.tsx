'use client';

import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Download, FileText, Calendar, BookOpen, Layers } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { subscribeToTable } from '@/lib/supabase/realtime';

interface DownloadItem {
  id: string;
  title_bn: string;
  title_en: string;
  category: 'syllabus' | 'routine' | 'forms' | 'calendar';
  size: string;
  file_url: string;
}

const VERIFIED_DOWNLOADS: DownloadItem[] = [
  {
    id: 'dl-01',
    title_bn: 'ঢাকা শিক্ষা বোর্ড পরীক্ষার কেন্দ্র তালিকা ও নির্দেশনা (কোড: ৮৪৮)',
    title_en: 'Dhaka Education Board Examination Center List & Instructions (Code: 848)',
    category: 'routine',
    size: '1.2 MB',
    file_url: '/assets/aistudio/dhaka_education_board_center_list_2020_eiin_112380_32c07a7c.pdf'
  },
  {
    id: 'dl-02',
    title_bn: 'মাধ্যমিক শিক্ষা কার্যক্রম ও বোর্ড প্রজ্ঞাপন ২০২৬ (ইআইআইএন: ১১২৩৮০)',
    title_en: 'Secondary Academic Curriculum & Board Notice 2026 (EIIN: 112380)',
    category: 'syllabus',
    size: '840 KB',
    file_url: '/assets/aistudio/dhaka_education_board_notice_2026_eiin_112380_ec54a985.pdf'
  },
  {
    id: 'dl-03',
    title_bn: 'মাধ্যমিক ভর্তি নির্দেশিকা ও প্রয়োজনীয় তথ্য বিবরণী',
    title_en: 'Secondary Admission Guidelines & Criteria Checklist',
    category: 'forms',
    size: '420 KB',
    file_url: '/assets/aistudio/admission_information_2bfc6675.md'
  },
  {
    id: 'dl-04',
    title_bn: 'বাৎসরিক শিক্ষা ক্যালেন্ডার ও ছুটির তালিকা রূপরেখা',
    title_en: 'Annual Academic Calendar & Holiday Schedule Outline',
    category: 'calendar',
    size: '560 KB',
    file_url: '/assets/aistudio/academic_overview_17916f7c.md'
  }
];

import { getSchoolData, getSchoolDataSync, DownloadRecord } from '@/lib/data/school-store';

export function DownloadsCenter() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [downloads, setDownloads] = useState<DownloadItem[]>(() => {
    const data = getSchoolDataSync<DownloadRecord>('public_downloads');
    return data.map((item) => ({
      id: item.id,
      title_bn: item.title_bn,
      title_en: item.title_en || item.title_bn,
      category: (item.category === 'admission' ? 'forms' : item.category) as any,
      size: item.file_size_bytes 
        ? `${(item.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
        : 'PDF',
      file_url: item.file_url || '#'
    }));
  });

  useEffect(() => {
    let isMounted = true;

    async function loadDownloads() {
      try {
        const data = await getSchoolData<DownloadRecord>('public_downloads');
        if (!isMounted) return;
        if (data && data.length > 0) {
          const mapped: DownloadItem[] = data.map((item: any, idx: number) => ({
            id: item.id || `dl-${idx}-${item.title_en || item.title_bn || 'item'}`,
            title_bn: item.title_bn,
            title_en: item.title_en || item.title_bn,
            category: (item.category === 'admission' ? 'forms' : item.category) as any,
            size: item.file_size_bytes 
              ? `${(item.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
              : 'PDF',
            file_url: item.file_url || '#'
          }));
          setDownloads(mapped);
        }
      } catch (e) {
        // Fallback
      }
    }

    loadDownloads();

    const unsubscribe = subscribeToTable('public_downloads', () => {
      loadDownloads();
    });

    return () => {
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

  const filteredDownloads = activeTab === 'all'
    ? downloads
    : downloads.filter(d => d.category === activeTab);

  return (
    <section id="downloads" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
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

          {/* Category Tabs */}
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
        </div>

        {/* Download Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4">{t.downloads.fileNameCol}</th>
                  <th scope="col" className="px-6 py-4">{t.downloads.categoryCol}</th>
                  <th scope="col" className="px-6 py-4">{t.downloads.fileSizeCol}</th>
                  <th scope="col" className="px-6 py-4 text-right">{t.downloads.actionCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDownloads.map((item) => {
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
                      <td className="px-6 py-4 text-xs font-mono text-slate-500">
                        {item.size}
                      </td>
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
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </section>
  );
}
