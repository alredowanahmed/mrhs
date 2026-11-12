'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n/context';
import { 
  Menu, 
  X, 
  Shield, 
  ChevronRight, 
  GraduationCap, 
  BookOpen, 
  Landmark, 
  FileText, 
  Image as ImageIcon, 
  Download, 
  Phone,
  Search,
  ExternalLink
} from 'lucide-react';

export function Navbar() {
  const { t, tEn, displayMode, locale } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const pathname = usePathname();

  const navLinks = [
    { href: '/', labelBn: 'মূলপাতা', labelEn: 'Home' },
    { href: '/about', labelBn: 'পরিচিতি ও ইতিহাস', labelEn: 'About & History' },
    { href: '/academics', labelBn: 'একাডেমিক শাখা', labelEn: 'Academics' },
    { href: '/admission-portal', labelBn: 'ভর্তি আবেদন', labelEn: 'Apply for Admission', highlight: true },
    { href: '/facilities', labelBn: 'ক্যাম্পাস ও সুবিধা', labelEn: 'Facilities' },
    { href: '/teachers', labelBn: 'শিক্ষক মণ্ডলী', labelEn: 'Teachers' },
    { href: '/administration', labelBn: 'প্রশাসন ও পর্ষদ', labelEn: 'Administration' },
    { href: '/notices', labelBn: 'নোটিশ বোর্ড', labelEn: 'Noticeboard' },
    { href: '/gallery', labelBn: 'ফটোগ্যালারি ও ভিডিও', labelEn: 'Gallery' },
    { href: '/downloads', labelBn: 'ডাউনলোড কর্নার', labelEn: 'Downloads' },
    { href: '/contact', labelBn: 'যোগাযোগ', labelEn: 'Contact' },
  ];

  const getLabel = (link: typeof navLinks[0]) => {
    if (displayMode === 'bn') return link.labelBn;
    if (displayMode === 'en') return link.labelEn;
    // In bilingual mode, keep top navbar clean and based on active locale
    return locale === 'en' ? link.labelEn : link.labelBn;
  };

  const searchableItems = [
    { titleBn: 'অনলাইন ভর্তি আবেদন ফরম', titleEn: 'Online Admission Portal Form', category: 'ভর্তি / Admission', href: '/admission-portal', desc: 'ষষ্ঠ থেকে দশম শ্রেণীতে ভর্তির আবেদন ও ট্র্যাকিং' },
    { titleBn: 'নোটিশ বোর্ড ও দাপ্তরিক সার্কুলার', titleEn: 'Notice Board & Official Circulars', category: 'নোটিশ / Notices', href: '/notices', desc: 'পরীক্ষা, সরকারি ছুটি ও প্রশাসনিক নোটিশ' },
    { titleBn: 'পরিচিতি ও ঐতিহাসিক পটভূমি (স্থাপিত ১৯৩৭)', titleEn: 'About & Institutional History (Est. 1937)', category: 'পরিচিতি / About', href: '/about', desc: '৮ দশকের ঐতিহ্য ও বিদ্যাপীঠের পটভূমি' },
    { titleBn: 'একাডেমিক শাখা, সিলেবাস ও মূল্যায়ন', titleEn: 'Academic Curriculum & Evaluation', category: 'শিক্ষা / Academics', href: '/academics', desc: 'বিজ্ঞান, মানবিক, ব্যবসায় শিক্ষা ও পরীক্ষা পদ্ধতি' },
    { titleBn: 'ফটোগ্যালারি ও ক্যাম্পাস ভিডিও', titleEn: 'Photo Gallery & Campus Video', category: 'মিডিয়া / Media', href: '/gallery', desc: 'প্রমাণিত ক্যাম্পাস চিত্র ও জাতীয় দিবস' },
    { titleBn: 'ক্যাম্পাস ও আধুনিক সুবিধাসমূহ', titleEn: 'Campus Facilities & Laboratories', category: 'সুবিধা / Facilities', href: '/facilities', desc: 'মাল্টিমিডিয়া ক্লাসরুম, বিজ্ঞান ল্যাব ও খেলার মাঠ' },
    { titleBn: 'ডাউনলোড কর্নার ও সিলেবাস', titleEn: 'Download Corner & Forms', category: 'ডাউনলোড / Downloads', href: '/downloads', desc: 'সিলেবাস, রুটিন, ফরম ও বইয়ের তালিকা' },
    { titleBn: 'ম্যানেজিং কমিটি ও শিক্ষক পরিষদ', titleEn: 'Administration & Teachers Council', category: 'প্রশাসন / Administration', href: '/administration', desc: 'বিদ্যালয় পরিচালনা পর্ষদ ও শিক্ষকবৃন্দ' },
    { titleBn: 'বিদ্যালয় যোগাযোগ ও অবস্থান মানচিত্র', titleEn: 'School Contact & Google Maps Location', category: 'যোগাযোগ / Contact', href: '/contact', desc: 'মদনপুর, বন্দর, নারায়ণগঞ্জ (মোবাইল: ০১৮৫৫-৯০৮২০১)' },
    { titleBn: 'প্রশাসনিক পোর্টাল লগইন', titleEn: 'Administrative Portal Login', category: 'নিরাপত্তা / Admin', href: '/admin', desc: 'অনুমোদিত স্টাফ ও কনটেন্ট ম্যানেজমেন্ট' },
  ];

  const filteredItems = searchQuery.trim() === ''
    ? searchableItems.slice(0, 6)
    : searchableItems.filter(item => 
        item.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <header className="sticky top-0 z-50 bg-[#07162C]/92 backdrop-blur-xl text-white shadow-xl border-b border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[5rem] h-20 flex items-center justify-between gap-2 md:gap-4 w-full">
        
        {/* Brand: Authentic Clean Transparent Crest & Bilingual University Title with Search Cue */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
          <Link 
            href="/" 
            className="flex items-center gap-2 sm:gap-3 group rounded-xl p-1 sm:p-1.5 transition-colors duration-200 hover:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-amber-400 select-none min-w-0"
          >
            {/* Pure Clean School Crest - No box artifact or white background */}
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 flex-shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt="Madanpur Rahmania High School Crest"
                width={56}
                height={56}
                priority
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)] transition-transform duration-300"
              />
            </div>
            {/* Institution Typography Hierarchy */}
            <div className="flex flex-col min-w-0 justify-center">
              <span className="font-extrabold text-sm sm:text-base lg:text-lg tracking-tight text-white group-hover:text-amber-300 transition-colors duration-200 leading-tight truncate drop-shadow-sm">
                মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
              </span>
              <span className="text-[10px] sm:text-xs text-slate-200 tracking-wide font-sans group-hover:text-slate-100 transition-colors leading-tight truncate mt-0.5">
                Madanpur Rahmania High School
              </span>
              <div className="hidden xs:flex sm:flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-amber-300/90 font-medium mt-1 whitespace-nowrap">
                <span>স্থাপিত: ১৯৩৭ ইং (Est. 1937)</span>
                <span className="text-white/40">·</span>
                <span className="font-mono bg-white/10 px-1.5 py-0.5 rounded text-amber-300 font-bold border border-white/10 text-[9px] sm:text-[10px]">EIIN: 112380</span>
              </div>
            </div>
          </Link>

          {/* Magnifying glass search visual cue button next to school logo link */}
          <button
            onClick={() => setIsSearchOpen(true)}
            title={locale === 'bn' ? 'ওয়েবসাইটে অনুসন্ধান করুন (Site Search)' : 'Search the website'}
            aria-label={locale === 'bn' ? 'ওয়েবসাইটে অনুসন্ধান করুন' : 'Search site'}
            className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-sky-300 hover:text-white transition-all border border-white/10 hover:border-sky-400/50 shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-400 group flex items-center justify-center shrink-0 ml-0.5"
          >
            <Search className="w-4 h-4 text-sky-300 group-hover:text-amber-300 transition-colors" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main Navigation" className="hidden xl:flex items-center gap-1 shrink-0">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  link.highlight
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow hover:from-emerald-500 hover:to-teal-500'
                    : isActive
                    ? 'bg-white/20 text-white font-bold ring-1 ring-white/30'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {getLabel(link)}
              </Link>
            );
          })}
        </nav>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-amber-300 shrink-0"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>অ্যাডমিন পোর্টাল</span>
          </Link>

          {/* Mobile Hamburger */}
          <button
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
        <div className="xl:hidden bg-[#07162C] border-t border-white/10 px-4 pt-3 pb-6 space-y-1 shadow-2xl max-h-[85vh] overflow-y-auto">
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
                    ? 'bg-white/20 text-white'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{getLabel(link)}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>
            );
          })}

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            <Link
              href="/admission-portal"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-4 py-2.5 rounded-lg text-xs shadow-md"
            >
              <GraduationCap className="w-4 h-4" />
              <span>অনলাইন ভর্তি আবেদন ফরম</span>
            </Link>

            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-lg text-xs shadow-md"
            >
              <Shield className="w-4 h-4" />
              <span>প্রশাসনিক ম্যানেজমেন্ট পোর্টাল (Admin)</span>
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
            {/* Search Input Bar */}
            <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-white/5">
              <Search className="w-5 h-5 text-amber-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={locale === 'bn' ? 'কী খুঁজতে চান? (যেমন: ভর্তি, নোটিশ, ইতিহাস, যোগাযোগ)...' : 'Search notices, admission, history, contacts...'}
                className="w-full bg-transparent text-white placeholder-slate-400 text-sm sm:text-base focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsSearchOpen(false)}
                className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-mono text-slate-300"
              >
                ESC
              </button>
            </div>

            {/* Quick Filter Categories */}
            <div className="px-4 py-2 bg-white/5 border-b border-white/10 flex items-center gap-2 overflow-x-auto text-[11px] text-slate-300">
              <span className="text-slate-400">দ্রুত খুঁজুন:</span>
              {['ভর্তি', 'নোটিশ', 'ইতিহাস', 'সিলেবাস', 'যোগাযোগ'].map((term) => (
                <button
                  key={term}
                  onClick={() => setSearchQuery(term)}
                  className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-sky-500/30 text-sky-200 transition-colors"
                >
                  #{term}
                </button>
              ))}
            </div>

            {/* Results List */}
            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1 divide-y divide-white/5">
              {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-sm">
                  <p>কোনো তথ্য পাওয়া যায়নি &apos;{searchQuery}&apos;</p>
                  <p className="text-xs text-slate-500 mt-1">অন্য কোনো কি-ওয়ার্ড দিয়ে চেষ্টা করুন</p>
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
                          {locale === 'bn' ? item.titleBn : item.titleEn}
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

            {/* Modal Footer */}
            <div className="p-3 bg-white/5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
              <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় ডিজিটাল ডিরেক্টরি</span>
              <span>EIIN: 112380</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
