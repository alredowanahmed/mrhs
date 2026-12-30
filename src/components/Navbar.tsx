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
  UserCheck,
  QrCode,
} from 'lucide-react';

export function Navbar() {
  const {
    t,
    tEn,
    displayMode,
    setDisplayMode,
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
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const pathname = usePathname();

  const DEFAULT_LOGO_SRC = 'https://l.top4top.io/p_3962opewn1.png';
  const resolvedLogoSrc =
    header.logoUrl && header.logoUrl !== failedLogoUrl ? header.logoUrl : DEFAULT_LOGO_SRC;

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  const navLinks: Array<{
    href: string;
    key?: keyof typeof t.nav;
    labelBn?: string;
    labelEn?: string;
    accent?: 'blue' | 'sky';
  }> = [
    { href: '/', key: 'home' },
    { href: '/about', key: 'about' },
    { href: '/academics', key: 'academics' },
    { href: '/results', labelBn: 'ফলাফল', labelEn: 'Results', accent: 'blue' },
    { href: '/admission-portal', key: 'admissions' },
    { href: '/fees', labelBn: 'ফি তালিকা', labelEn: 'Fees' },
    { href: '/facilities', key: 'facilities' },
    { href: '/administration', key: 'administration' },
    { href: '/teachers', key: 'teachers', accent: 'blue' },
    { href: '/notices', key: 'notices', accent: 'sky' },
    { href: '/gallery', key: 'gallery' },
    { href: '/downloads', key: 'downloads' },
    { href: '/contact', key: 'contact' },
  ];

  const getLabel = (key: keyof typeof t.nav) => {
    if (displayMode === 'en') return tEn.nav[key];
    return t.nav[key];
  };

  const getNavItemLabel = (item: (typeof navLinks)[number]) => {
    if (item.key) return getLabel(item.key);
    return displayMode === 'en' ? item.labelEn || '' : item.labelBn || '';
  };

  const isEnglishUI = locale === 'en' || displayMode === 'en';

  const schoolName = isEnglishUI
    ? header.schoolNameEn || header.schoolNameBn || tEn.institution.name
    : header.schoolNameBn || header.schoolNameEn || t.institution.name;

  const secondaryName =
    displayMode === 'bilingual'
      ? isEnglishUI
        ? header.schoolNameBn || t.institution.name
        : header.schoolNameEn || tEn.institution.name
      : isEnglishUI
      ? header.schoolNameBn && header.schoolNameBn !== schoolName
        ? header.schoolNameBn
        : header.addressEn || header.addressBn || tEn.institution.subname
      : header.schoolNameEn && header.schoolNameEn !== schoolName
      ? header.schoolNameEn
      : header.addressBn || header.addressEn || t.institution.subname;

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
      title: locale === 'en' ? 'Fee Structure & Tuition' : 'ভর্তি ও বেতন কাঠামো (ফি তালিকা)',
      category: locale === 'en' ? 'Fees' : 'ফি',
      href: '/fees',
      desc:
        locale === 'en'
          ? 'Published admission fee, monthly tuition, and exam fee chart'
          : 'প্রকাশিত আবেদন ফি, মাসিক বেতন ও অন্যান্য নির্ধারিত ফি তালিকা',
    },
    {
      title: locale === 'en' ? 'Careers & Recruitment' : 'ক্যারিয়ার ও নিয়োগ বিজ্ঞপ্তি',
      category: locale === 'en' ? 'Career' : 'নিয়োগ',
      href: '/career',
      desc:
        locale === 'en'
          ? 'Official teacher and staff recruitment circulars'
          : 'শিক্ষক ও কর্মচারী নিয়োগ সংক্রান্ত সরকারি বিজ্ঞপ্তিসমূহ',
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
      desc:
        [
          locale === 'en' ? header.addressEn || header.addressBn : header.addressBn || header.addressEn,
          header.contactPhone,
          header.contactEmail,
        ]
          .filter(Boolean)
          .join(' · ') ||
        (locale === 'en' ? 'Campus address & inquiry form' : 'যোগাযোগ ফরম ও অবস্থান মানচিত্র'),
    },
    {
      title: locale === 'en' ? 'Student, Guardian & Teacher Portal' : 'শিক্ষার্থী, অভিভাবক ও শিক্ষক পোর্টাল',
      category: locale === 'en' ? 'Portal' : 'পোর্টাল',
      href: '/portal/login',
      desc:
        locale === 'en'
          ? 'Sign in for results, attendance, fees, homework & marksheets'
          : 'ফলাফল, উপস্থিতি, ফি পেমেন্ট, হোমওয়ার্ক ও ডিজিটাল মার্কশিট লগইন',
    },
    {
      title: locale === 'en' ? 'Exam Results Search' : 'পরীক্ষার ফলাফল অনুসন্ধান',
      category: locale === 'en' ? 'Results' : 'ফলাফল',
      href: '/results',
      desc:
        locale === 'en'
          ? 'Search approved & published exam results and print official marksheets'
          : 'প্রকাশিত পরীক্ষার ফলাফল অনুসন্ধান ও অফিসিয়াল মার্কশিট প্রিন্ট করুন',
    },
    {
      title: locale === 'en' ? 'Verify Student ID / Certificate' : 'আইডি কার্ড ও সনদ যাচাই (QR)',
      category: locale === 'en' ? 'Verify' : 'যাচাই',
      href: '/verify',
      desc:
        locale === 'en'
          ? 'Instant QR verification for official student ID cards and certificates'
          : 'শিক্ষার্থী আইডি কার্ড ও সনদপত্রের সত্যতা তাৎক্ষণিক যাচাই করুন',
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
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
      {/* Main Branding Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3.5 group min-w-0">
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex-shrink-0 flex items-center justify-center">
            <Image
              src={resolvedLogoSrc}
              alt={schoolName || 'Madanpur Rahmania High School Emblem'}
              fill
              sizes="(max-width: 640px) 48px, 64px"
              referrerPolicy="no-referrer"
              onError={() => {
                if (header.logoUrl && resolvedLogoSrc === header.logoUrl) {
                  setFailedLogoUrl(header.logoUrl);
                }
              }}
              className="object-contain transition-transform duration-200 group-hover:scale-105"
              priority
            />
          </div>

          <div className="min-w-0">
            {schoolName && (
              <h1 className="text-base sm:text-xl md:text-2xl font-bold text-[#0F2C59] tracking-tight group-hover:text-blue-800 transition-colors truncate">
                {schoolName}
              </h1>
            )}
            {secondaryName && (
              <p className="text-xs sm:text-sm text-slate-500 font-medium italic truncate">
                {secondaryName}
              </p>
            )}
          </div>
        </Link>

        {/* Desktop Quick Action Buttons + Search + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            title={locale === 'en' ? 'Search the website' : 'ওয়েবসাইটে অনুসন্ধান করুন'}
            aria-label={locale === 'en' ? 'Search site' : 'ওয়েবসাইটে অনুসন্ধান করুন'}
            className="p-2 rounded-md bg-slate-100 hover:bg-slate-200 text-[#0F2C59] transition-colors border border-slate-200"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/notices"
              className="hidden lg:inline-flex px-3 py-1.5 text-xs font-semibold rounded-lg text-[#0F2C59] hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {getLabel('notices')}
            </Link>
            <Link
              href="/admission-portal"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              {getLabel('admissions')}
            </Link>
            <Link
              href="/portal/login"
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0F2C59] border border-sky-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
              <span>{locale === 'en' ? 'Portal Login' : 'পোর্টাল লগইন'}</span>
            </Link>
            <Link
              href="/contact"
              className="hidden xl:inline-flex px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {getLabel('contact')}
            </Link>
            <Link
              href="/admin"
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F2C59] border border-slate-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>{getLabel('adminPortal')}</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-md text-[#0F2C59] hover:bg-slate-100 border border-slate-200"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Global Navigation Bar (Desktop & Tablet) */}
      <nav
        aria-label="Main Navigation"
        className="hidden md:block bg-slate-50 border-t border-slate-200 px-4 sm:px-8 overflow-x-auto"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-1 sm:gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap py-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0F2C59] text-white font-bold'
                    : link.accent === 'blue'
                    ? 'hover:bg-slate-200/80 font-bold text-blue-900'
                    : link.accent === 'sky'
                    ? 'hover:bg-slate-200/80 font-bold text-sky-800'
                    : 'hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                {getNavItemLabel(link)}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-50 border-t border-slate-200 px-4 pt-3 pb-6 space-y-1.5 shadow-xl max-h-[80vh] overflow-y-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#0F2C59] text-white font-bold'
                    : 'bg-white text-slate-800 hover:bg-slate-200 border border-slate-200/80'
                }`}
              >
                <span>{getNavItemLabel(link)}</span>
                <ChevronRight
                  className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
              </Link>
            );
          })}

          {/* Mobile Accessibility Quick Controls */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 sm:hidden">
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
              <Type className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              {(['normal', 'large', 'xlarge'] as const).map((scale, idx) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setFontScale(scale)}
                  className={`px-1.5 py-0.5 rounded text-[11px] ${
                    fontScale === scale
                      ? 'bg-[#0F2C59] text-white font-bold'
                      : 'text-slate-700'
                  }`}
                >
                  {idx === 0 ? 'A' : idx === 1 ? 'A+' : 'A++'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDisplayMode(displayMode === 'bilingual' ? locale : 'bilingual')}
              className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                displayMode === 'bilingual'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              দ্বিভাষিক
            </button>
            <button
              type="button"
              onClick={() => setContrast(contrast === 'normal' ? 'high' : 'normal')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] text-slate-700"
            >
              {contrast === 'normal' ? (
                <Moon className="w-3.5 h-3.5 text-[#0F2C59]" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              )}
              <span>{t.accessibility.contrastLabel}</span>
            </button>
          </div>

          {(header.contactPhone || header.contactEmail) && (
            <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-3 text-[11px] text-slate-600">
              {header.contactPhone && (
                <a
                  href={`tel:${header.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 font-mono text-[#0F2C59] font-semibold"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>{header.contactPhone}</span>
                </a>
              )}
              {header.contactEmail && (
                <a
                  href={`mailto:${header.contactEmail}`}
                  className="inline-flex items-center gap-1.5 font-mono text-sky-800"
                >
                  <Mail className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                  <span>{header.contactEmail}</span>
                </a>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            <Link
              href="/admission-portal"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-lg text-xs shadow-xs"
            >
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>{getLabel('admissions')}</span>
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/portal/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1.5 bg-white text-[#0F2C59] border border-slate-300 font-bold px-3 py-2.5 rounded-lg text-xs shadow-xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                <span>{locale === 'en' ? 'Portal Login' : 'পোর্টাল লগইন'}</span>
              </Link>
              <Link
                href="/verify"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1.5 bg-white text-[#0F2C59] border border-slate-300 font-bold px-3 py-2.5 rounded-lg text-xs shadow-xs"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>{locale === 'en' ? 'Verify ID' : 'আইডি যাচাই'}</span>
              </Link>
            </div>
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-[#0F2C59] text-white font-bold px-4 py-2.5 rounded-lg text-xs shadow-xs"
            >
              <Shield className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>{getLabel('adminPortal')}</span>
            </Link>
          </div>
        </div>
      )}

      {/* Site-wide Search Dialog Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-20 px-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in"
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
