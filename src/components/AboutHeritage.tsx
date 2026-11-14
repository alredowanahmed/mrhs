'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  Landmark,
  Compass,
  Target,
  ShieldCheck,
  Scale,
  History,
  BookOpen,
  Users,
  Quote,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface AboutHeritageProps {
  isHighlight?: boolean;
}

export function AboutHeritage({ isHighlight = false }: AboutHeritageProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const milestones = isEn
    ? [
        {
          year: '1930',
          title: 'Community Petition',
          desc: 'Mohammad Israfil submitted a formal petition to the British District Magistrate of Narayanganj requesting a local secondary school.',
        },
        {
          year: '1937',
          title: 'Official Establishment',
          desc: 'Founded in Madanpur through land patronage and collective local resolve, serving agrarian families along the Shitalakshya.',
        },
        {
          year: '1971+',
          title: 'Post-Liberation Expansion',
          desc: 'Expanded across 4.50 acres with multi-story academic buildings, science labs, and a landmark community sports field.',
        },
        {
          year: 'Present',
          title: '~4,000 Students & 47 Posts',
          desc: 'Operating 20+ classrooms with 47 sanctioned teaching posts across Science, Business Studies, and Humanities.',
        },
      ]
    : [
        {
          year: '১৯৩০',
          title: 'স্থানীয় গণআবেদন',
          desc: 'মদনপুরের কৃতী সন্তান মোহাম্মদ ইসরাফিল স্থানীয় মাধ্যমিক বিদ্যালয়ের দাবিতে নারায়ণগঞ্জের ব্রিটিশ জেলা ম্যাজিস্ট্রেটের নিকট আনুষ্ঠানিক আবেদন করেন।',
        },
        {
          year: '১৯৩৭',
          title: 'বিদ্যালয় প্রতিষ্ঠা',
          desc: 'ভূমি দান ও স্থানীয় জনগণের সম্মিলিত প্রয়াসে মদনপুর রহমানিয়া উচ্চ বিদ্যালয় আনুষ্ঠানিকভাবে প্রতিষ্ঠিত হয়।',
        },
        {
          year: '১৯৭১-পরবর্তী',
          title: 'স্বাধীনতা-উত্তর সম্প্রসারণ',
          desc: 'শীতলক্ষ্যার পূর্ব তীরে ৪.৫০ একর জুড়ে বহুতল একাডেমিক ভবন, বিজ্ঞানাগার ও প্রশস্ত খেলার মাঠসহ পূর্ণাঙ্গ রূপ লাভ করে।',
        },
        {
          year: 'বর্তমান',
          title: 'প্রায় ৪,০০০ শিক্ষার্থী ও ৪৭ পদ',
          desc: '২০+ শ্রেণিকক্ষ ও অনুমোদিত ৪৭টি শিক্ষক পদের কাঠামোতে বিজ্ঞান, ব্যবসায় শিক্ষা ও মানবিক শাখায় পাঠদান চলছে।',
        },
      ];

  return (
    <section id="about" className="py-16 md:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-10">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider mb-2">
            <History className="w-4 h-4 text-amber-600" />
            <span>{t.about.heritageBadge}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isEn ? (
              <>
                Nine Decades of <span className="font-serif italic font-normal text-amber-800">Heritage</span>
              </>
            ) : (
              <>
                প্রতিষ্ঠা ও ঐতিহ্যের <span className="font-serif italic font-normal text-amber-800">৯ দশক</span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
            {t.about.sectionSubtitle}
          </p>
        </div>

        {/* Official Institutional Motto Strip */}
        <div className="bg-[#0F2C59] text-white rounded-2xl p-5 sm:p-6 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/30 text-amber-300 flex items-center justify-center shrink-0">
              <Quote className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {isEn ? 'Official School Motto' : 'বিদ্যালয়ের মূল নীতিবাক্য (Motto)'}
              </div>
              <div className="text-lg sm:text-xl font-bold text-white mt-0.5">
                &ldquo;মনুষ্যত্বের অর্জনের জন্য শিক্ষা&rdquo;
                {isEn && (
                  <span className="text-sm font-normal text-slate-300 ml-2">
                    — Education for the Attainment of Humanity
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-300 sm:text-right shrink-0">
            <div>EIIN: <span className="font-mono font-bold text-amber-300">112380</span></div>
            <div>{isEn ? 'Center Code: 848 (Bandar)' : 'কেন্দ্র কোড: ৮৪৮ (বন্দর)'}</div>
          </div>
        </div>

        {/* Compact Highlight Mode on Homepage */}
        {isHighlight ? (
          <div className="space-y-8">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h3 className="text-xl font-bold text-slate-900 mb-2.5 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#0F2C59]" />
                  <span>{t.about.historyTitle}</span>
                </h3>
                <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
                  {t.about.historyText1}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 shrink-0 lg:w-[340px]">
                <div className="bg-[#0F2C59] text-white rounded-xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                    {t.institution.estYearLabel}
                  </div>
                  <div className="text-xl font-extrabold mt-0.5">{t.institution.estYearValue}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-sky-800 font-bold">
                    {t.institution.campusAreaLabel}
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {t.institution.campusAreaValue}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-emerald-800 font-bold">
                    {isEn ? 'Students' : 'শিক্ষার্থী'}
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {isEn ? '~4,000' : 'প্রায় ৪,০০০'}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-amber-800 font-bold">
                    {isEn ? 'Sanctioned Posts' : 'অনুমোদিত পদ'}
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {isEn ? '47 Posts' : '৪৭টি পদ'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-start">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white font-bold px-6 py-3 rounded-xl text-xs sm:text-sm transition-all shadow-sm hover:shadow"
              >
                <span>
                  {isEn
                    ? 'Explore Full History, Founders & Mission'
                    : 'পূর্ণাঙ্গ ইতিহাস, প্রতিষ্ঠাতা পরিচিতি ও লক্ষ্য দেখুন'}
                </span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
              </Link>
            </div>
          </div>
        ) : (
          <>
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

            {/* Chronological Milestones Timeline */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase tracking-wider mb-4">
                <Clock className="w-4 h-4" />
                <span>{isEn ? 'Chronological Heritage Milestones' : 'কালানুক্রমিক ঐতিহাসিক মাইলফলক'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {milestones.map((m) => (
                  <div
                    key={m.year}
                    className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold bg-[#0F2C59] text-amber-300 px-2 py-0.5 rounded">
                        {m.year}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{m.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Strict Historical Integrity: Dual Founder Narratives Box */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="flex items-start gap-2.5 bg-amber-50/80 border border-amber-200 rounded-xl p-4 mb-4">
                <Scale className="w-5 h-5 text-amber-800 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-amber-950 font-medium leading-relaxed">
                  {t.about.foundersConflictNotice}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-1">
                    {t.about.narrativeATitle}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t.about.narrativeABody}
                  </p>
                </div>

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
              <div className="text-3xl font-extrabold text-white mb-2">
                {t.institution.estYearValue}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isEn
                  ? 'Serving generations in Bandar Upazila, Narayanganj as one of the region’s oldest secondary schools.'
                  : 'ঐতিহাসিক বন্দর উপজেলার অন্যতম প্রাচীন মাধ্যমিক বিদ্যাপীঠ হিসেবে নিরবচ্ছিন্ন শিক্ষাসেবা প্রদান।'}
              </p>
            </div>

            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-6 text-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1">
                {t.institution.campusAreaLabel}
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-2">
                {t.institution.campusAreaValue}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn
                  ? 'Expansive green campus along the Dhaka–Chittagong Highway with multi-story wings and 20+ classrooms.'
                  : 'ঢাকা-চট্টগ্রাম মহাসড়কের পাশে খোলামেলা সবুজ প্রাঙ্গণে বহুতল ভবন ও ২০+ শ্রেণিকক্ষের প্রশস্ত অবকাঠামো।'}
              </p>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 text-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1">
                <Users className="w-4 h-4" />
                <span>{isEn ? 'Institutional Scale' : 'শিক্ষার্থী ও জনবল পরিধি'}</span>
              </div>
              <div className="text-xl font-bold text-slate-900 mb-1">
                {isEn ? '~4,000 Students' : 'প্রায় ৪,০০০ শিক্ষার্থী'}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn
                  ? '47 sanctioned teaching posts alongside dedicated laboratory and support staff.'
                  : '৪৭টি অনুমোদিত শিক্ষক পদ এবং নিবেদিতপ্রাণ সহায়ক কর্মচারীদের তত্ত্বাবধানে পরিচালিত।'}
              </p>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 text-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
                <BookOpen className="w-4 h-4" />
                <span>{isEn ? 'Annual Publication' : 'বার্ষিক সাহিত্য প্রকাশনা'}</span>
              </div>
              <div className="text-lg font-bold text-slate-900 mb-1">
                &ldquo;বাঙালির বাংলা&rdquo; {isEn && '(Bangalir Bangla)'}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn
                  ? 'Annual school magazine featuring student creative writing, sports chronicles, and local history of Madanpur.'
                  : 'শিক্ষার্থীদের সৃষ্টিশীল লেখা, ক্রীড়া বিবরণী ও মদনপুরের স্থানীয় ইতিহাস সমৃদ্ধ নিয়মিত বার্ষিক স্কুল ম্যাগাজিন।'}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                {t.institution.genderLabel}
              </div>
              <div className="text-lg font-bold text-slate-900 mb-1">
                {t.institution.genderValue}
              </div>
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
          </>
        )}
      </div>
    </section>
  );
}

