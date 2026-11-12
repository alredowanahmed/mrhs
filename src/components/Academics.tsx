'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { BookOpen, Microscope, Briefcase, GraduationCap, CheckCircle2, Award } from 'lucide-react';

export function Academics() {
  const { t } = useI18n();

  return (
    <section id="academics" className="py-16 md:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.academics.curriculumValue}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            মাধ্যমিক পাঠ্যক্রম ও <span className="font-serif italic font-normal text-amber-800">শিক্ষা শাখা</span>
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.academics.sectionSubtitle}
          </p>
        </div>

        {/* Academic Profile Bar */}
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

        {/* 3 Secondary Streams: Science, Business Studies, Humanities */}
        <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-sky-700" />
          <span>{t.academics.streamsTitle}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Science Stream */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-sky-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4">
              <Microscope className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.scienceTitle}</h4>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{t.academics.scienceDesc}</p>
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-2">প্রধান বিষয়সমূহ:</div>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>পদার্থবিজ্ঞান ও রসায়ন</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>জীববিজ্ঞান ও ব্যবহারিক ল্যাব</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>উচ্চতর গণিত</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Business Studies */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-amber-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <Briefcase className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.commerceTitle}</h4>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{t.academics.commerceDesc}</p>
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-2">প্রধান বিষয়সমূহ:</div>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>হিসাববিজ্ঞান (Accounting)</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ফিন্যান্স ও ব্যাংকিং</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ব্যবসায় উদ্যোগ</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Humanities */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">{t.academics.humanitiesTitle}</h4>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{t.academics.humanitiesDesc}</p>
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-2">প্রধান বিষয়সমূহ:</div>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ভূগোল ও পরিবেশ</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>পৌরনীতি ও নাগরিকতা</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Grading and Evaluation System */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900">{t.academics.gradingTitle}</h4>
              <p className="text-sm text-slate-600 mt-0.5">{t.academics.gradingDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-2 rounded-lg">
            <span>পরীক্ষা কেন্দ্র কোড:</span>
            <span className="font-mono text-sky-800 font-bold">৮৪৮ (বন্দর)</span>
          </div>
        </div>

      </div>
    </section>
  );
}
