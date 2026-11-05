'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { Moon, Sun, Type, Globe, Check, GraduationCap } from 'lucide-react';

export function AccessibilityBar() {
  const { contrast, setContrast, fontScale, setFontScale, locale, setLocale, displayMode, setDisplayMode, t } = useI18n();

  return (
    <div
      role="region"
      aria-label="Institutional Quick Nav, Language & Accessibility"
      className="bg-[#07172F] text-slate-200 border-b border-white/10 text-xs py-1.5 px-4 sm:px-6"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left: Quick Institutional Credentials */}
        <div className="flex items-center flex-wrap gap-2 text-[11px] sm:text-xs">
          <span className="font-semibold text-slate-100">{t.institution.name}</span>
          <span className="text-slate-500">·</span>
          <span className="text-amber-400 font-mono font-bold">EIIN: {t.institution.eiinValue}</span>
          <span className="hidden md:inline text-slate-500">·</span>
          <span className="hidden md:inline text-sky-300">Exam Center: 848 (Bandar)</span>
          <span className="hidden lg:inline text-slate-500">·</span>
          <span className="hidden lg:inline text-emerald-400 font-semibold">Est. 1937 AD</span>
        </div>

        {/* Right: Dual Language Switcher + A11y Controls */}
        <div className="flex items-center gap-2.5">
          {/* Interactive Language Toggle Switch (BN <-> EN) */}
          <div className="flex items-center gap-2 bg-white/10 rounded-full px-2.5 py-1 text-xs">
            <Globe className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
            <button
              onClick={() => {
                setLocale('bn');
                setDisplayMode('bn');
              }}
              className={`text-[11px] font-bold transition-colors ${
                locale === 'bn' && displayMode !== 'en' ? 'text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={locale === 'en'}
              aria-label={locale === 'bn' ? 'Switch website content to English' : 'ওয়েবসাইট বাংলায় পরিবর্তন করুন'}
              title={locale === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
              onClick={() => {
                const nextLocale = locale === 'bn' ? 'en' : 'bn';
                setLocale(nextLocale);
                setDisplayMode(nextLocale);
              }}
              className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border border-white/20 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                locale === 'en' ? 'bg-sky-600' : 'bg-emerald-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out mt-[1px] ${
                  locale === 'en' ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
            <button
              onClick={() => {
                setLocale('en');
                setDisplayMode('en');
              }}
              className={`text-[11px] font-bold transition-colors ${
                locale === 'en' ? 'text-sky-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              English
            </button>
            <span className="text-white/20">|</span>
            <button
              onClick={() => setDisplayMode('bilingual')}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all ${
                displayMode === 'bilingual'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Show both Bangla & English (Bilingual mode)"
            >
              দ্বিভাষিক
            </button>
          </div>

          {/* Text Scaler */}
          <div className="hidden sm:flex items-center gap-1 bg-white/10 rounded px-1.5 py-0.5" title="Text Sizing">
            <Type className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
            <button
              onClick={() => setFontScale('normal')}
              className={`px-1 rounded text-[11px] ${fontScale === 'normal' ? 'bg-amber-400 text-slate-950 font-bold' : 'hover:text-white'}`}
            >
              A
            </button>
            <button
              onClick={() => setFontScale('large')}
              className={`px-1 rounded text-[12px] ${fontScale === 'large' ? 'bg-amber-400 text-slate-950 font-bold' : 'hover:text-white'}`}
            >
              A+
            </button>
            <button
              onClick={() => setFontScale('xlarge')}
              className={`px-1 rounded text-[13px] ${fontScale === 'xlarge' ? 'bg-amber-400 text-slate-950 font-bold' : 'hover:text-white'}`}
            >
              A++
            </button>
          </div>

          {/* Contrast Mode */}
          <button
            onClick={() => setContrast(contrast === 'normal' ? 'high' : 'normal')}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-slate-200"
            title="High Contrast Mode"
          >
            {contrast === 'normal' ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : <Sun className="w-3.5 h-3.5 text-yellow-400" />}
          </button>

          {/* Direct Link to Online Admission Portal */}
          <Link
            href="/admission-portal"
            className="inline-flex items-center gap-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-2.5 py-1 rounded text-[11px] shadow-sm transition-all"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>অনলাইন ভর্তি আবেদন</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
