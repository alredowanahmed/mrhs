'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { dictionaries, type Language, type SchoolDictionary } from './dictionaries';

export type DisplayMode = 'bilingual' | 'bn' | 'en';

interface I18nContextType {
  locale: Language;
  setLocale: (lang: Language) => void;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => void;
  t: SchoolDictionary;
  tEn: SchoolDictionary;
  contrast: 'normal' | 'high';
  setContrast: (mode: 'normal' | 'high') => void;
  fontScale: 'normal' | 'large' | 'xlarge';
  setFontScale: (scale: 'normal' | 'large' | 'xlarge') => void;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Language>('bn');
  const [displayMode, setDisplayModeState] = useState<DisplayMode>('bilingual');
  const [contrast, setContrastState] = useState<'normal' | 'high'>('normal');
  const [fontScale, setFontScaleState] = useState<'normal' | 'large' | 'xlarge'>('normal');

  useEffect(() => {
    const timer = setTimeout(() => {
      const savedLocale = localStorage.getItem('mrhs_locale') as Language;
      if (savedLocale === 'bn' || savedLocale === 'en') {
        setLocaleState(savedLocale);
      }

      const savedMode = localStorage.getItem('mrhs_display_mode') as DisplayMode;
      if (savedMode === 'bilingual' || savedMode === 'bn' || savedMode === 'en') {
        setDisplayModeState(savedMode);
      }

      const savedContrast = localStorage.getItem('mrhs_contrast') as 'normal' | 'high';
      if (savedContrast === 'normal' || savedContrast === 'high') {
        setContrastState(savedContrast);
      }

      const savedScale = localStorage.getItem('mrhs_scale') as 'normal' | 'large' | 'xlarge';
      if (savedScale === 'normal' || savedScale === 'large' || savedScale === 'xlarge') {
        setFontScaleState(savedScale);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const setLocale = (lang: Language) => {
    setLocaleState(lang);
    localStorage.setItem('mrhs_locale', lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  };

  const setDisplayMode = (mode: DisplayMode) => {
    setDisplayModeState(mode);
    localStorage.setItem('mrhs_display_mode', mode);
  };

  const setContrast = (mode: 'normal' | 'high') => {
    setContrastState(mode);
    localStorage.setItem('mrhs_contrast', mode);
  };

  const setFontScale = (scale: 'normal' | 'large' | 'xlarge') => {
    setFontScaleState(scale);
    localStorage.setItem('mrhs_scale', scale);
  };

  const t = dictionaries[locale];
  const tEn = dictionaries['en'];

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        displayMode,
        setDisplayMode,
        t,
        tEn,
        contrast,
        setContrast,
        fontScale,
        setFontScale,
      }}
    >
      <div
        className={`min-h-screen transition-colors duration-200 ${
          contrast === 'high' ? 'contrast-high bg-black text-white' : 'bg-slate-50 text-slate-900'
        } ${
          fontScale === 'large' ? 'text-lg' : fontScale === 'xlarge' ? 'text-xl' : 'text-base'
        }`}
      >
        {children}
      </div>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
