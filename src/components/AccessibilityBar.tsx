'use client';

import React from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { useHeaderData } from '@/lib/data/use-header-data';
import { Moon, Sun, Type, Globe, GraduationCap, Phone } from 'lucide-react';

export function AccessibilityBar() {
  const {
    contrast,
    setContrast,
    fontScale,
    setFontScale,
    locale,
    setLocale,
    displayMode,
    setDisplayMode,
    t,
  } = useI18n();
  const header = useHeaderData();

  const schoolName =
    locale === 'en'
      ? header.schoolNameEn || header.schoolNameBn
      : header.schoolNameBn || header.schoolNameEn;

  const examCenterName =
    locale === 'en'
      ? header.examCenterNameEn || header.examCenterNameBn
      : header.examCenterNameBn || header.examCenterNameEn;

  const examCenterDisplay = header.examCenterCode
    ? examCenterName
      ? `${header.examCenterCode} (${examCenterName})`
      : header.examCenterCode
    : null;

  const infoItems: Array<{ key: string; className?: string; node: React.ReactNode }> = [];

  if (schoolName) {
    infoItems.push({
      key: 'name',
      node: <span className="font-semibold text-slate-100 truncate max-w-[240px] sm:max-w-none">{schoolName}</span>,
    });
  }
  if (header.eiin) {
    infoItems.push({
      key: 'eiin',
      node: <span className="text-amber-400 font-mono font-bold whitespace-nowrap">EIIN: {header.eiin}</span>,
    });
  }
  if (examCenterDisplay) {
    infoItems.push({
      key: 'center',
      className: 'hidden md:inline-flex items-center',
      node: (
        <span className="text-sky-300 whitespace-nowrap">
          {locale === 'en' ? 'Exam Center' : t.institution.boardCodeLabel}: {examCenterDisplay}
        </span>
      ),
    });
  }
  if (header.establishedYear) {
    infoItems.push({
      key: 'est',
      className: 'hidden lg:inline-flex items-center',
      node: (
        <span className="text-emerald-400 font-semibold whitespace-nowrap">
          {locale === 'en' ? `Est. ${header.establishedYear}` : `${t.institution.estYearLabel}: ${header.establishedYear}`}
        </span>
      ),
    });
  }
  if (header.contactPhone) {
    infoItems.push({
      key: 'phone',
      className: 'hidden xl:inline-flex items-center',
      node: (
        <a
          href={`tel:${header.contactPhone.replace(/[^+\d]/g, '')}`}
          className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-300 transition-colors font-mono whitespace-nowrap"
        >
          <Phone className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{header.contactPhone}</span>
        </a>
      ),
    });
  }

  return (
    <div
      role="region"
      aria-label="Institutional Information, Language & Accessibility"
      className="bg-[#061326] text-slate-200 border-b border-white/10 text-xs py-1.5 px-3 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        {/* Left: Dynamic Institutional Credentials from Supabase */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] sm:text-xs min-w-0">
          {infoItems.map((item, idx) => (
            <React.Fragment key={item.key}>
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`text-slate-500 ${item.className || ''}`}
                >
                  ·
                </span>
              )}
              <span className={item.className}>{item.node}</span>
            </React.Fragment>
          ))}
        </div>

        {/* Right: Language Switcher + Accessibility Controls + Admission Link */}
        <div className="flex items-center gap-2 sm:gap-2.5 ml-auto shrink-0">
          {/* Language Switcher (Bangla <-> English | Bilingual) */}
          <div className="flex items-center gap-1.5 sm:gap-2 bg-white/10 border border-white/10 rounded-full px-2.5 py-0.5 text-xs shrink-0">
            <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                setLocale('bn');
                setDisplayMode('bn');
              }}
              className={`text-[11px] font-bold whitespace-nowrap transition-colors ${
                locale === 'bn' && displayMode !== 'en'
                  ? 'text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={locale === 'en'}
              aria-label={
                locale === 'bn'
                  ? 'Switch website content to English'
                  : 'ওয়েবসাইট বাংলায় পরিবর্তন করুন'
              }
              title={locale === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
              onClick={() => {
                const nextLocale = locale === 'bn' ? 'en' : 'bn';
                setLocale(nextLocale);
                setDisplayMode(nextLocale);
              }}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-white/20 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                locale === 'en' ? 'bg-sky-600' : 'bg-emerald-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out mt-[1px] ${
                  locale === 'en' ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                setLocale('en');
                setDisplayMode('en');
              }}
              className={`text-[11px] font-bold whitespace-nowrap transition-colors ${
                locale === 'en' ? 'text-sky-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              English
            </button>
            <span className="text-white/20" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setDisplayMode('bilingual')}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap transition-all ${
                displayMode === 'bilingual'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Show both Bangla & English (Bilingual mode)"
            >
              দ্বিভাষিক
            </button>
          </div>

          {/* Text Scaler */}
          <div
            className="hidden sm:flex items-center gap-1 bg-white/10 border border-white/10 rounded-md px-1.5 py-0.5 shrink-0"
            title={t.accessibility.textSizeLabel}
          >
            <Type className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setFontScale('normal')}
              aria-pressed={fontScale === 'normal'}
              className={`px-1.5 rounded text-[11px] transition-colors ${
                fontScale === 'normal'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontScale('large')}
              aria-pressed={fontScale === 'large'}
              className={`px-1.5 rounded text-[11px] transition-colors ${
                fontScale === 'large'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => setFontScale('xlarge')}
              aria-pressed={fontScale === 'xlarge'}
              className={`px-1.5 rounded text-[11px] transition-colors ${
                fontScale === 'xlarge'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              A++
            </button>
          </div>

          {/* Contrast Mode */}
          <button
            type="button"
            onClick={() => setContrast(contrast === 'normal' ? 'high' : 'normal')}
            aria-label={t.accessibility.contrastLabel}
            aria-pressed={contrast === 'high'}
            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 transition-colors shrink-0"
            title={t.accessibility.contrastLabel}
          >
            {contrast === 'normal' ? (
              <Moon className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-yellow-400" aria-hidden="true" />
            )}
          </button>

          {/* Direct Link to Online Admission Portal */}
          <Link
            href="/admission-portal"
            className="hidden md:inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-2.5 py-1 rounded-md text-[11px] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === 'en' ? 'Online Admission' : 'অনলাইন ভর্তি আবেদন'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
