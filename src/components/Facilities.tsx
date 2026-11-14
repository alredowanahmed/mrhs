'use client';

import React from 'react';
import Link from 'next/link';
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
  Droplets,
  Building2,
  Trophy,
  ArrowRight,
} from 'lucide-react';

interface FacilitiesProps {
  isHighlight?: boolean;
}

export function Facilities({ isHighlight = false }: FacilitiesProps) {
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
    {
      icon: Building2,
      title: isEn ? '20+ Academic Classrooms' : 'বহুতল ভবন ও ২০+ শ্রেণিকক্ষ',
      desc: isEn
        ? 'Multi-story main administrative & academic wings with cross-ventilated classrooms housing ~4,000 students, teachers’ room, and head office.'
        : 'প্রায় ৪,০০০ শিক্ষার্থীর পাঠদানের উপযোগী আলো-বাতাসযুক্ত ২০টির অধিক শ্রেণিকক্ষ, প্রশাসনিক কার্যালয় ও শিক্ষক মিলনায়তন।',
      tag: isEn ? 'Campus Buildings' : 'অবকাঠামো',
    },
    {
      icon: Droplets,
      title: isEn ? 'Clean Drinking Water & WASH' : 'বিশুদ্ধ পানীয় জল ও স্যানিটেশন',
      desc: isEn
        ? 'Arsenic-tested deep tube-well safe drinking water supply alongside separate sanitary washroom blocks for boys, girls, and faculty.'
        : 'গভীর নলকূপের আর্সেনিকমুক্ত বিশুদ্ধ পানীয় জলের ব্যবস্থা এবং ছাত্র, ছাত্রী ও শিক্ষকদের জন্য পৃথক স্বাস্থ্যসম্মত শৌচাগার।',
      tag: isEn ? 'Health & Hygiene' : 'স্বাস্থ্য ও পরিচ্ছন্নতা',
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

  const sportsAndCulturalTags = isEn
    ? [
        'Cricket',
        'Football',
        'Handball',
        'Basketball',
        'Badminton',
        'Chess (দাবা)',
        'Kabaddi',
        'Carrom',
        'Sprinting & Shot Put',
        'Recitation & Debate',
        'Hamd-Naat',
        'School Drama',
      ]
    : [
        'ক্রিকেট',
        'ফুটবল',
        'হ্যান্ডবল',
        'বাস্কেটবল',
        'ব্যাডমিন্টন',
        'দাবা (Chess)',
        'কাবাডি',
        'ক্যারম',
        'দৌড় ও গোলা ছোড়া',
        'আবৃত্তি ও বিতর্ক',
        'হামদ-নাত',
        'বার্ষিক নাট্যচর্চা',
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(isHighlight ? facilitiesList.slice(0, 4) : facilitiesList).map((facility, index) => {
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
        {isHighlight ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm">
            <div>
              <div className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">
                {t.facilities.coCurricularSectionTitle}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isEn
                  ? 'English Debating Class · Co-curricular Activities · English Olympiad · Math Olympiad · Bangladesh Scouts · 12+ Sports & Cultural Clubs'
                  : 'ইংলিশ ডিবেটিং ক্লাস · কো-কারিকুলাম অ্যাক্টিভিটিস · ইংলিশ অলিম্পিয়াড · ম্যাথ অলিম্পিয়াড · বাংলাদেশ স্কাউটস · ১২+ ক্রীড়া ও সাংস্কৃতিক ক্লাব'}
              </p>
            </div>
            <Link
              href="/facilities"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>{isEn ? 'Explore All 8 Facilities & Clubs' : 'সকল ৮টি সুবিধা ও ক্লাব কার্যক্রম দেখুন'}</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>
        ) : (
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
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

          {/* Sports, Athletics & Cultural Disciplines Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2.5 mb-3">
              <Trophy className="w-5 h-5 text-amber-700" />
              <h4 className="text-base font-bold text-slate-900">
                {isEn
                  ? 'Sports, Indoor Games & Cultural Competitions'
                  : 'নিয়মিত ক্রীড়া, ইনডোর গেমস ও সাংস্কৃতিক প্রতিযোগিতা'}
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {sportsAndCulturalTags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
        )}
      </div>
    </section>
  );
}

