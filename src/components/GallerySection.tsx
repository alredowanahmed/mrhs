'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  Image as ImageIcon,
  ExternalLink,
  Camera,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
} from 'lucide-react';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { getSchoolData } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';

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

interface GallerySectionProps {
  isHighlight?: boolean;
}

export function GallerySection({ isHighlight = false }: GallerySectionProps) {
  const { locale, displayMode } = useI18n();
  const isEn = locale === 'en' || displayMode === 'en';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [mediaItems, setMediaItems] = useState<GalleryMediaItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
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
          .filter((item) => Boolean(item.storage_path));
        setMediaItems(normalized);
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

  const filteredItems =
    selectedCategory === 'All'
      ? mediaItems
      : mediaItems.filter((item) => item.category === selectedCategory);

  const visibleItems = isHighlight ? filteredItems.slice(0, 3) : filteredItems;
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

  return (
    <section id="gallery" className="py-16 md:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-10 gap-6">
          <div>
            <div className="text-xs font-semibold text-sky-800 tracking-wide mb-1.5">
              {isEn
                ? 'Institutional Photo Archive · Campus Media'
                : 'ডিজিটাল ফটো গ্যালারি · প্রাতিষ্ঠানিক সংগ্রহশালা'}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {isEn ? (
                <>
                  Campus <span className="font-serif italic font-normal text-amber-800">Gallery & Archives</span>
                </>
              ) : (
                <>
                  অনুমোদিত চিত্রশালা ও <span className="font-serif italic font-normal text-amber-800">ক্যাম্পাস আলোকচিত্র</span>
                </>
              )}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              {isEn
                ? 'Curated campus moments, faculty panels, academic events, and institutional archives.'
                : 'বিদ্যালয়ের সম্মানিত শিক্ষক প্যানেল, শিক্ষা কার্যক্রম ও ক্যাম্পাসের সংরক্ষিত আলোকচিত্র।'}
            </p>
          </div>

          {isHighlight ? (
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 whitespace-nowrap"
            >
              <span>
                {isEn
                  ? `Open Full Gallery (${mediaItems.length})`
                  : `পূর্ণাঙ্গ ফটো গ্যালারি দেখুন (${mediaItems.length})`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          ) : (
            <a
              href="https://maps.app.goo.gl/G63D7mgewmSemDea6"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 hover:text-[#0F2C59] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{isEn ? 'Verified Campus Location' : 'ক্যাম্পাস ম্যাপ ও ছবি রেফারেন্স'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Category Filter Bar */}
        {!isHighlight && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8 no-scrollbar">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setSelectedIndex(null);
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#0F2C59] text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat === 'All' ? (isEn ? 'All Categories' : 'সকল বিভাগ') : cat}
              </button>
            ))}
          </div>
        )}

        {/* Loading / Empty / Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="h-64 bg-slate-200" />
                <div className="p-5 space-y-2.5">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <ImageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              {isEn ? 'No photos found in this category' : 'এই বিভাগে কোনো অনুমোদিত ছবি পাওয়া যায়নি'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {isEn
                ? 'Photos published from the Admin Dashboard appear here immediately.'
                : 'অ্যাডমিন প্যানেল থেকে নতুন ছবি প্রকাশ করলে তা তাৎক্ষণিকভাবে এখানে প্রদর্শিত হবে।'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => {
              const titleText = isEn ? item.title_en || item.title_bn : item.title_bn || item.title_en;
              const descText = isEn
                ? item.description_en || item.description_bn
                : item.description_bn || item.description_en;

              return (
                <button
                  type="button"
                  key={item.image_id}
                  onClick={() => setSelectedIndex(idx)}
                  className="text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-lg transition-all cursor-pointer flex flex-col group"
                >
                  <div className="relative h-64 w-full bg-slate-100 overflow-hidden">
                    <Image
                      src={item.storage_path}
                      alt={titleText}
                      fill
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      referrerPolicy="no-referrer"
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between w-full">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <span className="font-medium text-sky-800">{item.category}</span>
                        {item.is_hero && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-amber-800">
                              {isEn ? 'Featured' : 'প্রচ্ছদ ছবি'}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0F2C59] transition-colors leading-snug">
                        {titleText}
                      </h3>

                      {descText && (
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {descText}
                        </p>
                      )}
                    </div>

                    <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 truncate max-w-[190px]">
                        <Camera className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{item.copyright_owner || 'MRHS'}</span>
                      </span>
                      <span className="text-[#0F2C59] font-semibold inline-flex items-center gap-1">
                        <span>{isEn ? 'View' : 'বড় করে দেখুন'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Modern Curatorial Lightbox Modal */}
      {selectedModalItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedModalItem.title_bn || selectedModalItem.title_en}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Clean Top Bar (No overlap on image) */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                <span className="font-semibold text-[#0F2C59] truncate">
                  {selectedModalItem.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {selectedIndex + 1} / {filteredItems.length}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={selectedModalItem.storage_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isEn ? 'Original' : 'মূল ছবি'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Close' : 'বন্ধ করুন'}</span>
                </button>
              </div>
            </div>

            {/* Ambient Blurred Photo Stage (Eliminates solid black side bars) */}
            <div className="relative h-[46vh] sm:h-[58vh] w-full bg-slate-900 overflow-hidden select-none">
              {/* Soft blurred ambient backdrop */}
              <Image
                src={selectedModalItem.storage_path}
                alt=""
                aria-hidden="true"
                fill
                referrerPolicy="no-referrer"
                className="object-cover scale-110 blur-2xl opacity-45"
              />
              <div className="absolute inset-0 bg-slate-950/35" />

              {/* Crisp main photo */}
              <Image
                src={selectedModalItem.storage_path}
                alt={selectedModalItem.title_bn || selectedModalItem.title_en}
                fill
                priority
                referrerPolicy="no-referrer"
                className="object-contain p-2 sm:p-4"
              />

              {/* Prev / Next Carousel Buttons */}
              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={isEn ? 'Previous photo' : 'আগের ছবি'}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={isEn ? 'Next photo' : 'পরের ছবি'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Clean Editorial Caption & Footer (Zero DB snake_case leaks) */}
            <div className="p-5 sm:p-7 bg-white overflow-y-auto space-y-3">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {selectedModalItem.title_bn || selectedModalItem.title_en}
                </h3>
                {selectedModalItem.title_en &&
                  selectedModalItem.title_bn &&
                  selectedModalItem.title_en.trim() !== selectedModalItem.title_bn.trim() && (
                    <div className="text-sm font-medium text-slate-500 mt-0.5">
                      {selectedModalItem.title_en}
                    </div>
                  )}
              </div>

              {(selectedModalItem.description_bn || selectedModalItem.description_en) && (
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                  {selectedModalItem.description_bn || selectedModalItem.description_en}
                </p>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span>© {selectedModalItem.copyright_owner || 'Madanpur Rahmania High School'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn ? 'Institutional Archive' : 'প্রাতিষ্ঠানিক সংগ্রহশালা'}
                  </span>
                </div>

                {selectedModalItem.source_url && (
                  <a
                    href={selectedModalItem.source_url}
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
      )}
    </section>
  );
}
