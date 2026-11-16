'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  UserCheck,
  FileCheck,
  CalendarCheck,
  HelpCircle,
  Shirt,
  Wallet,
  ChevronDown,
  BookOpenCheck,
  ArrowRight,
} from 'lucide-react';

interface AdmissionsProps {
  isHighlight?: boolean;
}

export function Admissions({ isHighlight = false }: AdmissionsProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = isEn
    ? [
        {
          q: 'How do students apply for Class 6 admission?',
          a: 'Class 6 admissions are processed directly through our school’s Online Admission Portal (/admission-portal). Guardians complete the online form with a student passport photo to receive a tracking ID (MRHS-2026-XXXX) and submit verification documents at the school office once reviewed.',
        },
        {
          q: 'Are admissions open for Classes 7, 8, and 9?',
          a: 'Mid-stream admissions in Classes 7–9 are subject to seat vacancy and require a valid countersigned Transfer Certificate (TC) and academic progress report from a recognized school under BISE.',
        },
        {
          q: 'What are the tuition rules and government stipends (উপবৃত্তি)?',
          a: 'As an MPO-enrolled school, tuition fees are strictly capped under government guidelines. Eligible female and financially underprivileged students receive government secondary stipends disbursed via bKash or Nagad.',
        },
        {
          q: 'What is the prescribed school uniform?',
          a: 'Girls wear a Sky Blue kameez with white salwar and white scarf/orna. Boys wear a crisp white shirt with navy blue trousers and formal black shoes.',
        },
        {
          q: 'What do EIIN 112380 and Center Code 848 mean?',
          a: '112380 is the official EIIN under BISE Dhaka for verifying school records and SSC results. 848 is the Bandar SSC Exam Center code; examinees from our school sit at authorized regional board centers.',
        },
      ]
    : [
        {
          q: 'ষষ্ঠ শ্রেণিতে ভর্তির আবেদন কীভাবে করতে হয়?',
          a: 'ষষ্ঠ শ্রেণিতে ভর্তির আবেদন সরাসরি আমাদের বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টালের (/admission-portal) মাধ্যমে সম্পন্ন করা হয়। শিক্ষার্থীর তথ্য ও পাসপোর্ট ছবি দিয়ে আবেদন জমা দিলে একটি ট্র্যাকিং নম্বর (MRHS-2026-XXXX) পাওয়া যায় এবং যাচাই শেষে মূল কাগজপত্রসহ বিদ্যালয় কার্যালয়ে ভর্তি নিশ্চিত করতে হয়।',
        },
        {
          q: '৭ম, ৮ম ও ৯ম শ্রেণিতে কি ভর্তি হওয়া যায়?',
          a: 'শূন্য আসন থাকা সাপেক্ষে ৭ম থেকে ৯ম শ্রেণিতে বৈধ ছাড়পত্র (TC) ও পূর্ববর্তী শ্রেণির মার্কশিট সাপেক্ষে ভর্তি হওয়া যায়। ১০ম শ্রেণিতে বদলি ভর্তি ঢাকা শিক্ষা বোর্ডের পূর্বানুমতি সাপেক্ষ।',
        },
        {
          q: 'বেতন ও সরকারি উপবৃত্তির ব্যবস্থা কী?',
          a: 'এমপিওভুক্ত বিদ্যালয় হিসেবে সরকারি নীতিমালা অনুযায়ী নির্ধারিত স্বল্প টিউশন ফি প্রযোজ্য। যোগ্য ছাত্রী ও আর্থিকভাবে অসচ্ছল শিক্ষার্থীরা বিকাশ/নগদের মাধ্যমে সরকারি উপবৃত্তি সুবিধা পেয়ে থাকে।',
        },
        {
          q: 'বিদ্যালয়ের নির্ধারিত পোশাক (Uniform) কী?',
          a: 'ছাত্রীদের জন্য আকাশী রঙের কামিজ, সাদা সালোয়ার ও সাদা স্কার্ফ/ওড়না; ছাত্রদের জন্য সাদা শার্ট, নেভি ব্লু প্যান্ট ও কালো জুতা/সাদা কেডস নির্ধারিত।',
        },
        {
          q: 'ইআইআইএন ১১২৩৮০ ও পরীক্ষা কেন্দ্র কোড ৮৪৮-এর অর্থ কী?',
          a: '১১২৩৮০ হলো ঢাকা শিক্ষা বোর্ড অনুমোদিত বিদ্যালয়ের অফিসিয়াল EIIN। ৮৪৮ হলো বন্দর এলাকার এসএসসি পরীক্ষা কেন্দ্র কোড।',
        },
      ];

  return (
    <section id="admissions" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
            {t.admissions.noticeHeader}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isEn ? (
              <>
                Admissions &{' '}
                <span className="font-serif italic font-normal text-amber-800">Application Flow</span>
              </>
            ) : (
              <>
                ভর্তি তথ্য ও{' '}
                <span className="font-serif italic font-normal text-amber-800">আবেদন প্রক্রিয়া</span>
              </>
            )}
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.admissions.sectionSubtitle}
          </p>
        </div>

        {/* Direct Online School Admission Banner */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 sm:p-8 mb-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wide">
                <CalendarCheck className="w-4 h-4 text-emerald-700" />
                <span>
                  {isEn
                    ? 'Direct Online School Admission'
                    : 'সরাসরি বিদ্যালয় অনলাইন ভর্তি'}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                {isEn
                  ? 'Classes 6 – 9 Online Application Process'
                  : 'ষষ্ঠ থেকে নবম শ্রেণিতে সরাসরি অনলাইন আবেদন'}
              </h3>
              <p className="text-sm text-slate-700 max-w-2xl leading-relaxed">
                {t.admissions.lotteryNote}
              </p>
            </div>

            {isHighlight ? (
              <Link
                href="/admission-portal#admission-form"
                className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors shadow-sm flex-shrink-0"
              >
                <span>{t.admissions.applyGovtPortal}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <a
                href="#admission-form"
                className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors shadow-sm flex-shrink-0"
              >
                <span>{t.admissions.applyGovtPortal}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Class Entry & Transfer Rules (full view only) */}
        {!isHighlight && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase mb-1.5">
              <BookOpenCheck className="w-4 h-4" />
              <span>{isEn ? 'Primary Cohort' : 'মূল প্রবেশ স্তর'}</span>
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">
              {isEn ? 'Class 6 Direct Admission' : 'ষষ্ঠ শ্রেণি (সরাসরি আবেদন)'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn
                ? 'Standard entry cohort after Class 5 completion via our direct Online Admission Portal.'
                : 'প্রাথমিক শিক্ষা সমাপন শেষে সরাসরি বিদ্যালয়ের অনলাইন ভর্তি পোর্টালের মাধ্যমে আবেদন।'}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase mb-1.5">
              <BookOpenCheck className="w-4 h-4" />
              <span>{isEn ? 'Mid-Stream Entry' : 'মধ্যবর্তী শ্রেণি'}</span>
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">
              {isEn ? 'Classes 7 – 9 (Vacancy & TC)' : '৭ম – ৯ম শ্রেণি (শূন্য আসন ও টিসি)'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn
                ? 'Subject to seat availability and countersigned Transfer Certificate (TC) from recognized schools.'
                : 'আসন খালি থাকা সাপেক্ষে অনুমোদিত বিদ্যালয়ের প্রতিস্বাক্ষরিত ছাড়পত্র (TC) সহ ভর্তি।'}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase mb-1.5">
              <BookOpenCheck className="w-4 h-4" />
              <span>{isEn ? 'SSC Board Rule' : 'বোর্ড বিধিমালা'}</span>
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">
              {isEn ? 'Class 10 Board Clearance' : '১০ম শ্রেণি (বোর্ড পূর্বানুমতি)'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn
                ? 'Class 10 transfers strictly require prior BISE Dhaka approval and registration verification.'
                : 'দশম শ্রেণিতে বদলি ভর্তি ঢাকা শিক্ষা বোর্ডের পূর্বানুমোদন ও রেজিস্ট্রেশন যাচাই সাপেক্ষ।'}
            </p>
          </div>
          </div>
        )}

        {/* 3 Steps Admission Flow */}
        <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-sky-700" />
          <span>{t.admissions.processTitle}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">
              {isEn ? 'Step 1' : 'ধাপ ১'}
            </div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step1Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step1Desc}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">
              {isEn ? 'Step 2' : 'ধাপ ২'}
            </div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step2Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step2Desc}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wide mb-2">
              {isEn ? 'Step 3' : 'ধাপ ৩'}
            </div>
            <h4 className="text-base font-bold text-slate-900 mb-2">{t.admissions.step3Title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.admissions.step3Desc}</p>
          </div>
        </div>

        {isHighlight ? (
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isEn
                ? 'View Class 6–10 transfer rules, required documents, official uniform dress code, MPO stipend info, and FAQs.'
                : '৬ষ্ঠ–১০ম শ্রেণির ভর্তি নীতিমালা, প্রয়োজনীয় কাগজপত্র, নির্ধারিত পোশাক, সরকারি উপবৃত্তি ও প্রশ্নোত্তর দেখতে ভর্তি পোর্টালে যান।'}
            </p>
            <Link
              href="/admission-portal"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>{isEn ? 'Open Admission Portal & Full Guide' : 'ভর্তি আবেদন ও পূর্ণাঙ্গ নির্দেশিকা দেখুন'}</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>
        ) : (
          <>
            {/* Required Documents Checklist */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-10">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-700" />
            <span>{t.admissions.requiredDocsTitle}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-700">
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {isEn ? '1' : '১'}
              </span>
              <span>{t.admissions.doc1}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {isEn ? '2' : '২'}
              </span>
              <span>{t.admissions.doc2}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {isEn ? '3' : '৩'}
              </span>
              <span>{t.admissions.doc3}</span>
            </div>
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {isEn ? '4' : '৪'}
              </span>
              <span>{t.admissions.doc4}</span>
            </div>
          </div>
        </div>

        {/* School Uniform Dress Code & MPO Tuition / Stipends */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {/* Uniform & Dress Code */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
                <Shirt className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                  {isEn ? 'Student Dress Code' : 'নির্ধারিত পোশাক কোড'}
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {isEn ? 'Official School Uniform' : 'বিদ্যালয়ের নির্ধারিত ইউনিফর্ম'}
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="font-bold text-sky-900 mb-1.5">
                  {isEn ? 'Girls Uniform (ছাত্রী)' : 'ছাত্রীদের পোশাক'}
                </div>
                <ul className="space-y-1 text-slate-600">
                  <li>• {isEn ? 'Sky Blue Kameez' : 'আকাশী রঙের কামিজ'}</li>
                  <li>• {isEn ? 'White Salwar & White Scarf/Orna' : 'সাদা সালোয়ার ও সাদা স্কার্ফ/ওড়না'}</li>
                  <li>• {isEn ? 'White sneakers / black shoes' : 'সাদা কেডস বা কালো চামড়ার জুতো'}</li>
                </ul>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="font-bold text-[#0F2C59] mb-1.5">
                  {isEn ? 'Boys Uniform (ছাত্র)' : 'ছাত্রদের পোশাক'}
                </div>
                <ul className="space-y-1 text-slate-600">
                  <li>• {isEn ? 'Crisp White Shirt (half/full)' : 'সাদা শার্ট'}</li>
                  <li>• {isEn ? 'Navy Blue Trousers' : 'নেভি ব্লু প্যান্ট'}</li>
                  <li>• {isEn ? 'Black shoes with black belt / white sneakers' : 'কালো জুতা / সাদা কেডস'}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* MPO Tuition & Stipends */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    {isEn ? 'Tuition & Financial Aid' : 'বেতন ও সরকারি বৃত্তি'}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {isEn ? 'MPO Fee Cap & Stipends (উপবৃত্তি)' : 'এমপিও নির্ধারিত ফি ও সরকারি উপবৃত্তি'}
                  </h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                {isEn
                  ? 'As a government MPO-enrolled secondary school, monthly tuition and admission charges are strictly capped under Ministry of Education circulars.'
                  : 'সরকারি এমপিওভুক্ত প্রতিষ্ঠান হিসেবে শিক্ষা মন্ত্রণালয় ও বোর্ড নির্ধারিত স্বল্প বেতন-ফি কাঠামো অনুসরণ করা হয়।'}
              </p>
            </div>
            <div className="bg-white border border-emerald-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-emerald-800">
                {isEn ? 'Government Stipends (উপবৃত্তি): ' : 'সরকারি উপবৃত্তি সুবিধা: '}
              </span>
              {isEn
                ? 'Eligible female and financially underprivileged students receive regular government secondary stipends disbursed directly through bKash / Nagad mobile financial services.'
                : 'যোগ্য ছাত্রী ও আর্থিকভাবে অসচ্ছল শিক্ষার্থীরা সরকারি মাধ্যমিক উপবৃত্তি কর্মসূচির আওতায় সরাসরি বিকাশ ও নগদের মাধ্যমে উপবৃত্তি পেয়ে থাকে।'}
            </div>
          </div>
        </div>

        {/* Interactive FAQ Accordion */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-5">
            <HelpCircle className="w-5 h-5 text-[#0F2C59]" />
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              {isEn
                ? 'Frequently Asked Questions (FAQ)'
                : 'ভর্তি ও বিদ্যালয় সংক্রান্ত সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)'}
            </h3>
          </div>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-bold text-slate-900 hover:bg-slate-50 transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  );
}

