'use client';

import React from 'react';
import Link from 'next/link';
import { GraduationCap, ArrowRight, Phone, MapPin, FileText } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export function CallToAction() {
  const { locale } = useI18n();

  return (
    <section className="relative py-20 md:py-24 bg-[#0A1F3E] text-white overflow-hidden border-b border-white/10">
      {/* Subtle background radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-900/40 via-transparent to-transparent pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        
        {/* Eyebrow badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30 mb-6 backdrop-blur-md">
          <GraduationCap className="w-4 h-4 text-amber-300" />
          <span>{locale === 'en' ? 'Academic Year 2026 Admissions Open' : '২০২৬ শিক্ষাবর্ষে ভর্তি কার্যক্রম চলমান'}</span>
        </div>

        {/* Large confident headline with italic serif accent */}
        <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15] mb-5">
          আপনার সন্তানের আলোকিত ভবিষ্যতের পথচলা হোক <br className="hidden sm:inline" />
          <span className="font-serif italic font-normal text-amber-300">ঐতিহ্যবাহী বিদ্যাপীঠের</span> সাথে
        </h2>

        <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
          ষষ্ঠ থেকে দশম শ্রেণি পর্যন্ত ঢাকা শিক্ষা বোর্ডের অনুমোদিত পাঠ্যক্রম, আধুনিক বিজ্ঞান ও আইসিটি সুবিধা এবং অভিজ্ঞ শিক্ষক মণ্ডলীর তত্ত্বাবধানে মানসম্মত শিক্ষা।
        </p>

        {/* Primary CTA and Secondary Coordinates */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-10">
          <Link
            href="/admission-portal"
            className="inline-flex items-center gap-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black px-8 py-4 rounded-xl shadow-2xl hover:shadow-emerald-500/30 transition-all text-base group focus:outline-none focus:ring-4 focus:ring-emerald-400/40"
          >
            <GraduationCap className="w-5 h-5 text-slate-950" />
            <span>অনলাইন ভর্তি আবেদন ফরম</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-7 py-4 rounded-xl border border-white/20 backdrop-blur-md transition-all text-sm hover:border-amber-400"
          >
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>ক্যাম্পাস অবস্থান ও যোগাযোগ</span>
          </Link>
        </div>

        {/* Trust verification line */}
        <div className="pt-8 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300 font-medium">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>EIIN: <strong>১১২৩৮০</strong> (BISE Dhaka)</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-amber-400" />
            <span>হেল্পলাইন: <strong className="font-mono text-white">০১৮৫৫-৯০৮২০১</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            <span>মদনপুর বাস স্ট্যান্ড সংলগ্ন, বন্দর, নারায়ণগঞ্জ</span>
          </div>
        </div>

      </div>
    </section>
  );
}
