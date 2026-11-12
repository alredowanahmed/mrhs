'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { 
  ShieldCheck, 
  ArrowRight, 
  GraduationCap, 
  Landmark, 
  FileText, 
  Sparkles,
  ExternalLink,
  MapPin,
  Camera
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { subscribeToTable } from '@/lib/supabase/realtime';

export interface HeroImageData {
  image_id: string;
  title_bn: string;
  title_en: string;
  storage_path: string;
  source_url?: string | null;
  copyright_owner: string;
  attribution: string;
}

import { getSchoolData, getSchoolDataSync, GalleryRecord } from '@/lib/data/school-store';

export function Hero() {
  const { t, displayMode } = useI18n();

  // Active verified hero image loaded from school store
  const [heroImage, setHeroImage] = useState<HeroImageData>(() => {
    const list = getSchoolDataSync<GalleryRecord>('gallery_media');
    const hero = list.find(item => item.is_hero && item.is_published !== false);
    if (hero) return hero;
    return {
      image_id: 'historic-building-hero',
      title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় মূল ঐতিহ্যবাহী ভবন ও প্রাঙ্গণ (স্থাপিত ১৯৩৭ ইং)',
      title_en: 'Madanpur Rahmania High School Historic Main Building & Courtyard (Est. 1937)',
      storage_path: '/assets/images/madanpur_hero_primary.jpg',
      source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
      copyright_owner: 'Madanpur Rahmania High School',
      attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing'
    };
  });

  useEffect(() => {
    let isMounted = true;

    async function fetchHeroImage() {
      try {
        const list = await getSchoolData<GalleryRecord>('gallery_media');
        if (!isMounted) return;
        const hero = list.find(item => item.is_hero && item.is_published !== false);
        if (hero && hero.storage_path) {
          setHeroImage(hero);
        }
      } catch (e) {
        // Fallback to initial verified campus image
      }
    }
    fetchHeroImage();

    // Subscribe to live database updates
    const unsubscribe = subscribeToTable('gallery_media', () => {
      fetchHeroImage();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <section className="relative min-h-[660px] lg:min-h-[740px] flex items-center bg-[#061426] text-white overflow-hidden border-b border-slate-700/60">
      
      {/* 1. Single static full-width authentic campus photograph (Responsive cropping, no carousel) */}
      <div className="absolute inset-0 z-0">
        <Image
          src={heroImage.storage_path}
          alt={displayMode === 'en' ? heroImage.title_en : heroImage.title_bn}
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-center filter brightness-[0.34] contrast-[1.12]"
        />
        
        {/* Dark gradient overlay for accessible text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061426]/95 via-[#061426]/85 to-[#061426]/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061426] via-transparent to-[#061426]/80" />
        <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* Left Column: Academic Headlines, Typography Hierarchy & Primary CTA */}
          <div className="lg:col-span-8 flex flex-col items-center lg:items-start text-center lg:text-left">
            
            {/* Top Micro-Badge: Established 1937 & Board Center Code 848 */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 mb-6">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>স্থাপিত: ১৯৩৭ ইং · Est. 1937</span>
              </span>
              <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-slate-400" />
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-sky-500/20 text-sky-200 border border-sky-400/30 backdrop-blur-md">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                <span>EIIN: 112380 · কেন্দ্র কোড ৮৪৮</span>
              </span>
            </div>

            {/* Bengali and English school names with Refined Serif Contrast Moment */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.14] mb-3 drop-shadow-md">
              মদনপুর রহমানিয়া <span className="font-serif italic font-normal text-amber-300">উচ্চ বিদ্যালয়</span>
            </h1>
            
            <div className="text-lg sm:text-2xl md:text-3xl font-light text-slate-200 mb-6 tracking-wide font-sans">
              Madanpur Rahmania High School <span className="text-amber-400 font-serif italic">· Est. 1937</span>
            </div>

            {/* Short Institutional Introduction */}
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mb-8 font-normal drop-shadow-sm">
              {displayMode === 'en'
                ? 'An esteemed 89-year secondary academic institution in Bandar, Narayanganj. Cultivating academic excellence, scientific curiosity, discipline, and moral character under the Board of Intermediate and Secondary Education, Dhaka.'
                : 'নারায়ণগঞ্জের বন্দর উপজেলার ঢাকা-চট্টগ্রাম মহাসড়ক সংলগ্ন প্রায় ৯ দশকের ঐতিহ্যবাহী বিদ্যাপীঠ। সমৃদ্ধ পাঠ্যক্রম, আধুনিক বিজ্ঞানাগার ও নৈতিক মূল্যবোধের সমন্বয়ে দক্ষ ও আলোকিত নাগরিক গঠনে নিবেদিতপ্রাণ।'}
            </p>

            {/* Key Academic Metrics Bar with Glassmorphism */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mb-9">
              <div className="bg-[#091E3A]/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-center shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="text-2xl sm:text-3xl font-black text-amber-300 font-sans">১৯৩৭</div>
                <div className="text-[11px] text-slate-300 font-semibold mt-1">প্রতিষ্ঠা গৌরব (Est.)</div>
              </div>
              <div className="bg-[#091E3A]/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-center shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="text-2xl sm:text-3xl font-black text-sky-300 font-sans">৬ – ১০</div>
                <div className="text-[11px] text-slate-300 font-semibold mt-1">মাধ্যমিক শ্রেণি</div>
              </div>
              <div className="bg-[#091E3A]/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-center shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="text-2xl sm:text-3xl font-black text-emerald-300 font-sans">৩টি শাখা</div>
                <div className="text-[11px] text-slate-300 font-semibold mt-1">বিজ্ঞান · ব্যবসায় · মানবিক</div>
              </div>
              <div className="bg-[#091E3A]/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-center shadow-lg transition-transform hover:-translate-y-0.5">
                <div className="text-2xl sm:text-3xl font-black text-amber-200 font-sans">৪.৫০ একর</div>
                <div className="text-[11px] text-slate-300 font-semibold mt-1">ক্যাম্পাস ও খেলার মাঠ</div>
              </div>
            </div>

            {/* Action CTA Buttons (Two clearly defined high-impact institutional actions) */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 w-full">
              {/* Action 1: Admission Information & Application */}
              <Link
                href="/admission-portal"
                className="inline-flex items-center gap-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold px-7 py-3.5 rounded-xl shadow-xl hover:shadow-emerald-500/25 transition-all text-sm md:text-base group focus:outline-none focus:ring-4 focus:ring-emerald-400/40"
              >
                <GraduationCap className="w-5 h-5 text-slate-950" />
                <span>অনলাইন ভর্তি আবেদন (Admissions)</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              {/* Action 2: About Our School */}
              <Link
                href="/about"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3.5 rounded-xl border border-white/20 backdrop-blur-md transition-all text-sm shadow-md hover:border-amber-400"
              >
                <Landmark className="w-4 h-4 text-amber-400" />
                <span>বিদ্যালয় পরিচিতি ও ইতিহাস (About Us)</span>
              </Link>

              {/* Noticeboard Subtle Link */}
              <Link
                href="/notices"
                className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:text-white px-3 py-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>নোটিশ বোর্ড</span>
              </Link>
            </div>

            {/* Photographic Attribution Strip */}
            <div className="mt-6 flex items-center flex-wrap gap-2 text-[11px] text-slate-400">
              <Camera className="w-3.5 h-3.5 text-slate-400" />
              <span>ক্যাম্পাস আলোকচিত্র: {heroImage.attribution}</span>
              {heroImage.source_url && (
                <a
                  href={heroImage.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                >
                  <span>Google Maps Verified</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

          </div>

          {/* Right Column: Clean Transparent Crest Presentation in Floating Academic Card */}
          <div className="lg:col-span-4 flex flex-col items-center">
            
            {/* Crest Presentation Card */}
            <div className="relative group flex items-center justify-center p-8 bg-[#091D38]/85 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl transition-all duration-300 hover:border-amber-400/50">
              
              {/* Soft Radial Ambient Glow */}
              <div className="absolute inset-0 bg-gradient-to-b from-amber-500/10 via-sky-500/5 to-transparent rounded-3xl pointer-events-none" />

              <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex-shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="Madanpur Rahmania High School Crest"
                  fill
                  sizes="(max-width: 768px) 224px, 256px"
                  priority
                  referrerPolicy="no-referrer"
                  className="object-contain filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            </div>

            {/* Quick Fact Credentials Box */}
            <div className="w-full mt-6 bg-[#07172E]/90 backdrop-blur-xl rounded-2xl p-5 border border-white/15 text-xs text-slate-200 shadow-xl space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-slate-400 font-medium">প্রতিষ্ঠানের ধরন (Category)</span>
                <span className="font-semibold text-white">মাধ্যমিক বিদ্যালয় (Secondary)</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-slate-400 font-medium">শিক্ষা বোর্ড (Affiliation)</span>
                <span className="font-semibold text-sky-300">ঢাকা শিক্ষা বোর্ড (BISE Dhaka)</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-slate-400 font-medium">পরীক্ষা কেন্দ্র কোড (Center)</span>
                <span className="font-mono font-bold text-amber-400">৮৪৮ (Bandar Center)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">অবস্থান (Campus Location)</span>
                <span className="font-semibold text-emerald-300">মদনপুর, বন্দর, নারায়ণগঞ্জ - ১৪১১</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
