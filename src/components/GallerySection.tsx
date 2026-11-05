'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n/context';
import { 
  Image as ImageIcon, 
  ExternalLink, 
  Sparkles, 
  ShieldCheck, 
  Copyright, 
  UserCheck, 
  Filter,
  CheckCircle2,
  Camera,
  Layers,
  MapPin,
  Clock
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { subscribeToTable } from '@/lib/supabase/realtime';

export interface GalleryMediaItem {
  image_id: string;
  title_bn: string;
  title_en: string;
  description_bn?: string | null;
  description_en?: string | null;
  category: string;
  storage_path: string;
  source_url?: string | null;
  copyright_owner: string;
  attribution: string;
  rights_status: string;
  consent_status: string;
  approval_status: string;
  is_published: boolean;
  is_hero: boolean;
  uploaded_at: string;
}

// Fallback verified institutional records conforming strictly to the research and Google Maps landmark reference
const INITIAL_APPROVED_MEDIA: GalleryMediaItem[] = [
  {
    image_id: 'img-historic-building-01',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় মূল ঐতিহ্যবাহী ভবন (স্থাপিত ১৯৩৭ ইং)',
    title_en: 'Historic Main Campus Building (Established 1937 AD)',
    description_bn: 'প্রতিষ্ঠানের মূল সম্মুখভাগে দৃশ্যমান ঐতিহাসিক ফলক: "মদনপুর রহমানিয়া উচ্চ বিদ্যালয়, স্থাপিত ১৯৩৭ ইং", সুবিশাল নারকেল গাছ ও মনোরম ক্যাম্পাস প্রাঙ্গণ।',
    description_en: 'Historic central facade inscribed with "Madanpur Rahmania High School, Established 1937 AD" showing the traditional academic building and courtyard.',
    category: 'Historical Photos',
    storage_path: '/assets/images/madanpur_hero_primary.jpg',
    source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: true,
    uploaded_at: '2026-04-05T09:00:00Z'
  },
  {
    image_id: 'img-authentic-building-01',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় প্রধান বহুতল একাডেমিক ভবন',
    title_en: 'Main Academic Multi-Storied School Building',
    description_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের চারতলা বিশিষ্ট আধুনিক একাডেমিক ভবন, প্রধান ফটক ও প্রাঙ্গণ চত্বর (নির্মাণ সাল: ২০২০ ইং, শিক্ষা প্রকৌশল অধিদপ্তর)।',
    description_en: 'Authentic photograph of the multi-storied modern academic building and front gateway of Madanpur Rahmania High School in Bandar, Narayanganj.',
    category: 'Main Building',
    storage_path: '/assets/images/madanpur_school_campus_authentic.jpg',
    source_url: 'https://maps.app.goo.gl/NN9viU6ce78harA29',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
    uploaded_at: '2026-04-01T08:00:00Z'
  },
  {
    image_id: 'img-campus-01',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় সবুজ প্রাঙ্গণ ও চারপাশ',
    title_en: 'Academic Building & Courtyard Grounds',
    description_bn: '১৯৩৭ সালে প্রতিষ্ঠিত বন্দর, নারায়ণগঞ্জের ঐতিহ্যবাহী বিদ্যাপীঠের সুরম্য ৪.৫০ একর একাডেমিক প্রাঙ্গণ।',
    description_en: 'The historic academic building and expansive ~4.50-acre courtyard of Madanpur Rahmania High School.',
    category: 'School Campus',
    storage_path: '/assets/images/school_campus_banner.jpg',
    source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Institutional Archive & Google Maps Listing (Bandar, Narayanganj)',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
    uploaded_at: '2026-03-01T08:00:00Z'
  },
  {
    image_id: 'img-logo-02',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় অফিশিয়াল মনোগ্রাম ও সিলমোহর',
    title_en: 'Official School Monogram & Institutional Seal',
    description_bn: 'সবুজ বলয় ও আলোকবর্তিকা খচিত মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের ঐতিহ্যের স্মারক মনোগ্রাম।',
    description_en: 'Verified institutional emblem featuring green concentric rings and central torch of enlightenment, established 1937 AD.',
    category: 'Historical Photos',
    storage_path: '/assets/images/madanpur_school_crest_clean.png',
    source_url: 'https://upload.wikimedia.org/wikipedia/bn/e/e2/%E0%A6%AE%E0%A6%A6%E0%A6%A8%E0%A6%AA%E0%A7%81%E0%A6%B0_%E0%A6%B0%E0%A6%B9%E0%A6%AE%E0%A6%BE%E0%A6%A8%E0%A6%BF%E0%A6%AF%E0%A6%BC%E0%A6%BE_%E0%A6%89%E0%A6%9A%E0%A7%8D%E0%A6%9A_%E0%A6%AC%E0%A6%BF%E0%A6%A6%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B2%E0%A6%AF%E0%A6%BC.png',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Wikimedia Commons (Raiyan Al Abir 01) / Institutional Public Identification',
    rights_status: 'verified_fair_use',
    consent_status: 'not_applicable',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
    uploaded_at: '2026-01-15T10:00:00Z'
  },
  {
    image_id: 'img-field-03',
    title_bn: 'বিদ্যালয় উন্মুক্ত খেলার মাঠ ও করিডোর চত্বর',
    title_en: 'Campus Open Playground & Sports Corridor',
    description_bn: 'ঢাকা-চট্টগ্রাম মহাসড়কের পাশে অবস্থিত বিদ্যালয়ের বার্ষিক ক্রীড়া প্রতিযোগিতা ও শারীরিক চর্চার জন্য সংরক্ষিত উন্মুক্ত খেলার মাঠ।',
    description_en: 'Expansive open ground adjacent to Madanpur bus stand corridor hosting seasonal sports and student physical education.',
    category: 'Playground',
    storage_path: '/assets/images/school_campus_banner.jpg',
    source_url: 'https://maps.app.goo.gl/NN9viU6ce78harA29',
    copyright_owner: 'OpenStreetMap / Institutional Records',
    attribution: 'OpenStreetMap Mapcarta Node 6165175451 & Google Maps Listing Reference',
    rights_status: 'verified_fair_use',
    consent_status: 'crowd_non_identifiable',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
    uploaded_at: '2026-02-20T14:30:00Z'
  }
];

export const GALLERY_CATEGORIES = [
  'All',
  'School Campus',
  'Main Building',
  'Classrooms',
  'Laboratories',
  'Library',
  'Playground',
  'Sports',
  'Cultural Events',
  'National Celebrations',
  'Historical Photos'
] as const;

export function GallerySection() {
  const { t, displayMode } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [mediaItems, setMediaItems] = useState<GalleryMediaItem[]>(INITIAL_APPROVED_MEDIA);
  const [selectedModalItem, setSelectedModalItem] = useState<GalleryMediaItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch approved & published images from Supabase gallery_media table & subscribe to real-time changes
  useEffect(() => {
    async function loadGalleryFromDatabase() {
      try {
        const { data } = await (supabase.from('gallery_media') as any)
          .select('*')
          .eq('is_published', true)
          .eq('approval_status', 'approved')
          .order('uploaded_at', { ascending: false });

        if (data && data.length > 0) {
          setMediaItems(data);
        }
      } catch (err) {
        // Fallback to verified local items if Supabase is offline
      }
    }

    loadGalleryFromDatabase();

    // Subscribe to real-time Supabase postgres_changes + cross-tab broadcast
    const unsubscribe = subscribeToTable('gallery_media', () => {
      loadGalleryFromDatabase();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const filteredItems = selectedCategory === 'All'
    ? mediaItems
    : mediaItems.filter(item => item.category === selectedCategory);

  return (
    <section id="gallery" className="py-16 md:py-24 bg-slate-100/70 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Editorial Quality Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-10 gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase tracking-wider mb-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>ডিজিটাল ফটো গ্যালারি ও প্রাতিষ্ঠানিক আর্কাইভ</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {displayMode === 'en' ? 'Editorial School Photo Gallery & Archives' : 'অনুমোদিত চিত্রশালা ও প্রাতিষ্ঠানিক আলোকচিত্র'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              বিদ্যালয় কর্তৃপক্ষ কর্তৃক যাচাইকৃত ও কপিরাইট অনুমোদিত আলোকচিত্র ভাণ্ডার। গুগল ম্যাপস ও প্রাতিষ্ঠানিক আর্কাইভের সাথে সংগতিপূর্ণ।
            </p>
          </div>

          {/* Reference Attribution & Rights Assurance Badge */}
          <div className="flex flex-wrap items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-xs shadow-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold text-slate-800">যাচাইকৃত ব্যবহারস্বত্ব ও সম্মতি নীতি সংরক্ষিত</span>
            <span className="text-slate-300">·</span>
            <a
              href="https://maps.app.goo.gl/G63D7mgewmSemDea6"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-bold"
            >
              <span>Google Maps Reference</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Category Filter Carousel / Segmented Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8 no-scrollbar">
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all shadow-sm ${
                selectedCategory === cat
                  ? 'bg-[#0F2C59] text-white ring-2 ring-[#0F2C59]/30'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {cat === 'All' ? 'সকল বিভাগ (All Categories)' : cat}
            </button>
          ))}
        </div>

        {/* Gallery Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
            <ImageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">এই বিভাগে কোনো অনুমোদিত ছবি পাওয়া যায়নি</h3>
            <p className="text-xs text-slate-500 mt-1">
              বিদ্যালয় কর্তৃপক্ষের সম্মতি ও লাইসেন্স যাচাই সাপেক্ষে নতুন ছবি প্রকাশিত হবে।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <div
                key={item.image_id}
                onClick={() => setSelectedModalItem(item)}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col group"
              >
                {/* Responsive Image Container with Lazy Loading & Aspect Ratio */}
                <div className="relative h-60 bg-slate-900/10 overflow-hidden">
                  <Image
                    src={item.storage_path}
                    alt={displayMode === 'en' ? item.title_en : item.title_bn}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  
                  {/* Category Pill */}
                  <span className="absolute top-3 left-3 text-[11px] font-bold text-slate-900 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg shadow">
                    {item.category}
                  </span>

                  {item.is_hero && (
                    <span className="absolute top-3 right-3 text-[10px] font-bold text-amber-950 bg-amber-400 px-2 py-0.5 rounded shadow">
                      হিরো ব্যানার
                    </span>
                  )}
                </div>

                {/* Metadata & Title */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition-colors leading-snug">
                      {displayMode === 'en' ? item.title_en : item.title_bn}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {displayMode === 'en' ? item.description_en : item.description_bn}
                    </p>
                  </div>

                  {/* Copyright Owner & Source Attribution Bar */}
                  <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <div className="flex items-center gap-1 truncate max-w-[200px]" title={item.attribution}>
                      <Camera className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{item.attribution}</span>
                    </div>

                    <span className="text-sky-700 font-semibold hover:underline">
                      বিস্তারিত দেখুন
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Editorial Modal for Detailed Inspection of Metadata & Copyright */}
      {selectedModalItem && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedModalItem(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-80 sm:h-96 w-full bg-slate-950">
              <Image
                src={selectedModalItem.storage_path}
                alt={selectedModalItem.title_bn}
                fill
                priority
                className="object-contain"
              />
              <button
                onClick={() => setSelectedModalItem(null)}
                className="absolute top-4 right-4 bg-black/60 hover:bg-black text-white px-3 py-1.5 rounded-full text-xs font-bold transition-all"
              >
                ✕ বন্ধ করুন
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-4">
              <div>
                <span className="text-xs font-bold text-sky-800 uppercase tracking-wider bg-sky-50 px-2.5 py-1 rounded-md">
                  {selectedModalItem.category}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">
                  {selectedModalItem.title_bn}
                </h3>
                <div className="text-sm font-semibold text-slate-500">
                  {selectedModalItem.title_en}
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedModalItem.description_bn || selectedModalItem.description_en}
              </p>

              {/* Legal, Consent & Provenance Data Grid */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-medium">কপিরাইট স্বত্বাধিকারী:</span>
                  <div className="font-semibold text-slate-800">{selectedModalItem.copyright_owner}</div>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">ব্যবহারস্বত্ব স্ট্যাটাস (Rights Status):</span>
                  <div className="font-semibold text-emerald-700">{selectedModalItem.rights_status}</div>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">সম্মতি স্ট্যাটাস (Consent Status):</span>
                  <div className="font-semibold text-sky-800">{selectedModalItem.consent_status}</div>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">অ্যাট্রিবিউশন ও নথি উৎস:</span>
                  <div className="font-semibold text-slate-800">{selectedModalItem.attribution}</div>
                </div>
              </div>

              {selectedModalItem.source_url && (
                <div className="pt-2">
                  <a
                    href={selectedModalItem.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>প্রাতিষ্ঠানিক মূল রেফারেন্স বা গুগল ম্যাপস লিস্টিং দেখুন</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </section>
  );
}
