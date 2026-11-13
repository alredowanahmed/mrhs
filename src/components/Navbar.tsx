'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import { useHeaderData } from '@/lib/data/use-header-data';
import {
  Menu,
  X,
  Shield,
  ChevronRight,
  GraduationCap,
  Search,
  Phone,
  Mail,
  Type,
  Moon,
  Sun,
} from 'lucide-react';

export function Navbar() {
  const {
    t,
    tEn,
    displayMode,
    locale,
    fontScale,
    setFontScale,
    contrast,
    setContrast,
  } = useI18n();
  const header = useHeaderData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const pathname = usePathname();

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  const navLinks = [
    { href: '/', key: 'home' as const },
    { href: '/about', key: 'about' as const },
    { href: '/academics', key: 'academics' as const },
    { href: '/admission-portal', key: 'admissions' as const, highlight: true },
    { href: '/facilities', key: 'facilities' as const },
    { href: '/teachers', key: 'teachers' as const },
    { href: '/administration', key: 'administration' as const },
    { href: '/notices', key: 'notices' as const },
    { href: '/gallery', key: 'gallery' as const },
    { href: '/downloads', key: 'downloads' as const },
    { href: '/contact', key: 'contact' as const },
  ];

  const getLabel = (key: keyof typeof t.nav) => {
    if (displayMode === 'en') return tEn.nav[key];
    return t.nav[key];
  };

  const schoolName =
    locale === 'en'
      ? header.schoolNameEn || header.schoolNameBn
      : header.schoolNameBn || header.schoolNameEn;

  const searchableItems = [
    {
      title: getLabel('admissions'),
      category: t.nav.admissions,
      href: '/admission-portal',
      desc:
        locale === 'en'
          ? 'Online student admission form and application tracking'
          : 'ষষ্ঠ থেকে দশম শ্রেণিতে ভর্তির আবেদন ও ট্র্যাকিং',
    },
    {
      title: getLabel('notices'),
      category: t.nav.notices,
      href: '/notices',
      desc:
        locale === 'en'
          ? 'Examination schedules, official circulars, and announcements'
          : 'পরীক্ষা, সরকারি ছুটি ও প্রশাসনিক নোটিশ',
    },
    {
      title: getLabel('about'),
      category: t.nav.about,
      href: '/about',
      desc:
        locale === 'en'
          ? 'Institutional history, heritage, mission, and vision'
          : 'ঐতিহ্য, প্রতিষ্ঠার ইতিহাস ও প্রাতিষ্ঠানিক পরিচিতি',
    },
    {
      title: getLabel('academics'),
      category: t.nav.academics,
      href: '/academics',
      desc:
        locale === 'en'
          ? 'Secondary curriculum, streams, and evaluation system'
          : 'বিজ্ঞান, মানবিক, ব্যবসায় শিক্ষা ও মূল্যায়ন পদ্ধতি',
    },
    {
      title: getLabel('teachers'),
      category: t.nav.teachers,
      href: '/teachers',
      desc:
        locale === 'en'
          ? 'Faculty profiles, qualifications, and departments'
          : 'শিক্ষক ও কর্মকর্তাবৃন্দের প্রোফাইল ও বিভাগসমূহ',
    },
    {
      title: getLabel('gallery'),
      category: t.nav.gallery,
      href: '/gallery',
      desc:
        locale === 'en'
          ? 'Verified campus photography and institutional media'
          : 'অনুমোদিত ক্যাম্পাস চিত্র ও জাতীয় দিবস উদযাপন',
    },
    {
      title: getLabel('facilities'),
      category: t.nav.facilities,
      href: '/facilities',
      desc:
        locale === 'en'
          ? 'Science labs, ICT lab, library, and campus grounds'
          : 'মাল্টিমিডিয়া ক্লাসরুম, বিজ্ঞান ল্যাব ও খেলার মাঠ',
    },
    {
      title: getLabel('downloads'),
      category: t.nav.downloads,
      href: '/downloads',
      desc:
        locale === 'en'
          ? 'Syllabi, exam routines, and official forms'
          : 'সিলেবাস, রুটিন, ফরম ও প্রয়োজনীয় নথি',
    },
    {
      title: getLabel('administration'),
      category: t.nav.administration,
      href: '/administration',
      desc:
        locale === 'en'
          ? 'Managing committee and administrative governance'
          : 'বিদ্যালয় পরিচালনা পর্ষদ ও প্রশাসন',
    },
    {
      title: getLabel('contact'),
      category: t.nav.contact,
      href: '/contact',
      desc: [
        locale === 'en' ? header.addressEn || header.addressBn : header.addressBn || header.addressEn,
        header.contactPhone,
        header.contactEmail,
      ]
        .filter(Boolean)
        .join(' · ') || (locale === 'en' ? 'Campus address & inquiry form' : 'যোগাযোগ ফরম ও অবস্থান মানচিত্র'),
    },
    {
      title: getLabel('adminPortal'),
      category: 'CMS',
      href: '/admin',
      desc:
        locale === 'en'
          ? 'Authorized staff & content management portal'
          : 'অনুমোদিত স্টাফ ও কনটেন্ট ম্যানেজমেন্ট',
    },
  ];

  const filteredItems =
    searchQuery.trim() === ''
      ? searchableItems.slice(0, 6)
      : searchableItems.filter(
          (item) =>
            item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.category.toLowerCase().includes(searchQuery.toLowerCase())
        );

  return (
    <header className="sticky top-0 z-50 bg-[#0A1D38]/95 backdrop-blur-xl text-white shadow-xl border-b border-white/10 transition-colors">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 h-16 flex items-center justify-between gap-2 lg:gap-3 w-full">
        {/* Left: Clean School Crest Logo + Mobile School Name + Search Trigger */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <Link
            href="/"
            aria-label={schoolName || t.nav.home}
            className="flex items-center gap-2.5 group rounded-xl p-1 transition-colors duration-200 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-amber-400 select-none shrink-0 min-w-0"
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 flex-shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              {header.logoUrl ? (
                <Image
                  src={header.logoUrl}
                  alt={schoolName || 'Institutional Crest'}
                  width={44}
                  height={44}
                  priority
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain filter drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <GraduationCap className="w-5 h-5" aria-hidden="true" />
                </div>
              )}
            </div>

            {/* Compact mobile/tablet brand name only on < xl so desktop nav has clean zero-collision space */}
            {(schoolName || header.eiin) && (
              <div className="xl:hidden flex flex-col min-w-0 max-w-[175px] sm:max-w-[260px]">
                {schoolName && (
                  <span className="font-bold text-xs sm:text-sm text-white group-hover:text-amber-300 transition-colors truncate leading-tight">
                    {schoolName}
                  </span>
                )}
                {header.eiin && (
                  <span className="text-[10px] font-mono text-amber-300 font-semibold truncate">
                    EIIN: {header.eiin}
                  </span>
                )}
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            title={locale === 'en' ? 'Search the website' : 'ওয়েবসাইটে অনুসন্ধান করুন'}
            aria-label={locale === 'en' ? 'Search site' : 'ওয়েবসাইটে অনুসন্ধান করুন'}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-300 hover:text-amber-300 transition-all border border-white/10 hover:border-sky-400/50 focus:outline-none focus:ring-2 focus:ring-sky-400 flex items-center justify-center shrink-0"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Center: Desktop Main Navigation Links (Connected to i18n dictionary) */}
        <nav
          aria-label="Main Navigation"
          className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-0.5 2xl:gap-1"
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap px-2 2xl:px-2.5 py-1.5 rounded-lg text-[11.5px] 2xl:text-xs font-semibold transition-all duration-200 ${
                  link.highlight
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-sm hover:from-emerald-500 hover:to-teal-500'
                    : isActive
                    ? 'bg-white/15 text-amber-300 font-bold ring-1 ring-white/25'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {getLabel(link.key)}
              </Link>
            );
          })}
        </nav>

        {/* Right: Admin Portal Button & Mobile Hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-amber-300 whitespace-nowrap shrink-0"
          >
            <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{getLabel('adminPortal')}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-sky-400 shrink-0"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#07162C] border-t border-white/10 px-4 pt-3 pb-6 space-y-1.5 shadow-2xl max-h-[82vh] overflow-y-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  link.highlight
                    ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40'
                    : isActive
                    ? 'bg-white/20 text-amber-300 font-bold'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{getLabel(link.key)}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </Link>
            );
          })}

          {/* Mobile Accessibility Quick Controls */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 sm:hidden">
            <div className="flex items-center gap-1 bg-white/10 border border-white/10 rounded-md px-2 py-1">
              <Type className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
              {(['normal', 'large', 'xlarge'] as const).map((scale, idx) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setFontScale(scale)}
                  className={`px-1.5 py-0.5 rounded text-[11px] ${
                    fontScale === scale
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-200'
                  }`}
                >
                  {idx === 0 ? 'A' : idx === 1 ? 'A+' : 'A++'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setContrast(contrast === 'normal' ? 'high' : 'normal')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/10 text-[11px] text-slate-200"
            >
              {contrast === 'normal' ? (
                <Moon className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-yellow-400" aria-hidden="true" />
              )}
              <span>{t.accessibility.contrastLabel}</span>
            </button>
          </div>

          {/* Mobile DB Contact Strip (only when DB has phone/email) */}
          {(header.contactPhone || header.contactEmail) && (
            <div className="pt-2 border-t border-white/10 flex flex-wrap gap-3 text-[11px] text-slate-300">
              {header.contactPhone && (
                <a
                  href={`tel:${header.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 hover:text-amber-300 font-mono"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{header.contactPhone}</span>
                </a>
              )}
              {header.contactEmail && (
                <a
                  href={`mailto:${header.contactEmail}`}
                  className="inline-flex items-center gap-1.5 hover:text-sky-300 font-mono"
                >
                  <Mail className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span>{header.contactEmail}</span>
                </a>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            <Link
              href="/admission-portal"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-4 py-2.5 rounded-lg text-xs shadow-md"
            >
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>{getLabel('admissions')}</span>
            </Link>

            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-lg text-xs shadow-md"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>{getLabel('adminPortal')}</span>
            </Link>
          </div>
        </div>
      )}

      {/* Site-wide Search Dialog Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#0A1F3E] rounded-2xl border border-white/20 shadow-2xl overflow-hidden text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-white/5">
              <Search className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === 'en'
                    ? 'Search notices, admissions, teachers, downloads...'
                    : 'কী খুঁজতে চান? (যেমন: ভর্তি, নোটিশ, শিক্ষক, যোগাযোগ)...'
                }
                className="w-full bg-transparent text-white placeholder-slate-400 text-sm sm:text-base focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded text-slate-400 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-mono text-slate-300"
              >
                ESC
              </button>
            </div>

            <div className="px-4 py-2 bg-white/5 border-b border-white/10 flex items-center gap-2 overflow-x-auto text-[11px] text-slate-300">
              <span className="text-slate-400 shrink-0">
                {locale === 'en' ? 'Quick filter:' : 'দ্রুত খুঁজুন:'}
              </span>
              {(locale === 'en'
                ? ['Admission', 'Notices', 'Teachers', 'Syllabus', 'Contact']
                : ['ভর্তি', 'নোটিশ', 'শিক্ষক', 'সিলেবাস', 'যোগাযোগ']
              ).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setSearchQuery(term)}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-sky-500/30 text-sky-200 transition-colors whitespace-nowrap"
                >
                  #{term}
                </button>
              ))}
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1 divide-y divide-white/5">
              {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-sm">
                  <p>
                    {locale === 'en'
                      ? `No results found for '${searchQuery}'`
                      : `কোনো তথ্য পাওয়া যায়নি '${searchQuery}'`}
                  </p>
                </div>
              ) : (
                filteredItems.map((item, idx) => (
                  <Link
                    key={idx}
                    href={item.href}
                    onClick={() => {
                      setIsSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-white/10 transition-colors group"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
                          {item.title}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-transform group-hover:translate-x-1 shrink-0" />
                  </Link>
                ))
              )}
            </div>

            {(schoolName || header.eiin) && (
              <div className="p-3 bg-white/5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                <span>{schoolName || ''}</span>
                {header.eiin && <span className="font-mono">EIIN: {header.eiin}</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
