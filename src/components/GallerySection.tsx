'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  Image as ImageIcon,
  ExternalLink,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  MapPin,
} from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';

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
  'Historical Photos',
] as const;

const CATEGORY_LABELS_BN: Record<string, string> = {
  All: 'সকল ছবি',
  'School Campus': 'স্কুল ক্যাম্পাস',
  'Main Building': 'মূল ভবন',
  Classrooms: 'শ্রেণিকক্ষ',
  Laboratories: 'বিজ্ঞানাগার ও ল্যাব',
  Library: 'গ্রন্থাগার',
  Playground: 'খেলার মাঠ',
  Sports: 'ক্রীড়া ও প্রতিযোগিতা',
  'Cultural Events': 'সাংস্কৃতিক অনুষ্ঠান',
  'National Celebrations': 'জাতীয় দিবস',
  'Historical Photos': 'ঐতিহাসিক আলোকচিত্র',
};

const MODAL_DESC_COLLAPSE_THRESHOLD = 190;

interface GallerySectionProps {
  isHighlight?: boolean;
}

function getCategoryLabel(category: string, isEn: boolean): string {
  if (isEn) {
    return category === 'All' ? 'All Photos' : category;
  }
  return CATEGORY_LABELS_BN[category] || category;
}

function GalleryPhotoFrame({
  src,
  alt,
  sizes,
  priority = false,
  broken,
  onBroken,
  className = '',
  objectClassName = 'object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]',
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  broken: boolean;
  onBroken: () => void;
  className?: string;
  objectClassName?: string;
}) {
  if (broken || !src) {
    return (
      <div
        className={`w-full h-full bg-slate-100 flex flex-col items-center justify-center p-6 text-center text-slate-400 ${className}`}
      >
        <ImageIcon className="w-8 h-8 mb-2 opacity-60" />
        <span className="text-xs font-medium text-slate-500 line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      loading={priority ? 'eager' : 'lazy'}
      sizes={sizes}
      referrerPolicy="no-referrer"
      onError={onBroken}
      className={objectClassName}
    />
  );
}

export function GallerySection({ isHighlight = false }: GallerySectionProps) {
  const { locale, displayMode } = useI18n();
  const isEn = locale === 'en' || displayMode === 'en';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [mediaItems, setMediaItems] = useState<GalleryMediaItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadGalleryFromDatabase() {
      try {
        const data = await getSchoolData<GalleryMediaItem>('gallery_media', { onlyPublished: true });
        if (!isMounted) return;
        const normalized = data
          .map((item) => ({
            ...item,
            storage_path: resolveStorageUrl(item.storage_path) || item.storage_path,
          }))
          .filter((item) => Boolean(item.storage_path))
          .sort((a, b) => Number(Boolean(b.is_hero)) - Number(Boolean(a.is_hero)));
        setMediaItems(normalized);
        setBrokenIds({});
      } catch (err) {
        console.warn('Gallery load note:', err);
        if (isMounted) setMediaItems([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadGalleryFromDatabase();

    const unsubscribe = subscribeToTable('gallery_media', () => {
      loadGalleryFromDatabase();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Only surface categories that actually contain >= 1 published photo (eliminates empty filter dead-ends)
  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of mediaItems) {
      const cat = (item.category || '').trim();
      if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const populated = GALLERY_CATEGORIES.filter(
      (cat) => cat !== 'All' && (counts.get(cat) || 0) > 0
    );
    return [
      { key: 'All', count: mediaItems.length },
      ...populated.map((cat) => ({ key: cat, count: counts.get(cat) || 0 })),
    ];
  }, [mediaItems]);

  const effectiveCategory = useMemo(() => {
    if (selectedCategory === 'All') return 'All';
    return availableCategories.some((c) => c.key === selectedCategory) ? selectedCategory : 'All';
  }, [selectedCategory, availableCategories]);

  const filteredItems = useMemo(
    () =>
      effectiveCategory === 'All'
        ? mediaItems
        : mediaItems.filter((item) => item.category === effectiveCategory),
    [mediaItems, effectiveCategory]
  );

  const visibleItems = useMemo(
    () => (isHighlight ? filteredItems.slice(0, 3) : filteredItems),
    [isHighlight, filteredItems]
  );

  const selectedModalItem =
    selectedIndex !== null && filteredItems[selectedIndex] ? filteredItems[selectedIndex] : null;

  const goPrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const goNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, goPrev, goNext]);

  const markBroken = (imageId: string) => {
    setBrokenIds((prev) => (prev[imageId] ? prev : { ...prev, [imageId]: true }));
  };

  // Editorial 3-Tier Split for Full Gallery:
  // Index 0 -> Horizontal Lead Exhibition Feature (when >= 4 items or on All)
  // Next items -> Clean 2-col or 3-col gallery grid without awkward orphan cards
  const hasLeadFeature = !isHighlight && visibleItems.length >= 2 && effectiveCategory === 'All';
  const leadItem = hasLeadFeature ? visibleItems[0] : null;
  const secondaryItems = hasLeadFeature ? visibleItems.slice(1) : visibleItems;
  // Choose 2-col medium row when remaining count is 2 or 5 (2 + 3), else balanced 3-col
  const mediumRowCount =
    secondaryItems.length === 2 || secondaryItems.length === 5 || secondaryItems.length === 4
      ? 2
      : 0;
  const mediumItems = mediumRowCount > 0 ? secondaryItems.slice(0, mediumRowCount) : [];
  const standardItems = mediumRowCount > 0 ? secondaryItems.slice(mediumRowCount) : secondaryItems;

  const renderGalleryCard = (
    item: GalleryMediaItem,
    globalIndex: number,
    aspectClass = 'aspect-[4/3]'
  ) => {
    const titleText = isEn ? item.title_en || item.title_bn : item.title_bn || item.title_en;
    const descText = isEn
      ? item.description_en || item.description_bn
      : item.description_bn || item.description_en;

    return (
      <button
        type="button"
        key={item.image_id}
        onClick={() => setSelectedIndex(globalIndex)}
        className="group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer flex flex-col"
      >
        <div className={`relative w-full ${aspectClass} bg-slate-100 overflow-hidden`}>
          <GalleryPhotoFrame
            src={item.storage_path}
            alt={titleText}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            broken={Boolean(brokenIds[item.image_id])}
            onBroken={() => markBroken(item.image_id)}
          />
        </div>

        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2 w-full">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-900 mb-1">
              <span>{getCategoryLabel(item.category, isEn)}</span>
              {item.is_hero && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-amber-800">{isEn ? 'Featured' : 'প্রচ্ছদ'}</span>
                </>
              )}
            </div>

            <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0F2C59] transition-colors leading-snug line-clamp-2">
              {titleText}
            </h3>

            {descText && (
              <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                {descText}
              </p>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <section id="gallery" className="border-b border-slate-200 bg-[#F8FAFC]">
      {/* Dedicated /gallery Editorial Navy Top Band */}
      {!isHighlight && (
        <div className="bg-gradient-to-b from-[#07162B] to-[#0A1F3E] text-white border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-wide text-amber-300/90 mb-2">
                  {isEn
                    ? `Madanpur Rahmania High School · ${mediaItems.length} Archived Photos`
                    : `মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · ${mediaItems.length}টি সংরক্ষিত আলোকচিত্র`}
                </p>
                <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.18] text-white text-balance">
                  {isEn ? (
                    <>
                      Campus{' '}
                      <span className="font-serif italic font-normal text-amber-300">
                        Photo Exhibition
                      </span>
                    </>
                  ) : (
                    <>
                      অনুমোদিত ক্যাম্পাস{' '}
                      <span className="font-serif italic font-normal text-amber-300">চিত্রশালা</span>
                    </>
                  )}
                </h1>
                <p className="mt-2.5 text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                  {isEn
                    ? 'Verified institutional photography, campus milestones, and academic archives curated by the school administration.'
                    : 'বিদ্যালয়ের ঐতিহাসিক স্থিরচিত্র, ক্যাম্পাসের দৃশ্য ও শিক্ষা কার্যক্রমের নির্বাচিত সংগ্রহ।'}
                </p>
              </div>

              <a
                href="https://maps.app.goo.gl/G63D7mgewmSemDea6"
                target="_blank"
                rel="noopener noreferrer"
                className="self-start md:self-auto min-h-[40px] inline-flex items-center gap-2 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors shrink-0 whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{isEn ? 'Campus Map Reference' : 'ক্যাম্পাস ম্যাপ দেখুন'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Gallery Canvas */}
      <div
        className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${
          isHighlight ? 'py-14 sm:py-20' : 'py-10 sm:py-14'
        }`}
      >
        {/* Homepage Highlight Header */}
        {isHighlight && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-10 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-sky-900 tracking-wide mb-1.5">
                {isEn
                  ? 'Institutional Photo Archive · Campus Media'
                  : 'ডিজিটাল ফটো গ্যালারি · প্রাতিষ্ঠানিক সংগ্রহশালা'}
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                {isEn ? (
                  <>
                    Campus{' '}
                    <span className="font-serif italic font-normal text-amber-800">
                      Gallery & Archives
                    </span>
                  </>
                ) : (
                  <>
                    অনুমোদিত চিত্রশালা ও{' '}
                    <span className="font-serif italic font-normal text-amber-800">
                      ক্যাম্পাস আলোকচিত্র
                    </span>
                  </>
                )}
              </h2>
            </div>

            <Link
              href="/gallery"
              className="self-start md:self-auto min-h-[40px] inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
            >
              <span>
                {isEn
                  ? `Open Full Gallery (${mediaItems.length})`
                  : `পূর্ণাঙ্গ গ্যালারি দেখুন (${mediaItems.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-300" />
            </Link>
          </div>
        )}

        {/* Populated Category Filter Tabs (Only Non-Empty Categories) */}
        {!isHighlight && availableCategories.length > 2 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-5 mb-7 border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {availableCategories.map(({ key, count }) => {
              const isSelected = effectiveCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(key);
                    setSelectedIndex(null);
                  }}
                  className={`min-h-[38px] px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F2C59] text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {getCategoryLabel(key, isEn)} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Loading / Empty / Curated Exhibition Layouts */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <ImageIcon className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              {isEn ? 'No photos published yet' : 'বর্তমানে কোনো অনুমোদিত ছবি প্রকাশিত নেই'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {isEn
                ? 'Photos published from the Admin Dashboard appear here immediately.'
                : 'অ্যাডমিন প্যানেল থেকে নতুন ছবি প্রকাশ করলে তা তাৎক্ষণিকভাবে এখানে প্রদর্শিত হবে।'}
            </p>
          </div>
        ) : isHighlight && visibleItems.length === 3 ? (
          /* Homepage Highlight: Editorial Asymmetric 3-Photo Spread (1 Large Left + 2 Stacked Right) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {(() => {
              const primary = visibleItems[0];
              const primaryTitle = isEn
                ? primary.title_en || primary.title_bn
                : primary.title_bn || primary.title_en;
              const primaryDesc = isEn
                ? primary.description_en || primary.description_bn
                : primary.description_bn || primary.description_en;

              return (
                <button
                  type="button"
                  onClick={() => setSelectedIndex(0)}
                  className="lg:col-span-7 group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative w-full aspect-[16/10] lg:flex-1 lg:min-h-[300px] bg-slate-100 overflow-hidden">
                    <GalleryPhotoFrame
                      src={primary.storage_path}
                      alt={primaryTitle}
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      priority
                      broken={Boolean(brokenIds[primary.image_id])}
                      onBroken={() => markBroken(primary.image_id)}
                    />
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-900 mb-1">
                      <span>{getCategoryLabel(primary.category, isEn)}</span>
                      {primary.is_hero && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-amber-800">{isEn ? 'Featured' : 'প্রচ্ছদ'}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-[#0F2C59] transition-colors leading-snug">
                      {primaryTitle}
                    </h3>
                    {primaryDesc && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {primaryDesc}
                      </p>
                    )}
                  </div>
                </button>
              );
            })()}

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5 sm:gap-6">
              {visibleItems.slice(1, 3).map((item, offsetIdx) => {
                const titleText = isEn
                  ? item.title_en || item.title_bn
                  : item.title_bn || item.title_en;
                return (
                  <button
                    type="button"
                    key={item.image_id}
                    onClick={() => setSelectedIndex(offsetIdx + 1)}
                    className="group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-col lg:flex-row lg:items-stretch"
                  >
                    <div className="relative w-full aspect-[16/10] lg:w-44 lg:aspect-auto lg:min-h-[168px] bg-slate-100 overflow-hidden shrink-0">
                      <GalleryPhotoFrame
                        src={item.storage_path}
                        alt={titleText}
                        sizes="(max-width: 1024px) 50vw, 176px"
                        broken={Boolean(brokenIds[item.image_id])}
                        onBroken={() => markBroken(item.image_id)}
                      />
                    </div>
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center">
                      <span className="text-[11px] font-semibold text-sky-900 mb-1">
                        {getCategoryLabel(item.category, isEn)}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0F2C59] transition-colors leading-snug line-clamp-2">
                        {titleText}
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Full Gallery: Magazine Front-Page 3-Tier Salience (Lead Split -> 2-Col Medium -> 3-Col Grid) */
          <div className="space-y-6">
            {leadItem && (() => {
              const leadTitle = isEn
                ? leadItem.title_en || leadItem.title_bn
                : leadItem.title_bn || leadItem.title_en;
              const leadDesc = isEn
                ? leadItem.description_en || leadItem.description_bn
                : leadItem.description_bn || leadItem.description_en;

              return (
                <button
                  type="button"
                  onClick={() => setSelectedIndex(0)}
                  className="w-full group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer grid grid-cols-1 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] bg-slate-100 overflow-hidden">
                    <GalleryPhotoFrame
                      src={leadItem.storage_path}
                      alt={leadTitle}
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      priority
                      broken={Boolean(brokenIds[leadItem.image_id])}
                      onBroken={() => markBroken(leadItem.image_id)}
                    />
                  </div>
                  <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-sky-900 mb-2">
                        <span>{getCategoryLabel(leadItem.category, isEn)}</span>
                        {leadItem.is_hero && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-amber-800">
                              {isEn ? 'Featured Highlight' : 'প্রচ্ছদ আলোকচিত্র'}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-[#0F2C59] transition-colors leading-snug">
                        {leadTitle}
                      </h2>
                      {leadDesc && (
                        <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-4">
                          {leadDesc}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        {leadItem.copyright_owner || 'Madanpur Rahmania High School'}
                      </span>
                      <span className="font-semibold text-[#0F2C59] inline-flex items-center gap-1">
                        <span>{isEn ? 'Open Photo' : 'পূর্ণরূপে দেখুন'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })()}

            {mediumItems.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {mediumItems.map((item, idx) =>
                  renderGalleryCard(item, (leadItem ? 1 : 0) + idx, 'aspect-[16/10]')
                )}
              </div>
            )}

            {standardItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {standardItems.map((item, idx) =>
                  renderGalleryCard(
                    item,
                    (leadItem ? 1 : 0) + mediumItems.length + idx,
                    'aspect-[4/3]'
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Curatorial Lightbox Modal (Overflow-Proof + Collapsible Long Descriptions) */}
      {selectedModalItem && selectedIndex !== null && (() => {
        const modalTitle = isEn
          ? selectedModalItem.title_en || selectedModalItem.title_bn
          : selectedModalItem.title_bn || selectedModalItem.title_en;
        const modalAltTitle =
          selectedModalItem.title_en &&
          selectedModalItem.title_bn &&
          selectedModalItem.title_en.trim() !== selectedModalItem.title_bn.trim()
            ? isEn
              ? selectedModalItem.title_bn
              : selectedModalItem.title_en
            : null;
        const modalDesc =
          (isEn
            ? selectedModalItem.description_en || selectedModalItem.description_bn
            : selectedModalItem.description_bn || selectedModalItem.description_en) || '';
        const isLongDesc = modalDesc.trim().length > MODAL_DESC_COLLAPSE_THRESHOLD;
        const isExpanded = expandedDescId === selectedModalItem.image_id;

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
            onClick={() => setSelectedIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label={modalTitle}
          >
            <div
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Clean Top Bar */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200 bg-white shrink-0">
                <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                  <span className="font-semibold text-[#0F2C59] truncate">
                    {getCategoryLabel(selectedModalItem.category, isEn)}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {selectedIndex + 1} / {filteredItems.length}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {sanitizeHttpUrl(selectedModalItem.storage_path) && (
                    <a
                      href={sanitizeHttpUrl(selectedModalItem.storage_path)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isEn ? 'Original' : 'মূল ছবি'}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(null)}
                    aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">{isEn ? 'Close' : 'বন্ধ করুন'}</span>
                  </button>
                </div>
              </div>

              {/* Clean Studio Stage (#07162B — Zero Muddy Overlapping Elements) */}
              <div className="relative h-[42vh] sm:h-[52vh] w-full bg-[#07162B] overflow-hidden select-none shrink-0">
                <GalleryPhotoFrame
                  src={selectedModalItem.storage_path}
                  alt={modalTitle}
                  sizes="(max-width: 1024px) 100vw, 896px"
                  priority
                  broken={Boolean(brokenIds[selectedModalItem.image_id])}
                  onBroken={() => markBroken(selectedModalItem.image_id)}
                  objectClassName="object-contain p-2 sm:p-4"
                />

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={isEn ? 'Previous photo' : 'আগের ছবি'}
                      className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={isEn ? 'Next photo' : 'পরের ছবি'}
                      className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Scrollable Caption Drawer with Collapsible Long Description */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white space-y-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {modalTitle}
                  </h3>
                  {modalAltTitle && (
                    <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                      {modalAltTitle}
                    </p>
                  )}
                </div>

                {modalDesc && (
                  <div>
                    <p
                      className={`text-xs sm:text-sm text-slate-600 leading-relaxed max-w-prose whitespace-pre-line ${
                        isLongDesc && !isExpanded ? 'line-clamp-3' : ''
                      }`}
                    >
                      {modalDesc}
                    </p>
                    {isLongDesc && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDescId((prev) =>
                            prev === selectedModalItem.image_id
                              ? null
                              : selectedModalItem.image_id
                          )
                        }
                        className="mt-1.5 text-xs font-semibold text-[#0F2C59] hover:text-sky-800 underline underline-offset-4 cursor-pointer"
                      >
                        {isExpanded
                          ? isEn
                            ? 'Show less'
                            : 'সংক্ষিপ্ত করুন'
                          : isEn
                            ? 'Read full description'
                            : 'পুরো বিবরণ পড়ুন'}
                      </button>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span>
                      © {selectedModalItem.copyright_owner || 'Madanpur Rahmania High School'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span>
                      {isEn ? 'Institutional Archive' : 'প্রাতিষ্ঠানিক সংগ্রহশালা'}
                    </span>
                  </div>

                  {sanitizeHttpUrl(selectedModalItem.source_url) && (
                    <a
                      href={sanitizeHttpUrl(selectedModalItem.source_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0F2C59] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Original Source' : 'মূল সূত্র দেখুন'}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
