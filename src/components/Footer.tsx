'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { Landmark, Shield, Award, ExternalLink, Heart, UserCheck, QrCode } from 'lucide-react';
import { FloatingQuickActions } from './FloatingQuickActions';

export function Footer() {
  const { t } = useI18n();

  return (
    <>
    <footer className="bg-[#0A1D3B] text-slate-300 border-t border-white/10 pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-12 border-b border-white/10">
          
          {/* Col 1: Crest & Institutional Bio */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="Madanpur Rahmania High School Crest"
                  width={48}
                  height={48}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                />
              </div>
              <div>
                <div className="font-bold text-white text-base leading-tight">
                  {t.institution.name}
                </div>
                <div className="text-xs text-amber-400 font-semibold">
                  {t.institution.estYearValue}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              নারায়নগঞ্জের বন্দর উপজেলার ঐতিহাসিক বিদ্যাপীঠ। সমৃদ্ধ জাতীয় পাঠ্যক্রম, শৃঙ্খলা ও মানবিক মূল্যবোধে গুণগত মাধ্যমিক শিক্ষার আলোকবর্তিকা।
            </p>
          </div>

          {/* Col 2: Institutional Identifiers */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              প্রাতিষ্ঠানিক সনাক্তকারী
            </h4>
            <div className="text-xs space-y-2 text-slate-300">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">{t.institution.eiinLabel}:</span>
                <span className="font-mono text-amber-400 font-bold">{t.institution.eiinValue}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">{t.institution.boardCodeLabel}:</span>
                <span className="font-semibold text-white">{t.institution.boardCodeValue}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">{t.institution.estYearLabel}:</span>
                <span className="text-white">{t.institution.estYearValue}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">{t.institution.campusAreaLabel}:</span>
                <span className="text-white">{t.institution.campusAreaValue}</span>
              </div>
            </div>
          </div>

          {/* Col 3: Quick Navigation */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              গুরুত্বপূর্ণ লিঙ্ক
            </h4>
            <ul className="text-xs space-y-2">
              <li>
                <a href="#notices" className="hover:text-amber-300 transition-colors">
                  বিজ্ঞপ্তি ফলক (Noticeboard)
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-amber-300 transition-colors">
                  বিদ্যালয়ের ইতিহাস ও ঐতিহ্য (Heritage)
                </a>
              </li>
              <li>
                <a href="#academics" className="hover:text-amber-300 transition-colors">
                  শিক্ষা কার্যক্রম ও শাখা (Academics)
                </a>
              </li>
              <li>
                <a href="#admissions" className="hover:text-amber-300 transition-colors">
                  ভর্তি নীতিমালা ও তথ্য (Admissions)
                </a>
              </li>
              <li>
                <Link href="/fees" className="hover:text-amber-300 transition-colors">
                  ফি ও বেতন কাঠামো (Fee Structure)
                </Link>
              </li>
              <li>
                <Link href="/career" className="hover:text-amber-300 transition-colors">
                  নিয়োগ বিজ্ঞপ্তি (Careers)
                </Link>
              </li>
              <li>
                <Link href="/results" className="hover:text-amber-300 transition-colors font-semibold text-amber-300/90">
                  পরীক্ষার ফলাফল অনুসন্ধান (Results)
                </Link>
              </li>
              <li>
                <a href="#downloads" className="hover:text-amber-300 transition-colors">
                  ডাউনলোড কর্নার (Public Downloads)
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Administrative Portal & Direct Contact */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              সরাসরি যোগাযোগ ও পোর্টাল
            </h4>
            <div className="text-xs space-y-2 text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">মোবাইল:</span>
                <a href="tel:01855908201" className="font-mono text-emerald-400 font-bold hover:underline">
                  01855-908201
                </a>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">ইমেইল:</span>
                <a href="mailto:mrhs1123800@gmail.com" className="font-mono text-sky-300 hover:underline">
                  mrhs1123800@gmail.com
                </a>
              </div>
              <div>
                <a
                  href="https://www.facebook.com/profile.php?id=100071302135033"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-blue-400 hover:underline"
                >
                  <span className="font-bold">f</span>
                  <span>অফিসিয়াল ফেসবুক পেজ</span>
                </a>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              <Link
                href="/portal/login"
                className="inline-flex items-center gap-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-300" />
                <span>পোর্টাল লগইন</span>
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-300" />
                <span>আইডি/সনদ যাচাই</span>
              </Link>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-amber-300 border border-amber-400/30 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                <Shield className="w-4 h-4 text-amber-400" />
                <span>{t.nav.adminPortal}</span>
              </Link>
            </div>
          </div>

        </div>

        {/* Bottom Credits & Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            © 2026 {t.institution.name} (EIIN: {t.institution.eiinValue}). সর্বস্বত্ব সংরক্ষিত।
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা অনুমোদিত</span>
            <span>·</span>
            <span>আন্তর্জাতিক ডিজিটাল মানসম্মত প্লাটফর্ম</span>
          </div>
        </div>

      </div>
    </footer>
    <FloatingQuickActions />
    </>
  );
}
