'use client';

import React from 'react';
import { Landmark, ShieldCheck, Award, BookOpen, Laptop, Compass } from 'lucide-react';

interface PartnerItem {
  id: string;
  nameBn: string;
  nameEn: string;
  code: string;
  category: string;
  icon: React.ElementType;
}

const ACCREDITATIONS: PartnerItem[] = [
  {
    id: 'bise-dhaka',
    nameBn: 'মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা',
    nameEn: 'Board of Intermediate & Secondary Education, Dhaka',
    code: 'EIIN: 112380',
    category: 'অনুমোদিত শিক্ষা বোর্ড',
    icon: Landmark,
  },
  {
    id: 'center-code',
    nameBn: 'এসএসসি পরীক্ষা কেন্দ্র (বন্দর অঞ্চল)',
    nameEn: 'SSC Examination Center (Bandar Zone)',
    code: 'কেন্দ্র কোড: ৮৪৮',
    category: 'সরকারি পরীক্ষা কেন্দ্র',
    icon: Award,
  },
  {
    id: 'dshe',
    nameBn: 'মাধ্যমিক ও উচ্চশিক্ষা অধিদপ্তর (মাউশি)',
    nameEn: 'Directorate of Secondary & Higher Education',
    code: 'Ministry of Education',
    category: 'জাতীয় শিক্ষা ফ্রেমওয়ার্ক',
    icon: ShieldCheck,
  },
  {
    id: 'nctb',
    nameBn: 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB)',
    nameEn: 'National Curriculum & Textbook Board',
    code: 'জাতীয় পাঠ্যক্রম',
    category: 'যাচাইকৃত কারিকুলাম',
    icon: BookOpen,
  },
  {
    id: 'ict-lab',
    nameBn: 'শেখ রাসেল ডিজিটাল ল্যাব ও আইসিটি সেন্টার',
    nameEn: 'Sheikh Russel Digital Lab & ICT Center',
    code: 'BCC Accredited',
    category: 'আধুনিক কম্পিউটার ল্যাব',
    icon: Laptop,
  },
  {
    id: 'scouts',
    nameBn: 'বাংলাদেশ স্কাউটস ও রেড ক্রিসেন্ট ইউনিট',
    nameEn: 'Bangladesh Scouts & Red Crescent Youth',
    code: 'সহপাঠক্রমিক কার্যক্রম',
    category: 'চরিত্র গঠন ও সমাজসেবা',
    icon: Compass,
  },
];

export function AccreditationRail() {
  // Seamless double array for continuous infinite scroll
  const loopItems = [...ACCREDITATIONS, ...ACCREDITATIONS];

  return (
    <div
      aria-label="Institutional Affiliations and Accreditations"
      className="relative w-full bg-[#051120] text-slate-300 py-4 sm:py-5 border-b border-white/10 overflow-hidden"
    >
      {/* Left & Right gradient fade masks for cinematic edge blend */}
      <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-r from-[#051120] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-l from-[#051120] to-transparent z-10 pointer-events-none" />

      <div className="flex items-center">
        {/* Continuous sliding rail */}
        <div className="animate-marquee flex items-center gap-6 sm:gap-10">
          {loopItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors whitespace-nowrap group shrink-0"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                      {item.nameBn}
                    </span>
                    <span className="font-mono text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.5 rounded">
                      {item.code}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 tracking-wide font-sans">
                    {item.nameEn}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
