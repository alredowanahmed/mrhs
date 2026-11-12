'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Landmark, Users, ShieldAlert, Award, FileCheck2, Clock } from 'lucide-react';

export function Administration() {
  const { t } = useI18n();

  return (
    <section id="administration" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.institution.boardValue}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            বিদ্যালয় প্রশাসন ও <span className="font-serif italic font-normal text-amber-800">পরিচালনা পর্ষদ</span>
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.administration.sectionSubtitle}
          </p>
        </div>

        {/* Anti-Fabrication Institutional Integrity Callout */}
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-6 sm:p-7 mb-10">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center flex-shrink-0 mt-0.5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-900 uppercase tracking-wide mb-1">
                প্রাতিষ্ঠানিক সত্যনিষ্ঠা ও যাচাইকরণ প্রোটোকল (Zero-Fabrication Policy)
              </div>
              <p className="text-xs sm:text-sm text-amber-950 font-medium leading-relaxed">
                {t.administration.verificationNotice}
              </p>
            </div>
          </div>
        </div>

        {/* Statutory Governance Structure Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          
          {/* Head Teacher Office */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-[#0F2C59] text-white flex items-center justify-center">
                <Landmark className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.administration.statusUpdating}</span>
              </span>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {t.administration.headTeacherRole}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
              বিদ্যালয়ের সামগ্রিক শিক্ষা ব্যবস্থাপনা, শিক্ষক মণ্ডলীর তত্ত্বাবধান এবং ঢাকা শিক্ষা বোর্ডের সাথে প্রাতিষ্ঠানিক সমন্বয়ের দায়িত্ব পালন করেন সম্মানিত প্রধান শিক্ষক।
            </p>
            
            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">পদবি:</span> প্রধান শিক্ষক (সদস্য সচিব, পরিচালনা পর্ষদ)
            </div>
          </div>

          {/* Managing Committee Structure */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-[#0F2C59] text-white flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.administration.statusUpdating}</span>
              </span>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {t.administration.committeeRole}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
              {t.administration.statutoryNote}
            </p>

            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-500 space-y-1">
              <div><span className="font-semibold text-slate-700">সভাপতি:</span> বিদ্যালয় পরিচালনা পর্ষদ</div>
              <div><span className="font-semibold text-slate-700">সদস্যগণ:</span> শিক্ষক প্রতিনিধি, অভিভাবক প্রতিনিধি ও দাতা সদস্য</div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
