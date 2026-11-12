'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Landmark, Compass, Target, ShieldCheck, Scale, History } from 'lucide-react';

export function AboutHeritage() {
  const { t } = useI18n();

  return (
    <section id="about" className="py-16 md:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider mb-2">
            <History className="w-4 h-4 text-amber-600" />
            <span>{t.about.heritageBadge}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            প্রতিষ্ঠা ও ঐতিহ্যের <span className="font-serif italic font-normal text-amber-800">৯ দশক</span>
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
            {t.about.sectionSubtitle}
          </p>
        </div>

        {/* Historical Context Narrative */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
          <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Landmark className="w-6 h-6 text-[#0F2C59]" />
              <span>{t.about.historyTitle}</span>
            </h3>
            <p className="text-slate-700 text-base leading-relaxed mb-4">
              {t.about.historyText1}
            </p>
            <p className="text-slate-700 text-base leading-relaxed">
              {t.about.historyText2}
            </p>

            {/* Strict Historical Integrity: Dual Founder Narratives Box */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="flex items-start gap-2.5 bg-amber-50/80 border border-amber-200 rounded-xl p-4 mb-4">
                <Scale className="w-5 h-5 text-amber-800 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-amber-950 font-medium leading-relaxed">
                  {t.about.foundersConflictNotice}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Narrative A */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-1">
                    {t.about.narrativeATitle}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t.about.narrativeABody}
                  </p>
                </div>

                {/* Narrative B */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-1">
                    {t.about.narrativeBTitle}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t.about.narrativeBBody}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Key Institutional Benchmarks */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#0F2C59] text-white rounded-2xl p-6 shadow-md">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                {t.institution.estYearLabel}
              </div>
              <div className="text-3xl font-extrabold text-white mb-2">১৯৩৭ খ্রিষ্টাব্দ</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                ঐতিহাসিক বন্দর উপজেলার অন্যতম প্রাচীন মাধ্যমিক বিদ্যাপীঠ হিসেবে নিরবচ্ছিন্ন শিক্ষাসেবা প্রদান।
              </p>
            </div>

            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-6 text-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1">
                {t.institution.campusAreaLabel}
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-2">{t.institution.campusAreaValue}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ঢাকা-চট্টগ্রাম মহাসড়কের পাশে খোলামেলা ও সবুজ প্রাঙ্গণে পাঠদানের উপযোগী প্রশস্ত অবকাঠামো।
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                {t.institution.genderLabel}
              </div>
              <div className="text-lg font-bold text-slate-900 mb-1">{t.institution.genderValue}</div>
              <div className="text-xs text-slate-500">{t.institution.shiftValue}</div>
            </div>
          </div>
        </div>

        {/* Mission, Vision, and Core Values */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-sky-300 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{t.about.missionTitle}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.about.missionBody}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-sky-300 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center mb-4">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{t.about.visionTitle}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.about.visionBody}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-sky-300 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-3">{t.about.coreValuesTitle}</h3>
            <ul className="text-xs sm:text-sm text-slate-700 space-y-1.5">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>{t.about.values.integrity}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>{t.about.values.discipline}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>{t.about.values.excellence}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>{t.about.values.citizenship}</span>
              </li>
            </ul>
          </div>
        </div>

      </div>
    </section>
  );
}
