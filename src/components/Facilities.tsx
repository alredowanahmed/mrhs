'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  Microscope,
  Monitor,
  BookOpen,
  Activity,
  Flame,
  Video,
  MessageSquare,
  Sparkles,
  Award,
  Calculator,
  Compass,
} from 'lucide-react';

export function Facilities() {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const facilitiesList = [
    {
      icon: Microscope,
      title: t.facilities.labTitle,
      desc: t.facilities.labDesc,
      tag: isEn ? 'Practical Science' : 'ব্যবহারিক শিক্ষা',
    },
    {
      icon: Monitor,
      title: t.facilities.computerLabTitle,
      desc: t.facilities.computerLabDesc,
      tag: isEn ? 'IT & Computing' : 'ডিজিটাল ও আইটি',
    },
    {
      icon: BookOpen,
      title: t.facilities.libraryTitle,
      desc: t.facilities.libraryDesc,
      tag: isEn ? 'Knowledge Hub' : 'জ্ঞানচর্চা',
    },
    {
      icon: Activity,
      title: t.facilities.fieldTitle,
      desc: t.facilities.fieldDesc,
      tag: isEn ? 'Athletics & Sports' : 'শারীরিক বিকাশ',
    },
    {
      icon: Flame,
      title: t.facilities.minarTitle,
      desc: t.facilities.minarDesc,
      tag: isEn ? 'National Heritage' : 'জাতীয় ঐতিহ্য',
    },
    {
      icon: Video,
      title: t.facilities.multimediaTitle,
      desc: t.facilities.multimediaDesc,
      tag: isEn ? 'Smart Classroom' : 'ডিজিটাল পাঠদান',
    },
  ];

  const schoolFeaturesList = [
    {
      icon: MessageSquare,
      title: t.facilities.debatingTitle,
      desc: t.facilities.debatingDesc,
      tag: isEn ? 'Language & Debate' : 'ইংরেজি দক্ষতা',
      accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      icon: Sparkles,
      title: t.facilities.coCurricularTitle,
      desc: t.facilities.coCurricularDesc,
      tag: isEn ? 'Co-curricular' : 'সহপাঠক্রমিক',
      accent: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
      icon: Award,
      title: t.facilities.englishOlympiadTitle,
      desc: t.facilities.englishOlympiadDesc,
      tag: isEn ? 'Olympiad Prep' : 'ইংলিশ অলিম্পিয়াড',
      accent: 'bg-sky-50 text-sky-800 border-sky-200',
    },
    {
      icon: Calculator,
      title: t.facilities.mathOlympiadTitle,
      desc: t.facilities.mathOlympiadDesc,
      tag: isEn ? 'Math Excellence' : 'ম্যাথ অলিম্পিয়াড',
      accent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    {
      icon: Compass,
      title: t.facilities.scoutsTitle,
      desc: t.facilities.scoutsDesc,
      tag: isEn ? 'Scouts Unit' : 'স্কাউটস',
      accent: 'bg-teal-50 text-teal-800 border-teal-200',
    },
  ];

  return (
    <section id="facilities" className="py-16 md:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {isEn
              ? `${t.institution.campusAreaValue} Green Campus`
              : `${t.institution.campusAreaValue} আয়তনের সবুজ প্রাঙ্গণ`}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isEn ? (
              <>
                Campus & Modern{' '}
                <span className="font-serif italic font-normal text-amber-800">Facilities</span>
              </>
            ) : (
              <>
                ক্যাম্পাস ও আধুনিক{' '}
                <span className="font-serif italic font-normal text-amber-800">সুবিধাসমূহ</span>
              </>
            )}
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.facilities.sectionSubtitle}
          </p>
        </div>

        {/* Core Campus Facilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilitiesList.map((facility, index) => {
            const Icon = facility.icon;
            return (
              <div
                key={index}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-sky-400 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">
                    {facility.tag}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {facility.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {facility.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* School Features, Co-Curricular Activities, Olympiads & Scouts */}
        <div className="mt-14 pt-12 border-t border-slate-200/80">
          <div className="max-w-3xl mb-8">
            <div className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">
              {isEn ? 'Academic Enrichment & Clubs' : 'সহপাঠক্রমিক ও বিশেষ ফিচার'}
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t.facilities.coCurricularSectionTitle}
            </h3>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              {t.facilities.coCurricularSectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schoolFeaturesList.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${feature.accent}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded">
                        {feature.tag}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-900 mb-2">
                      {feature.title}
                    </h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
