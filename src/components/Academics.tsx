'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  BookOpen,
  Microscope,
  Briefcase,
  GraduationCap,
  CheckCircle2,
  Award,
  Calendar,
  FileText,
  ExternalLink,
  Trophy,
  ArrowRight,
} from 'lucide-react';

interface AcademicsProps {
  isHighlight?: boolean;
}

export function Academics({ isHighlight = false }: AcademicsProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';

  const examSchedule = isEn
    ? [
        { name: 'Half-Yearly Examination', period: 'June – July', scope: 'Classes 6 – 10 summative term assessment' },
        { name: 'SSC Pre-Test Examination', period: 'August', scope: 'Class 10 preparatory board assessment' },
        { name: 'Model SSC Test Exam', period: 'October – November', scope: 'Mandatory prerequisite for SSC board registration' },
        { name: 'Annual Examination', period: 'November – December', scope: 'Classes 6 – 9 final promotion evaluation' },
      ]
    : [
        { name: 'অর্ধ-বার্ষিক পরীক্ষা', period: 'জুন – জুলাই', scope: '৬ষ্ঠ থেকে ১০ম শ্রেণির সামষ্টিক মূল্যায়ন' },
        { name: 'প্রাক-নির্বাচনী (Pre-Test)', period: 'আগস্ট', scope: 'দশম শ্রেণির এসএসসি প্রস্তুতিমূলক পরীক্ষা' },
        { name: 'নির্বাচনী (Model SSC Test)', period: 'অক্টোবর – নভেম্বর', scope: 'বোর্ড রেজিস্ট্রেশনের পূর্বশর্ত বাধ্যতামূলক পরীক্ষা' },
        { name: 'বার্ষিক পরীক্ষা', period: 'নভেম্বর – ডিসেম্বর', scope: '৬ষ্ঠ থেকে ৯ম শ্রেণির চূড়ান্ত উত্তীর্ণ মূল্যায়ন' },
      ];

  const gradingScale = [
    { grade: 'A+', gpa: '5.00', range: '80% – 100%', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
    { grade: 'A', gpa: '4.00', range: '70% – 79%', tone: 'bg-sky-50 border-sky-200 text-sky-900' },
    { grade: 'A-', gpa: '3.50', range: '60% – 69%', tone: 'bg-sky-50/60 border-slate-200 text-slate-800' },
    { grade: 'B', gpa: '3.00', range: '50% – 59%', tone: 'bg-slate-50 border-slate-200 text-slate-800' },
    { grade: 'C', gpa: '2.00', range: '40% – 49%', tone: 'bg-amber-50/70 border-amber-200 text-amber-900' },
    { grade: 'D', gpa: '1.00', range: '33% – 39%', tone: 'bg-orange-50 border-orange-200 text-orange-900' },
    { grade: 'F', gpa: '0.00', range: '< 33%', tone: 'bg-rose-50 border-rose-200 text-rose-900' },
  ];

  return (
    <section id="academics" className="py-16 md:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.academics.curriculumValue}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isEn ? (
              <>
                Secondary Curriculum &{' '}
                <span className="font-serif italic font-normal text-amber-800">Streams</span>
              </>
            ) : (
              <>
                মাধ্যমিক পাঠ্যক্রম ও{' '}
                <span className="font-serif italic font-normal text-amber-800">শিক্ষা শাখা</span>
              </>
            )}
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.academics.sectionSubtitle}
          </p>
        </div>

        {/* Academic Profile Bar */}
        {!isHighlight && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-5 mb-12 shadow-sm">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">{t.academics.scopeLabel}</div>
              <div className="text-base font-bold text-[#0F2C59] mt-0.5">{t.academics.scopeValue}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">{t.academics.curriculumLabel}</div>
              <div className="text-base font-bold text-[#0F2C59] mt-0.5">{t.academics.curriculumValue}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">{t.academics.mediumLabel}</div>
              <div className="text-base font-bold text-[#0F2C59] mt-0.5">{t.academics.mediumValue}</div>
            </div>
          </div>
        )}

        {/* 3 Secondary Streams: Science, Business Studies, Humanities */}
        <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-sky-700" />
          <span>{t.academics.streamsTitle}</span>
        </h3>

        <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 ${isHighlight ? 'mb-8' : 'mb-12'}`}>
          {/* Science Stream */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-sky-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4">
              <Microscope className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.scienceTitle}</h4>
            <p className={`text-sm text-slate-600 leading-relaxed ${isHighlight ? '' : 'mb-4'}`}>{t.academics.scienceDesc}</p>
            {!isHighlight && (
              <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                {isEn ? 'Key Subjects:' : 'প্রধান বিষয়সমূহ:'}
              </div>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Physics & Chemistry' : 'পদার্থবিজ্ঞান ও রসায়ন'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Biology & Practical Labs' : 'জীববিজ্ঞান ও ব্যবহারিক ল্যাব'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Higher Mathematics' : 'উচ্চতর গণিত'}</span>
                </li>
              </ul>
            </div>
            )}
          </div>

          {/* Business Studies */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <Briefcase className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.commerceTitle}</h4>
            <p className={`text-sm text-slate-600 leading-relaxed ${isHighlight ? '' : 'mb-4'}`}>{t.academics.commerceDesc}</p>
            {!isHighlight && (
              <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                {isEn ? 'Key Subjects:' : 'প্রধান বিষয়সমূহ:'}
              </div>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Accounting' : 'হিসাববিজ্ঞান (Accounting)'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Finance & Banking' : 'ফিন্যান্স ও ব্যাংকিং'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Business Entrepreneurship' : 'ব্যবসায় উদ্যোগ'}</span>
                </li>
              </ul>
            </div>
            )}
          </div>

          {/* Humanities */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.humanitiesTitle}</h4>
            <p className={`text-sm text-slate-600 leading-relaxed ${isHighlight ? '' : 'mb-4'}`}>{t.academics.humanitiesDesc}</p>
            {!isHighlight && (
              <div className="pt-4 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  {isEn ? 'Key Subjects:' : 'প্রধান বিষয়সমূহ:'}
                </div>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isEn ? 'History of Bangladesh & World' : 'বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা'}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isEn ? 'Geography, Civics & Citizenship' : 'ভূগোল, পৌরনীতি ও নাগরিকতা'}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isEn ? 'Economics & Agriculture Studies' : 'অর্থনীতি ও কৃষি শিক্ষা'}</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {isHighlight ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="text-xs sm:text-sm text-slate-700">
                <span className="font-bold text-slate-900">
                  {isEn ? 'Classes 6–10 · Center Code 848: ' : '৬ষ্ঠ–১০ম শ্রেণি · কেন্দ্র কোড ৮৪৮: '}
                </span>
                {isEn
                  ? 'Internal & SSC examination calendar, 7-tier GPA scale, and 2026 District Chess Runner-Up honors.'
                  : 'অভ্যন্তরীণ ও এসএসসি পরীক্ষার সূচি, ৭-স্তরের জিপিএ স্কেল এবং ২০২৬ জেলা দাবায় রানার্স-আপ অর্জন।'}
              </div>
            </div>
            <Link
              href="/academics"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-sm shrink-0 whitespace-nowrap"
            >
              <span>{isEn ? 'Full Curriculum & Exam Schedule' : 'পাঠ্যক্রম, পরীক্ষার সূচি ও ফলাফল দেখুন'}</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>
        ) : (
          <>
            {/* Examination Calendar & Board Result Verification */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-700" />
              <span>{isEn ? 'Internal & SSC Examination Schedule' : 'অভ্যন্তরীণ ও এসএসসি পরীক্ষার সময়সূচি'}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {examSchedule.map((exam) => (
                <div key={exam.name} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-bold text-sky-800 mb-0.5">{exam.period}</div>
                  <div className="text-sm font-bold text-slate-900">{exam.name}</div>
                  <p className="text-xs text-slate-600 mt-1">{exam.scope}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F2C59] text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                {isEn ? 'BISE Dhaka Board Examination' : 'ঢাকা বোর্ড পাবলিক পরীক্ষা ও ফলাফল'}
              </div>
              <h4 className="text-lg font-bold text-white mb-2">
                {isEn ? 'SSC Result & Board Gazette Tracking' : 'এসএসসি ফলাফল ও বোর্ড প্রজ্ঞাপন'}
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isEn
                  ? 'SSC candidates appear under BISE Dhaka (typically Feb–Mar). Official institutional results can be verified online via eboardresults.com under EIIN 112380.'
                  : 'ঢাকা শিক্ষা বোর্ডের অধীনে প্রতি বছর এসএসসি পরীক্ষা অনুষ্ঠিত হয়। প্রাতিষ্ঠানিক ফলাফল EIIN 112380 ব্যবহার করে বোর্ড পোর্টালে যাচাইযোগ্য।'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://eboardresults.com/v2/home"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-lg transition-colors"
              >
                <span>eboardresults (EIIN: 112380)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="/assets/aistudio/dhaka_education_board_notice_2026_eiin_112380_ec54a985.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs px-3 py-2 rounded-lg border border-white/20 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                <span>{isEn ? 'Board Notice 2026 (PDF)' : 'বোর্ড প্রজ্ঞাপন ২০২৬'}</span>
              </a>
              <a
                href="/assets/aistudio/dhaka_education_board_center_list_2020_eiin_112380_32c07a7c.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs px-3 py-2 rounded-lg border border-white/20 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-sky-300" />
                <span>{isEn ? 'Center Code 848 List' : 'কেন্দ্র তালিকা (৮৪৮)'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Grading and Evaluation System (7-Tier National Scale) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{t.academics.gradingTitle}</h4>
                <p className="text-sm text-slate-600 mt-0.5">{t.academics.gradingDesc}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-2 rounded-lg shrink-0">
              <span>{isEn ? 'Exam Center Code:' : 'পরীক্ষা কেন্দ্র কোড:'}</span>
              <span className="font-mono text-sky-800 font-bold">
                {isEn ? '848 (Bandar)' : '৮৪৮ (বন্দর)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {gradingScale.map((item) => (
              <div key={item.grade} className={`border rounded-xl p-3 text-center ${item.tone}`}>
                <div className="text-lg font-black">{item.grade}</div>
                <div className="text-xs font-mono font-bold mt-0.5">GPA {item.gpa}</div>
                <div className="text-[11px] opacity-80 mt-0.5">{item.range}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Verified Academic & Co-Curricular Achievement Spotlight */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                {isEn ? 'Verified Student Achievement · 2026' : 'যাচাইকৃত ক্রীড়া ও একাডেমিক সাফল্য · ২০২৬'}
              </div>
              <h4 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                {isEn
                  ? '53rd National Summer Sports Competition 2026 — District Chess Runner-Up'
                  : '৫৩তম জাতীয় গ্রীষ্মকালীন ক্রীড়া প্রতিযোগিতা ২০২৬ — জেলা দাবায় রানার্স-আপ'}
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                {isEn
                  ? 'Student Syeda Fatema Jafrin won Bandar Upazila Champion and Narayanganj District Runner-Up honors in Chess (2026), continuing our tradition of SSC graduates advancing to Dhaka College, Notre Dame College, and Dhaka University.'
                  : 'বিদ্যালয়ের শিক্ষার্থী সৈয়দা ফাতেমা জাফরিন ৫৩তম জাতীয় গ্রীষ্মকালীন ক্রীড়া প্রতিযোগিতা ২০২৬-এ বন্দর উপজেলা চ্যাম্পিয়ন ও নারায়ণগঞ্জ জেলা পর্যায়ে দাবা খেলায় রানার্স-আপ হওয়ার গৌরব অর্জন করেছেন।'}
              </p>
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  );
}

