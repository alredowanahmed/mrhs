'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Quote, MessageSquareQuote, RefreshCw, Play, X, ArrowRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { getSchoolData, NewsRecord } from '@/lib/data/school-store';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { getSafeVideoEmbed } from '@/lib/media/video-embed';
import {
  isTestimonialArticle,
  parseTestimonialArticle,
  sortTestimonials,
  ParentTestimonialItem,
} from '@/lib/data/testimonials';

export function TestimonialsSection() {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [testimonials, setTestimonials] = useState<ParentTestimonialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeVideoReview, setActiveVideoReview] = useState<ParentTestimonialItem | null>(null);

  const loadTestimonials = useCallback(async () => {
    try {
      const records = await getSchoolData<NewsRecord>('news_articles', {
        onlyPublished: true,
        throwOnError: true,
      });
      const parsed = sortTestimonials(
        records
          .filter((r) => isTestimonialArticle(r) && (r.status === 'published' || !r.status))
          .map(parseTestimonialArticle)
      );
      setFetchError(null);
      setTestimonials(parsed);
    } catch (err: any) {
      setFetchError(err?.message || 'Failed to load parent reviews');
      setTestimonials([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function runInitialLoad() {
      try {
        const records = await getSchoolData<NewsRecord>('news_articles', {
          onlyPublished: true,
          throwOnError: true,
        });
        if (!isMounted) return;
        const parsed = sortTestimonials(
          records
            .filter((r) => isTestimonialArticle(r) && (r.status === 'published' || !r.status))
            .map(parseTestimonialArticle)
        );
        setFetchError(null);
        setTestimonials(parsed);
      } catch (err: any) {
        if (!isMounted) return;
        setFetchError(err?.message || 'Failed to load parent reviews');
        setTestimonials([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void runInitialLoad();

    const unsubscribe = subscribeToTable('news_articles', () => {
      if (isMounted) void loadTestimonials();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadTestimonials]);

  return (
    <section id="testimonials" className="py-20 md:py-24 bg-slate-50/70 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            {isEn ? 'Community Trust & Verified Parent Reviews' : 'ঐতিহ্য ও সমাজ আস্থা · অনুমোদিত অভিভাবক মতামত'}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            অভিভাবক ও কৃতি শিক্ষার্থীদের <span className="font-serif italic font-normal text-amber-800">মূল্যায়ন</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            ৮৯ বছরের নিরবচ্ছিন্ন শিক্ষাদানে মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের প্রতি অভিভাবক, প্রাক্তন শিক্ষার্থী ও শিক্ষাবিদদের সুচিন্তিত অভিমত।
          </p>
        </div>

        {/* Loading / Error / Empty / Live Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-7 animate-pulse space-y-4">
                <div className="h-3 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-200 rounded w-full" />
                <div className="h-4 bg-slate-200 rounded w-5/6" />
                <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-2.5 bg-slate-100 rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
            <MessageSquareQuote className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm text-slate-600">
              {isEn
                ? 'Unable to load approved parent testimonials right now.'
                : 'এই মুহূর্তে অনুমোদিত অভিভাবক মতামত লোড করা যায়নি।'}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                void loadTestimonials();
              }}
              className="mt-4 inline-flex items-center gap-2 bg-[#0F2C59] text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
            </button>
          </div>
        ) : testimonials.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
            <MessageSquareQuote className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              {isEn ? 'No parent testimonials published yet' : 'এখনো কোনো অভিভাবক মূল্যায়ন প্রকাশিত হয়নি'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
              {isEn
                ? 'Verified parent and guardian reviews approved from the school CMS dashboard will appear here.'
                : 'অ্যাডমিন প্যানেল থেকে অনুমোদিত প্রকৃত অভিভাবক ও প্রাক্তন শিক্ষার্থীদের মতামত প্রকাশ করা হলে তা এখানে প্রদর্শিত হবে।'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((item) => {
              const quote = isEn ? item.quoteEn : item.quoteBn;
              const author = isEn ? item.authorEn : item.authorBn;
              const role = isEn ? item.roleEn : item.roleBn;
              const relation = isEn ? item.relationEn : item.relationBn;
              const resolvedPhoto = item.photoUrl ? resolveStorageUrl(item.photoUrl) : null;

              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-7 hover:border-slate-300 transition-colors flex flex-col justify-between relative group"
                >
                  <div className="absolute top-5 right-6 text-slate-100 pointer-events-none select-none" aria-hidden="true">
                    <Quote className="w-11 h-11 stroke-[1.2]" />
                  </div>

                  <div className="relative z-10">
                    <div className="text-xs font-semibold text-sky-800 mb-3">
                      {role}
                      {relation ? (
                        <>
                          <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                          <span className="text-slate-500 font-medium">{relation}</span>
                        </>
                      ) : null}
                    </div>

                    <p className="text-slate-700 text-sm sm:text-[15px] leading-relaxed mb-6 font-normal">
                      &ldquo;{quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 relative z-10">
                    <div className="flex items-center gap-3 min-w-0">
                      {resolvedPhoto ? (
                        <div className="relative w-10 h-10 rounded-full overflow-hidden border border-slate-200 shrink-0">
                          <Image
                            src={resolvedPhoto}
                            alt={author}
                            fill
                            sizes="40px"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#0F2C59] text-amber-300 font-bold flex items-center justify-center text-sm shrink-0">
                          {author.charAt(0)}
                        </div>
                      )}
                      <div className="flex flex-col min-w-0">
                        <div className="font-bold text-slate-900 text-sm leading-tight truncate">
                          {author}
                        </div>
                        <div className="text-xs text-slate-500 font-medium leading-tight truncate mt-0.5">
                          {role}
                        </div>
                      </div>
                    </div>

                    {getSafeVideoEmbed(item.videoUrl) && (
                      <button
                        type="button"
                        onClick={() => setActiveVideoReview(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isEn ? 'Watch' : 'ভিডিও'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Quiet Bottom Conversion Strip */}
        <div className="mt-12 text-center">
          <Link
            href="/admission-portal"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <span>{isEn ? 'Apply for Admission Now' : 'এখনই ভর্তি আবেদন করুন'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Video Review Lightbox Modal */}
      {activeVideoReview && (() => {
        const embed = getSafeVideoEmbed(activeVideoReview.videoUrl);
        if (!embed) return null;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? activeVideoReview.authorEn : activeVideoReview.authorBn}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setActiveVideoReview(null)}
          >
            <div
              className="w-full max-w-3xl bg-[#0A1F3E] border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
                <div className="text-sm font-bold text-white truncate">
                  {isEn ? 'Video Review:' : 'অভিভাবক ভিডিও রিভিউ:'}{' '}
                  {isEn ? activeVideoReview.authorEn : activeVideoReview.authorBn}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideoReview(null)}
                  aria-label="Close video review"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative aspect-video w-full bg-black">
                {embed.type === 'video' ? (
                  <video src={embed.embedUrl} controls autoPlay playsInline className="w-full h-full object-contain" />
                ) : (
                  <iframe
                    src={embed.embedUrl}
                    title={isEn ? activeVideoReview.authorEn : activeVideoReview.authorBn}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                )}
              </div>
              <div className="px-5 py-4 bg-[#07172F] flex justify-center">
                <Link
                  href="/admission-portal"
                  onClick={() => setActiveVideoReview(null)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                >
                  <span>{isEn ? 'Apply for Admission Now' : 'এখনই ভর্তি আবেদন করুন'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
