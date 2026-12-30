'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Play,
  X,
  ArrowRight,
  GraduationCap,
  FlaskConical,
  Trophy,
  Compass,
  Video,
  Image as ImageIcon,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { getSchoolData } from '@/lib/data/school-store';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { getSafeVideoEmbed, extractYouTubeThumbnail } from '@/lib/media/video-embed';
import type { GalleryMediaItem } from './GallerySection';

type ActivityTab = 'all' | 'academic' | 'science_debate' | 'sports_culture' | 'scouts';

interface ActivityCardItem {
  id: string;
  titleBn: string;
  titleEn: string;
  descriptionBn?: string | null;
  descriptionEn?: string | null;
  tab: Exclude<ActivityTab, 'all'>;
  thumbnailUrl: string;
  videoUrl?: string | null;
}

function classifyActivityTab(item: GalleryMediaItem): Exclude<ActivityTab, 'all'> {
  const haystack = `${item.category || ''} ${item.title_bn || ''} ${item.title_en || ''} ${item.description_bn || ''} ${item.description_en || ''}`.toLowerCase();

  if (/scout|স্কাউট|গার্ল গাইড|girl guide|bncc|ক্যাডেট|rover/.test(haystack)) {
    return 'scouts';
  }
  if (
    /lab|science|debate|quiz|olympiad|ict|computer|robot|বিজ্ঞান|বিতর্ক|কুইজ|অলিম্পিয়াড|কম্পিউটার|ল্যাব/.test(
      haystack
    )
  ) {
    return 'science_debate';
  }
  if (
    /sport|game|play|cultur|music|art|national|celebration|prize|খেলা|ক্রীড়া|সাংস্কৃতিক|অনুষ্ঠান|জাতীয়|দিবস|পুরস্কার/.test(
      haystack
    )
  ) {
    return 'sports_culture';
  }
  return 'academic';
}

