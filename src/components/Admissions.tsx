'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { UserCheck, FileCheck, ExternalLink, AlertCircle, CalendarCheck, HelpCircle } from 'lucide-react';

export function Admissions() {
  const { t } = useI18n();

  return (
    <section id="admissions" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
            {t.admissions.noticeHeader}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            ভর্তি তথ্য ও <span className="font-serif italic font-normal text-amber-800">আবেদন প্রক্রিয়া</span>
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.admissions.sectionSubtitle}
          </p>
        </div>

        {/* Centralized Digital Lottery Banner */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 sm:p-8 mb-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wide">
                <CalendarCheck className="w-4 h-4 text-emerald-700" />
                <span>সরকারি ডিজিটাল লটারি নির্দেশিকা</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                ষষ্ঠ শ্রেণিতে ভর্তির আবেদন প্রক্রিয়া
              </h3>
              <p className="text-sm text-slate-700 max-w-2xl leading-relaxed">
                {t.admissions.lotteryNote}
              </p>
            </div>

            <a
              href="https://gsa.teletalk.com.bd"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors shadow-sm flex-shrink-0"
            >
              <span>{t.admissions.applyGovtPortal}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* 3 Steps Admission Flow */}
        <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-sky-700" />
          <span>{t.admissions.processTitle}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">ধাপ ১</div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step1Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step1Desc}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">ধাপ ২</div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step2Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step2Desc}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">ধাপ ৩</div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step3Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step3Desc}</p>
          </div>
        </div>

        {/* Required Documents Checklist */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-700" />
            <span>{t.admissions.requiredDocsTitle}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-700">
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">১</span>
              <span>{t.admissions.doc1}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">২</span>
              <span>{t.admissions.doc2}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">৩</span>
              <span>{t.admissions.doc3}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">৪</span>
              <span>{t.admissions.doc4}</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
