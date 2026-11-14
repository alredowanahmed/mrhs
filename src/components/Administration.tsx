'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { Landmark, Users, ShieldAlert, Award, Clock, Building, ArrowRight } from 'lucide-react';

interface AdministrationProps {
  isHighlight?: boolean;
}

export function Administration({ isHighlight = false }: AdministrationProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const committeeSeats = isEn
    ? [
        { role: 'President (সভাপতি)', desc: 'BISE Dhaka approved educationist / community representative' },
        { role: 'Member-Secretary (সদস্য-সচিব)', desc: 'Ex-officio Head Teacher of the institution' },
        { role: 'Teacher Representatives (৩ জন)', desc: 'Elected permanent faculty (general & female reserved)' },
        { role: 'Guardian Representatives (৫ জন)', desc: '4 general + 1 female reserved elected by guardians' },
        { role: 'Founder / Donor Member', desc: 'Representative of founding lineage or life donor' },
        { role: 'Upazila Education Liaison', desc: 'Bandar Upazila Secondary Education Officer representative' },
      ]
    : [
        { role: 'সভাপতি (President)', desc: 'ঢাকা শিক্ষা বোর্ড অনুমোদিত শিক্ষানুরাগী বা প্রশাসনিক প্রতিনিধি' },
        { role: 'সদস্য-সচিব (Member-Secretary)', desc: 'পদাধিকারবলে বিদ্যালয়ের মাননীয় প্রধান শিক্ষক' },
        { role: 'শিক্ষক প্রতিনিধি (৩ জন)', desc: 'স্থায়ী শিক্ষকমণ্ডলী হতে নির্বাচিত (সাধারণ ও সংরক্ষিত)' },
        { role: 'অভিভাবক প্রতিনিধি (৫ জন)', desc: 'অভিভাবকদের ভোটে নির্বাচিত (৪ সাধারণ ও ১ সংরক্ষিত)' },
        { role: 'প্রতিষ্ঠাতা / দাতা সদস্য', desc: 'প্রতিষ্ঠাতা পরিবার বা আজীবন দাতা সদস্যের প্রতিনিধি' },
        { role: 'উপজেলা শিক্ষা প্রতিনিধি', desc: 'বন্দর উপজেলা মাধ্যমিক শিক্ষা কার্যালয়ের মনোনীত প্রতিনিধি' },
      ];

  const adminWings = isEn
    ? [
        'Academic Affairs & Class Scheduling',
        'Examinations & Tabulation Office',
        'Accounts & Student Tuition Registry',
        'ICT & Digital Record Keeping',
        'Physical Education & Co-Curricular Unit',
      ]
    : [
        'একাডেমিক কার্যক্রম ও শ্রেণি রুটিন বিভাগ',
        'পরীক্ষা নিয়ন্ত্রণ ও ফলাফল সংরক্ষণ শাখা',
        'হিসাব ও শিক্ষার্থী বেতন-উপবৃত্তি নিবন্ধন',
        'আইসিটি ও ডিজিটাল নথিপত্র সংরক্ষণ',
        'শারীরিক শিক্ষা ও সহপাঠক্রমিক সমন্বয় ইউনিট',
      ];

  return (
    <section id="administration" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.institution.boardValue}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isEn ? (
              <>
                Administration &{' '}
                <span className="font-serif italic font-normal text-amber-800">Governance</span>
              </>
            ) : (
              <>
                বিদ্যালয় প্রশাসন ও{' '}
                <span className="font-serif italic font-normal text-amber-800">পরিচালনা পর্ষদ</span>
              </>
            )}
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.administration.sectionSubtitle}
          </p>
        </div>

        {/* Anti-Fabrication Institutional Integrity Callout (full view only) */}
        {!isHighlight && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-6 sm:p-7 mb-10">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center flex-shrink-0 mt-0.5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-900 uppercase tracking-wide mb-1">
                {isEn
                  ? 'Institutional Truth & Zero-Fabrication Protocol'
                  : 'প্রাতিষ্ঠানিক সত্যনিষ্ঠা ও যাচাইকরণ প্রোটোকল (Zero-Fabrication Policy)'}
              </div>
              <p className="text-xs sm:text-sm text-amber-950 font-medium leading-relaxed">
                {t.administration.verificationNotice}
              </p>
            </div>
          </div>
          </div>
        )}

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
              {isEn
                ? 'Serves as chief academic supervisor and executive coordinator between the school, faculty, and BISE Dhaka alongside the Assistant Head Teacher.'
                : 'বিদ্যালয়ের সামগ্রিক শিক্ষা ব্যবস্থাপনা, শিক্ষক মণ্ডলীর তত্ত্বাবধান এবং ঢাকা শিক্ষা বোর্ডের সাথে প্রাতিষ্ঠানিক সমন্বয়ের দায়িত্ব পালন করেন মাননীয় প্রধান শিক্ষক ও সহকারী প্রধান শিক্ষক।'}
            </p>

            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-semibold text-slate-800">
                  {isEn ? 'Designation: ' : 'পদবি: '}
                </span>
                {isEn
                  ? 'Head Teacher (Ex-officio Member-Secretary, Managing Committee)'
                  : 'প্রধান শিক্ষক (পদাধিকারবলে সদস্য-সচিব, পরিচালনা পর্ষদ)'}
              </div>
              <div>
                <span className="font-semibold text-slate-800">
                  {isEn ? 'Faculty Standard: ' : 'নিয়োগ নীতিমালা: '}
                </span>
                {isEn
                  ? 'NTRCA certified & MPO subvention standards (47 sanctioned posts)'
                  : 'NTRCA নিবন্ধন ও এমপিও নীতিমালা অনুযায়ী ৪৭টি অনুমোদিত শিক্ষক পদ'}
              </div>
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

            <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-semibold text-slate-800">
                  {isEn ? 'Oversight Body: ' : 'পরিচালনা বিধি: '}
                </span>
                {isEn
                  ? 'BISE Dhaka & Bandar Upazila Administration (Managing / Ad-hoc Committee)'
                  : 'ঢাকা শিক্ষা বোর্ড ও উপজেলা প্রশাসনের তত্ত্বাবধানে পরিচালিত পর্ষদ'}
              </div>
              <div>
                <span className="font-semibold text-slate-800">
                  {isEn ? 'Core Mandate: ' : 'মূল দায়িত্ব: '}
                </span>
                {isEn
                  ? 'Campus discipline, infrastructure development, fee ceilings & annual audit'
                  : 'প্রাতিষ্ঠানিক উন্নয়ন, ফি নীতিমালা, বাজেট ও শিক্ষা শৃঙ্খলা তদারকি'}
              </div>
            </div>
          </div>
        </div>

        {/* Statutory Managing Committee Composition & Administrative Wings */}
        {isHighlight ? (
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isEn
                ? 'Explore the statutory 6-role BISE Dhaka Managing Committee structure, administrative wings, and zero-fabrication governance policy.'
                : 'ঢাকা শিক্ষা বোর্ড বিধি অনুযায়ী পরিচালনা পর্ষদের ৬-স্তরের কাঠামো, ৫টি প্রশাসনিক দপ্তর ও প্রাতিষ্ঠানিক স্বচ্ছতা নীতিমালা দেখুন।'}
            </p>
            <Link
              href="/administration"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>{isEn ? 'Full Governance Structure' : 'প্রশাসন ও পর্ষদের বিস্তারিত দেখুন'}</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-sky-800" />
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {isEn
                  ? 'Statutory Managing Committee Composition (BISE Dhaka)'
                  : 'সরকারি বিধি অনুযায়ী পরিচালনা পর্ষদের কাঠামো'}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {committeeSeats.map((seat) => (
                <div key={seat.role} className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-xs font-bold text-[#0F2C59]">{seat.role}</div>
                  <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">{seat.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Building className="w-5 h-5 text-emerald-800" />
              <h3 className="text-base font-bold text-slate-900">
                {isEn ? 'Administrative Wings' : 'প্রশাসনিক দপ্তরসমূহ'}
              </h3>
            </div>
            <ul className="space-y-2">
              {adminWings.map((wing, idx) => (
                <li
                  key={wing}
                  className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs font-medium text-slate-700 flex items-center gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span>{wing}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        )}
      </div>
    </section>
  );
}