export function OurActivitiesSection({ isHighlight = false }: { isHighlight?: boolean }) {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [activeTab, setActiveTab] = useState<ActivityTab>('all');
  const [items, setItems] = useState<ActivityCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ActivityCardItem | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const loadActivities = useCallback(async () => {
    try {
      const media = await getSchoolData<GalleryMediaItem>('gallery_media', {
        onlyPublished: true,
      });
      const mapped: ActivityCardItem[] = (Array.isArray(media) ? media : [])
        .filter((m) => m.is_published !== false && (!m.approval_status || m.approval_status === 'approved'))
        .map((m) => {
          const safeEmbed = getSafeVideoEmbed(m.source_url);
          const ytThumb = extractYouTubeThumbnail(m.source_url);
          const resolvedImg = m.storage_path ? resolveStorageUrl(m.storage_path) : '';
          return {
            id: m.image_id,
            titleBn: m.title_bn || m.title_en || 'বিদ্যালয় কার্যক্রম',
            titleEn: m.title_en || m.title_bn || 'School Activity',
            descriptionBn: m.description_bn,
            descriptionEn: m.description_en,
            tab: classifyActivityTab(m),
            thumbnailUrl: resolvedImg || ytThumb || '',
            videoUrl: safeEmbed ? m.source_url : null,
          };
        });
      setItems(mapped);
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadActivities();
    }, 0);
    const unsub = subscribeToTable('gallery_media', () => {
      if (active) void loadActivities();
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
      unsub();
    };
  }, [loadActivities]);

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  const tabs: Array<{
    id: ActivityTab;
    labelBn: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', labelBn: 'সকল কার্যক্রম', labelEn: 'All Activities', icon: Video },
    { id: 'academic', labelBn: 'একাডেমিক', labelEn: 'Academic', icon: GraduationCap },
    { id: 'science_debate', labelBn: 'বিজ্ঞান ও বিতর্ক', labelEn: 'Science & Debate', icon: FlaskConical },
    { id: 'sports_culture', labelBn: 'খেলাধুলা ও সাংস্কৃতিক', labelEn: 'Sports & Culture', icon: Trophy },
    { id: 'scouts', labelBn: 'স্কাউটস', labelEn: 'Scouts', icon: Compass },
  ];

  const filteredItems = useMemo(() => {
    const list = activeTab === 'all' ? items : items.filter((i) => i.tab === activeTab);
    return isHighlight ? list.slice(0, 6) : list;
  }, [items, activeTab, isHighlight]);

  const selectedEmbed = selectedItem ? getSafeVideoEmbed(selectedItem.videoUrl) : null;

  return (
    <section
      id="our-activities"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#061426] via-[#0B2142] to-[#0F2C59] text-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-300/90 mb-2">
            {isEn ? 'Campus Life & Co-Curricular' : 'সহশিক্ষা ও ক্যাম্পাস জীবন'}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            {isEn ? (
              <>
                Our <span className="font-serif italic font-normal text-amber-300">Activities</span>
              </>
            ) : (
              <>
                আমাদের <span className="font-serif italic font-normal text-amber-300">কার্যক্রম</span>
              </>
            )}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            {isEn
              ? 'Explore classroom learning, science clubs, debates, sports, cultural celebrations, and scouting moments.'
              : 'শ্রেণিকক্ষের পাঠদান, বিজ্ঞান ক্লাব, বিতর্ক, ক্রীড়া প্রতিযোগিতা, সাংস্কৃতিক অনুষ্ঠান ও স্কাউটস কার্যক্রমের ঝলক।'}
          </p>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md'
                    : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{isEn ? tab.labelEn : tab.labelBn}</span>
              </button>
            );
          })}
        </div>

        {/* Video / Activity Thumbnail Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-video rounded-2xl bg-white/10 animate-pulse border border-white/10"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-2xl bg-white/5 border border-white/10 p-10 text-center space-y-3">
            <Video className="w-10 h-10 text-amber-300/80 mx-auto" />
            <h3 className="text-base font-bold text-white">
              {isEn
                ? 'No published activities in this category yet'
                : 'এই বিভাগে এখনো কোনো কার্যক্রম ভিডিও বা ছবি প্রকাশিত হয়নি'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isEn
                ? 'Approved videos and campus moments uploaded via the Admin Gallery (with optional YouTube link) will appear here automatically.'
                : 'অ্যাডমিন গ্যালারি থেকে অনুমোদিত ছবি অথবা ইউটিউব ভিডিও লিংক যুক্ত করলে তা স্বয়ংক্রিয়ভাবে এখানে প্রদর্শিত হবে।'}
            </p>
            <div className="pt-2">
              <Link
                href="/admission-portal"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <span>{isEn ? 'Apply for Admission' : 'ভর্তি আবেদন করুন'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const title = isEn ? item.titleEn : item.titleBn;
              const isBroken = brokenThumbs[item.id];
              const hasVideo = Boolean(item.videoUrl);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group relative text-left rounded-2xl overflow-hidden bg-[#0A1F3E] border border-white/15 hover:border-amber-300/60 transition-all duration-200 hover:-translate-y-0.5 shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    {item.thumbnailUrl && !isBroken ? (
                      <Image
                        src={item.thumbnailUrl}
                        alt={title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenThumbs((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0F2C59] to-[#061426] text-white/40">
                        <ImageIcon className="w-10 h-10" />
                      </div>
                    )}

                    {/* Measured Gradient Scrim for Crisp Title Readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                    {/* Center Play Affordance for Video Items */}
                    {hasVideo && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="w-13 h-13 rounded-full bg-white/95 text-[#0F2C59] shadow-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Clean Bengali Title Bar */}
                  <div className="px-4 py-3.5 bg-[#0A1F3E] flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-white line-clamp-1">
                      {title}
                    </h3>
                    <span className="text-xs font-medium text-amber-300/90 shrink-0">
                      {hasVideo ? (isEn ? 'Play' : 'ভিডিও') : isEn ? 'View' : 'দেখুন'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Highlight Link */}
        {isHighlight && filteredItems.length > 0 && (
          <div className="mt-10 text-center">
            <Link
              href="/gallery#our-activities"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
            >
              <span>{isEn ? 'View All Activities' : 'সকল কার্যক্রম দেখুন'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Sleek Video / Activity Lightbox Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? selectedItem.titleEn : selectedItem.titleBn}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-[#0A1F3E] border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
              <h3 className="text-sm sm:text-base font-bold text-white line-clamp-1">
                {isEn ? selectedItem.titleEn : selectedItem.titleBn}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Player or Full Photo */}
            <div className="relative aspect-video w-full bg-black">
              {selectedEmbed ? (
                selectedEmbed.type === 'video' ? (
                  <video
                    src={selectedEmbed.embedUrl}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <iframe
                    src={selectedEmbed.embedUrl}
                    title={isEn ? selectedItem.titleEn : selectedItem.titleBn}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                )
              ) : selectedItem.thumbnailUrl ? (
                <Image
                  src={selectedItem.thumbnailUrl}
                  alt={isEn ? selectedItem.titleEn : selectedItem.titleBn}
                  fill
                  sizes="(max-width: 1024px) 100vw, 900px"
                  referrerPolicy="no-referrer"
                  className="object-contain"
                />
              ) : null}
            </div>

            {/* Description & Admission CTA Footer */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#07172F]">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                {(isEn ? selectedItem.descriptionEn : selectedItem.descriptionBn) ||
                  (isEn
                    ? 'Madanpur Rahmania High School — Academic & Co-Curricular Activity.'
                    : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় — একাডেমিক ও সহশিক্ষা কার্যক্রম।')}
              </p>
              <Link
                href="/admission-portal"
                onClick={() => setSelectedItem(null)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isEn ? 'Apply for Admission' : 'ভর্তি আবেদন করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
