'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { Microscope, Monitor, BookOpen, Activity, Flame, Video } from 'lucide-react';

export function Facilities() {
  const { t } = useI18n();

  const facilitiesList = [
    {
      icon: Microscope,
      title: t.facilities.labTitle,
      desc: t.facilities.labDesc,
      tag: 'ব্যবহারিক শিক্ষা'
    },
    {
      icon: Monitor,
      title: t.facilities.computerLabTitle,
      desc: t.facilities.computerLabDesc,
      tag: 'আইসিটি শিক্ষা'
    },
    {
      icon: BookOpen,
      title: t.facilities.libraryTitle,
      desc: t.facilities.libraryDesc,
      tag: 'জ্ঞানচর্চা'
    },
    {
      icon: Activity,
      title: t.facilities.fieldTitle,
      desc: t.facilities.fieldDesc,
      tag: 'শারীরিক বিকাশ'
    },
    {
      icon: Flame,
      title: t.facilities.minarTitle,
      desc: t.facilities.minarDesc,
      tag: 'জাতীয় ঐতিহ্য'
    },
    {
      icon: Video,
      title: t.facilities.multimediaTitle,
      desc: t.facilities.multimediaDesc,
      tag: 'ডিজিটাল পাঠদান'
    },
  ];

  return (
    <section id="facilities" className="py-16 md:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.institution.campusAreaValue} আয়তনের সবুজ প্রাঙ্গণ
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            ক্যাম্পাস ও আধুনিক <span className="font-serif italic font-normal text-amber-800">সুবিধাসমূহ</span>
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.facilities.sectionSubtitle}
          </p>
        </div>

        {/* Facilities Grid */}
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
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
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

      </div>
    </section>
  );
}
