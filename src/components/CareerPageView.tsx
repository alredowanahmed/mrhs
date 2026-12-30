'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  Download,
  Phone,
  Mail,
  ArrowRight,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { useHeaderData } from '@/lib/data/use-header-data';
import { formatDate } from '@/lib/utils';
import { getSchoolData, type NoticeRecord } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';

export function isCareerNotice(n: Partial<NoticeRecord>): boolean {
  const cat = String(n.category || '').toLowerCase();
  if (cat === 'career' || cat === 'recruitment' || cat === 'job') return true;
  const text = `${n.title_bn || ''} ${n.title_en || ''} ${n.content_bn || ''} ${n.content_en || ''}`.toLowerCase();
  return /নিয়োগ|নিয়োগ|চাকরি|শূন্যপদ|recruitment|career|vacancy|job circular|teacher wanted/.test(
    text
  );
}

export function CareerPageView() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const header = useHeaderData();

  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getSchoolData<NoticeRecord>('notices', { onlyPublished: true })
      .then((rows) => {
        if (!active) return;
        setNotices((Array.isArray(rows) ? rows : []).filter(isCareerNotice));
      })
      .catch(() => {
        if (active) setNotices([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sortedNotices = useMemo(
    () =>
      [...notices].sort(
        (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      ),
    [notices]
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#061426] via-[#0F2C59] to-[#163D76] pt-12 pb-24 sm:pt-16 sm:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex flex-col items-center gap-3 mb-4">
            <div className="relative w-14 h-14">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt="Madanpur Rahmania High School Crest"
                fill
                sizes="56px"
                referrerPolicy="no-referrer"
                className="object-contain drop-shadow"
              />
            </div>
            <div className="text-xs font-medium text-amber-200/95">
              {isEn ? 'Madanpur Rahmania High School · EIIN: 112380' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · EIIN: 112380'}
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.18] max-w-2xl mx-auto [text-wrap:balance]">
            {isEn ? (
              <>
                Careers & <span className="font-serif italic font-normal text-amber-300">Recruitment</span>
              </>
            ) : (
              <>
                ক্যারিয়ার ও <span className="font-serif italic font-normal text-amber-300">নিয়োগ বিজ্ঞপ্তি</span>
              </>
            )}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200/90 max-w-xl mx-auto leading-relaxed">
            {isEn
              ? 'Official teacher and staff recruitment circulars published directly by the school administration.'
              : 'বিদ্যালয় প্রশাসন কর্তৃক প্রকাশিত শিক্ষক ও কর্মচারী নিয়োগ সংক্রান্ত সরকারি বিজ্ঞপ্তিসমূহ।'}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 -mt-16 pb-16 space-y-6">
        <div className="bg-white rounded-3xl shadow-[0_22px_60px_-20px_rgba(6,20,38,0.18)] border border-slate-200/70 p-6 sm:p-10">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <RefreshCw className="w-6 h-6 animate-spin text-[#0F2C59]" />
              <span className="text-sm font-medium">
                {isEn ? 'Loading recruitment notices...' : 'নিয়োগ বিজ্ঞপ্তি লোড হচ্ছে...'}
              </span>
            </div>
          ) : sortedNotices.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F4F6FB] text-[#0F2C59] flex items-center justify-center">
                <Briefcase className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-slate-900">
                  {isEn
                    ? 'No active recruitment circular at this moment'
                    : 'এই মুহূর্তে কোনো সক্রিয় নিয়োগ বিজ্ঞপ্তি নেই'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isEn
                    ? 'Whenever new teaching or staff positions open, official circulars will be published here and on the Noticeboard.'
                    : 'নতুন শিক্ষক বা কর্মচারী নিয়োগের বিজ্ঞপ্তি প্রকাশিত হলে তা স্বয়ংক্রিয়ভাবে এই পেজে ও বিজ্ঞপ্তি ফলকে প্রদর্শিত হবে।'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/notices"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>{isEn ? 'View All Notices' : 'সকল নোটিশ দেখুন'}</span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>{isEn ? 'Contact School Office' : 'অফিসে যোগাযোগ করুন'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {sortedNotices.map((n) => {
                const fileUrl = sanitizeHttpUrl(resolveStorageUrl(n.file_url));
                return (
                  <article key={n.id} className="py-6 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-emerald-700">
                        {isEn ? 'Recruitment Circular' : 'নিয়োগ বিজ্ঞপ্তি'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(n.published_at, locale)}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {isEn ? n.title_en || n.title_bn : n.title_bn || n.title_en}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {isEn ? n.content_en || n.content_bn : n.content_bn || n.content_en}
                    </p>
                    {fileUrl && (
                      <div className="pt-1">
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs font-semibold transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Download Circular' : 'বিজ্ঞপ্তি ডাউনলোড করুন'}</span>
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Contact Strip */}
        {(header.contactPhone || header.contactEmail) && (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm font-semibold text-slate-800">
              {isEn
                ? 'For official recruitment inquiries, contact the Head Teacher office:'
                : 'নিয়োগ সংক্রান্ত যেকোনো তথ্যের জন্য প্রধান শিক্ষকের কার্যালয়ে যোগাযোগ করুন:'}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              {header.contactPhone && (
                <a
                  href={`tel:${header.contactPhone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{header.contactPhone}</span>
                </a>
              )}
              {header.contactEmail && (
                <a
                  href={`mailto:${header.contactEmail}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold"
                >
                  <Mail className="w-3.5 h-3.5 text-[#0F2C59]" />
                  <span>{header.contactEmail}</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
