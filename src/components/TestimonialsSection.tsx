'use client';

import React from 'react';
import { Quote, Star, Award, GraduationCap, CheckCircle } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

interface TestimonialItem {
  id: string;
  quoteBn: string;
  quoteEn: string;
  authorBn: string;
  authorEn: string;
  roleBn: string;
  roleEn: string;
  batchOrRelation: string;
  badge: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-1',
    quoteBn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের প্রায় ৯ দশকের ঐতিহ্য ও সুশৃঙ্খল পাঠদান আমাদের সন্তানদের নৈতিক ও বুদ্ধিবৃত্তিক বিকাশে অসামান্য ভূমিকা রেখে চলেছে। এখানকার শিক্ষকদের আন্তরিকতা অতুলনীয়।',
    quoteEn: 'Madanpur Rahmania High School has preserved its legacy of rigorous academic discipline and moral instruction for nearly nine decades. The teachers dedication is truly admirable.',
    authorBn: 'মো. রফিকুল ইসলাম',
    authorEn: 'Md. Rafiqul Islam',
    roleBn: 'অভিভাবক প্রতিনিধি ও সমাজসেবক',
    roleEn: 'Guardian Representative & Community Member',
    batchOrRelation: 'অভিভাবক (১০ম শ্রেণি)',
    badge: 'অভিভাবক পরিষদ',
  },
  {
    id: 'test-2',
    quoteBn: 'এই বিদ্যাপীঠের বিজ্ঞানাগার ও আইসিটি ল্যাব থেকে অর্জিত শিক্ষাই আমাকে প্রকৌশল বিদ্যায় এগিয়ে যাওয়ার অনুপ্রেরণা যুগিয়েছিল। বিদ্যালয়ের ঐতিহাসিক পরিবেশ সবসময় স্মরণীয়।',
    quoteEn: 'The solid foundation from the school science and ICT laboratories inspired my career in engineering. The historical campus environment remains unforgettable.',
    authorBn: 'ইঞ্জিনিয়ার তানভীর আহমেদ',
    authorEn: 'Engr. Tanvir Ahmed',
    roleBn: 'প্রাক্তন কৃতি শিক্ষার্থী',
    roleEn: 'Distinguished Alumnus',
    batchOrRelation: 'এসএসসি ব্যাচ ২০১১',
    badge: 'প্রাক্তন শিক্ষার্থী',
  },
  {
    id: 'test-3',
    quoteBn: 'ঢাকা শিক্ষা বোর্ডের অধীনে কেন্দ্র কোড ৮৪৮ হিসেবে বন্দর অঞ্চলে এই বিদ্যালয়ের পরিচালনা ব্যবস্থা অত্যন্ত স্বচ্ছ ও সুসংগঠিত। সহপাঠক্রমিক ও স্কাউটিং কার্যক্রমেও এরা শীর্ষস্থানীয়।',
    quoteEn: 'As examination center 848 under BISE Dhaka, the academic governance and management here have always been transparent and exemplary.',
    authorBn: 'প্রফেসর ড. আমিনুল হক',
    authorEn: 'Prof. Dr. Aminul Haque',
    roleBn: 'শিক্ষা গবেষক ও উপদেষ্টা',
    roleEn: 'Education Researcher & Academic Advisor',
    batchOrRelation: 'শিক্ষা বিশ্লেষক',
    badge: 'শিক্ষা পরিদর্শক',
  },
];

export function TestimonialsSection() {
  const { locale } = useI18n();

  return (
    <section className="py-20 md:py-28 bg-slate-50/70 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300/60 mb-3">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
            <span>{locale === 'en' ? 'Community Trust & Alumni Heritage' : 'ঐতিহ্য ও সমাজ আস্থা'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            অভিভাবক ও কৃতি শিক্ষার্থীদের <span className="font-serif italic font-normal text-amber-800">মূল্যায়ন</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            ৮৯ বছরের নিরবচ্ছিন্ন শিক্ষাদানে মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের প্রতি অভিভাবক, প্রাক্তন শিক্ষার্থী ও শিক্ষাবিদদের সুচিন্তিত অভিমত।
          </p>
        </div>

        {/* 3-Column Testimonial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((item) => {
            const quote = locale === 'en' ? item.quoteEn : item.quoteBn;
            const author = locale === 'en' ? item.authorEn : item.authorBn;
            const role = locale === 'en' ? item.roleEn : item.roleBn;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-7 shadow-sm hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between relative group"
              >
                {/* Pale decorative quote mark */}
                <div className="absolute top-5 right-6 text-slate-100 group-hover:text-amber-100 transition-colors pointer-events-none select-none">
                  <Quote className="w-12 h-12 stroke-[1.2]" />
                </div>

                <div className="relative z-10">
                  <div className="inline-block text-[10px] font-bold uppercase tracking-wider text-sky-800 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-md mb-4">
                    {item.badge}
                  </div>

                  <p className="text-slate-700 text-sm sm:text-[15px] leading-relaxed mb-6 font-normal">
                    &ldquo;{quote}&rdquo;
                  </p>
                </div>

                {/* Author Card Footer */}
                <div className="pt-4 border-t border-slate-100 flex items-center gap-3 relative z-10">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#0F2C59] to-sky-700 text-amber-300 font-bold flex items-center justify-center text-sm shadow shrink-0">
                    {author.charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="font-bold text-slate-900 text-sm leading-tight truncate">
                      {author}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium leading-tight truncate mt-0.5">
                      {role}
                    </div>
                    <div className="text-[10px] text-amber-700 font-semibold font-mono mt-0.5">
                      {item.batchOrRelation}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
