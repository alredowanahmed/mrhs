'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n/context';
import { useHeaderData } from '@/lib/data/use-header-data';
import {
  Shield,
  Award,
  MapPin,
  Phone,
  Moon,
  Sun,
  Type,
  Globe,
  Building2,
} from 'lucide-react';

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

  const locationText =
    locale === 'en'
      ? header.addressEn || header.addressBn
      : header.addressBn || header.addressEn;

  const examCenterName =
    locale === 'en'
      ? header.examCenterNameEn || header.examCenterNameBn
      : header.examCenterNameBn || header.examCenterNameEn;

  const examCenterDisplay = header.examCenterCode
    ? examCenterName
      ? `${header.examCenterCode} (${examCenterName})`
      : header.examCenterCode
    : null;

  return (
    <div
      role="region"
      aria-label="Institutional Information, Language & Accessibility"
      className="bg-[#0F2C59] text-white text-xs py-1.5 px-3 sm:px-8 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
        {/* Left: Dynamic Institutional Identifiers from Supabase */}
        <div className="flex items-center gap-x-4 gap-y-1 min-w-0">
          {header.eiin && (
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-slate-200 whitespace-nowrap">
              <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span className="font-mono font-semibold tabular-nums">EIIN: {header.eiin}</span>
            </span>
          )}

          {examCenterDisplay && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-200 whitespace-nowrap">
              <Building2 className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'en' ? 'Center' : t.institution.boardCodeLabel}: {examCenterDisplay}
              </span>
            </span>
          )}

          {header.establishedYear && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-slate-200 whitespace-nowrap">
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'en'
                  ? `Est. ${header.establishedYear}`
                  : `${t.institution.estYearLabel}: ${header.establishedYear}`}
              </span>
            </span>
          )}

          {locationText && (
            <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-200 truncate max-w-[280px]">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{locationText}</span>
            </span>
          )}
        </div>

        {/* Right: Contact Phone (DB) + Language Switcher + Accessibility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 ml-auto shrink-0">
          {header.contactPhone && (
            <a
              href={`tel:${header.contactPhone.replace(/[^+\d]/g, '')}`}
              className="hidden sm:inline-flex items-center gap-1 text-slate-200 hover:text-white transition-colors font-mono whitespace-nowrap"
            >
              <Phone className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>{header.contactPhone}</span>
            </a>
          )}

          {/* Language Switcher */}
          <div className="flex items-center gap-1 sm:gap-1.5 bg-white/10 border border-white/15 rounded-full px-2 sm:px-2.5 py-0.5 text-xs shrink-0">
            <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                setLocale('bn');
                setDisplayMode('bn');
              }}
              className={`text-[11px] font-bold whitespace-nowrap transition-colors ${
                locale === 'bn' && displayMode !== 'en'
                  ? 'text-amber-300'
                  : 'text-slate-300 hover:text-white'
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
              onClick={() => {
                const nextLocale = locale === 'bn' ? 'en' : 'bn';
                setLocale(nextLocale);
                setDisplayMode(nextLocale);
              }}
              className={`relative inline-flex h-4 w-7 sm:w-8 shrink-0 cursor-pointer rounded-full border border-white/20 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                locale === 'en' ? 'bg-sky-500' : 'bg-emerald-500'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out mt-[1px] ${
                  locale === 'en' ? 'translate-x-3 sm:translate-x-4' : 'translate-x-0.5'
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
                locale === 'en' ? 'text-sky-300' : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <span className="hidden sm:inline text-white/20" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setDisplayMode('bilingual')}
              className={`hidden sm:inline px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap transition-all ${
                displayMode === 'bilingual'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              দ্বিভাষিক
            </button>
          </div>

          {/* Text Scaler */}
          <div
            className="hidden sm:flex items-center gap-1 bg-white/10 border border-white/15 rounded px-1.5 py-0.5 shrink-0"
            title={t.accessibility.textSizeLabel}
          >
            <Type className="w-3 h-3 text-slate-300 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setFontScale('normal')}
              aria-pressed={fontScale === 'normal'}
              className={`px-1 rounded text-[10px] transition-colors ${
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
              className={`px-1 rounded text-[10px] transition-colors ${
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
              className={`px-1 rounded text-[10px] transition-colors ${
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
            className="p-1 rounded bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition-colors shrink-0"
            title={t.accessibility.contrastLabel}
          >
            {contrast === 'normal' ? (
              <Moon className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-yellow-400" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
