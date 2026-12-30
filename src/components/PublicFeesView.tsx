'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  Wallet,
  GraduationCap,
  Building2,
  QrCode,
  ArrowRight,
  Phone,
  Info,
  Receipt,
  CalendarDays,
  BookOpenCheck,
  RefreshCw,
} from 'lucide-react';

interface PublicFeeItem {
  id: string;
  fee_type: string;
  title_bn: string;
  title_en: string;
  amount: number;
  frequency: string;
  class_id: string | null;
  class_name_bn: string | null;
  class_name_en: string | null;
  class_level: number;
}

interface PublicFeesResponse {
  configured: boolean;
  session: { name: string } | null;
  admissionFee: number | null;
  banglaQrEnabled: boolean;
  paymentInstructionsBn: string | null;
  contactPhone: string | null;
  fees: PublicFeeItem[];
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function formatAmount(amount: number, isEn: boolean): string {
  const formatted = Math.round(amount).toLocaleString('en-US');
  return isEn ? formatted : formatted.replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

function frequencyMeta(freq: string, isEn: boolean) {
  const map: Record<string, { bn: string; en: string }> = {
    one_time: { bn: 'এককালীন', en: 'One-time' },
    monthly: { bn: 'মাসিক', en: 'Monthly' },
    per_exam: { bn: 'প্রতি পরীক্ষা', en: 'Per Exam' },
    annual: { bn: 'বার্ষিক', en: 'Annual' },
  };
  return map[freq] ? (isEn ? map[freq].en : map[freq].bn) : freq;
}

export function PublicFeesView() {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [data, setData] = useState<PublicFeesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState<string>('all');

  useEffect(() => {
    let active = true;
    fetch('/api/public/fees', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: PublicFeesResponse | null) => {
        if (!active) return;
        setData(json);
      })
      .catch(() => {
        if (!active) return;
        setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const classes = useMemo(() => {
    if (!data?.fees) return [];
    const seen = new Map<string, { id: string; labelBn: string; labelEn: string; level: number }>();
    for (const f of data.fees) {
      if (!f.class_id || seen.has(f.class_id)) continue;
      seen.set(f.class_id, {
        id: f.class_id,
        labelBn: f.class_name_bn || 'শ্রেণি',
        labelEn: f.class_name_en || 'Class',
        level: f.class_level,
      });
    }
    return Array.from(seen.values()).sort((a, b) => a.level - b.level);
  }, [data]);

  const filteredFees = useMemo(() => {
    if (!data?.fees) return [];
    if (selectedClassId === 'all') return data.fees;
    return data.fees.filter((f) => !f.class_id || f.class_id === selectedClassId);
  }, [data, selectedClassId]);

  const groupedByFrequency = useMemo(() => {
    const order = ['one_time', 'monthly', 'per_exam', 'annual'];
    const groups = new Map<string, PublicFeeItem[]>();
    for (const f of filteredFees) {
      const key = order.includes(f.frequency) ? f.frequency : 'one_time';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(f);
    }
    return order
      .filter((k) => groups.has(k))
      .map((k) => ({ key: k, items: groups.get(k)! }));
  }, [filteredFees]);

  const sectionIcon = (key: string) => {
    if (key === 'monthly') return CalendarDays;
    if (key === 'per_exam') return BookOpenCheck;
    return Receipt;
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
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
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 text-xs font-medium text-amber-200/95">
              <span>{isEn ? 'Madanpur Rahmania High School' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="font-mono tabular-nums">EIIN: 112380</span>
              {data?.session?.name && (
                <>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span>
                    {isEn ? `Session ${data.session.name}` : `শিক্ষাবর্ষ ${data.session.name}`}
                  </span>
                </>
              )}
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.18] max-w-2xl mx-auto [text-wrap:balance]">
            {isEn ? (
              <>
                Tuition & <span className="font-serif italic font-normal text-amber-300">Fee Structure</span>
              </>
            ) : (
              <>
                ভর্তি ও <span className="font-serif italic font-normal text-amber-300">বেতন কাঠামো</span>
              </>
            )}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200/90 max-w-xl mx-auto leading-relaxed">
            {isEn
              ? 'Official published school fees synced directly with the school administration database.'
              : 'বিদ্যালয় প্রশাসনের ডাটাবেজ থেকে সরাসরি প্রকাশিত নির্ধারিত আবেদন ফি, মাসিক বেতন ও অন্যান্য ফি তালিকা।'}
          </p>
        </div>
      </section>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 -mt-16 pb-16 space-y-6">
        <div className="bg-white rounded-3xl shadow-[0_22px_60px_-20px_rgba(6,20,38,0.18)] border border-slate-200/70 overflow-hidden">
          {data?.admissionFee && (
            <div className="px-6 py-5 sm:px-10 bg-emerald-50/70 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-700 text-white shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {isEn ? 'Online Admission Application Fee' : 'অনলাইন ভর্তি আবেদন ফি'}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isEn
                      ? 'Payable via BanglaQR or cash at the school office counter.'
                      : 'বাংলা কিউআর অথবা স্কুল কাউন্টারে নগদ পরিশোধযোগ্য।'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-2xl font-black font-mono tabular-nums text-emerald-800">
                  ৳{formatAmount(data.admissionFee, isEn)}
                </span>
                <Link
                  href="/admission-portal"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{isEn ? 'Apply Now' : 'আবেদন করুন'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-10 space-y-8">
            {classes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedClassId('all')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    selectedClassId === 'all'
                      ? 'bg-[#0F2C59] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {isEn ? 'All Classes' : 'সকল শ্রেণি'}
                </button>
                {classes.map((cls) => (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setSelectedClassId(cls.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      selectedClassId === cls.id
                        ? 'bg-[#0F2C59] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {isEn ? cls.labelEn : cls.labelBn}
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                <RefreshCw className="w-6 h-6 animate-spin text-[#0F2C59]" />
                <span className="text-sm font-medium">
                  {isEn ? 'Loading published fee structure...' : 'ফি তালিকা লোড হচ্ছে...'}
                </span>
              </div>
            ) : groupedByFrequency.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F4F6FB] text-[#0F2C59] flex items-center justify-center">
                  <Wallet className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-lg font-bold text-slate-900">
                    {isEn
                      ? 'Fee schedule is available at the school office'
                      : 'বিস্তারিত ফি তালিকা বিদ্যালয় অফিসে সংরক্ষিত'}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'No class-wise fee items have been published online yet. Please contact the school office or visit in person for the latest approved fee chart.'
                      : 'অনলাইনে এখনো শ্রেণিভিত্তিক ফি কাঠামো প্রকাশ করা হয়নি। সর্বশেষ অনুমোদিত ফি তালিকা জানতে সরাসরি বিদ্যালয় অফিসে যোগাযোগ করুন।'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {data?.contactPhone && (
                    <a
                      href={`tel:${data.contactPhone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#0F2C59]" />
                      <span className="font-mono tabular-nums">{data.contactPhone}</span>
                    </a>
                  )}
                  <Link
                    href="/admission-portal"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>{isEn ? 'Go to Admission Portal' : 'ভর্তি পোর্টালে যান'}</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-9">
                {groupedByFrequency.map((group) => {
                  const GroupIcon = sectionIcon(group.key);
                  return (
                    <section key={group.key} className="space-y-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0F2C59]/8 text-[#0F2C59]">
                          <GroupIcon className="w-4 h-4" />
                        </span>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                          {frequencyMeta(group.key, isEn)}
                        </h2>
                        <span className="text-xs text-slate-400 tabular-nums">
                          · {isEn ? group.items.length : formatAmount(group.items.length, false)}{' '}
                          {isEn ? 'items' : 'টি খাত'}
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
                        {group.items.map((item) => (
                          <div
                            key={item.id}
                            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
                          >
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-slate-900">
                                {isEn
                                  ? item.title_en || item.title_bn
                                  : item.title_bn || item.title_en}
                              </div>
                              <div className="text-xs text-slate-500">
                                {item.class_name_bn || item.class_name_en
                                  ? isEn
                                    ? item.class_name_en || item.class_name_bn
                                    : item.class_name_bn || item.class_name_en
                                  : isEn
                                  ? 'All Classes'
                                  : 'সকল শ্রেণি'}
                                <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                                <span>{frequencyMeta(item.frequency, isEn)}</span>
                              </div>
                            </div>
                            <div className="text-base sm:text-lg font-black font-mono tabular-nums text-[#0F2C59]">
                              ৳{formatAmount(item.amount, isEn)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 flex items-start gap-4">
            <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
              <QrCode className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                {isEn ? 'BanglaQR Digital Payment' : 'বাংলা কিউআর (BanglaQR) পেমেন্ট'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {data?.banglaQrEnabled
                  ? isEn
                    ? 'Scan the official school BanglaQR code inside the Admission or Student Portal and submit your Transaction ID & Phone Number.'
                    : 'ভর্তি বা শিক্ষার্থী পোর্টালে QR কোড স্ক্যান করে ফি পরিশোধের পর ট্রানজেকশন আইডি ও ফোন নাম্বার জমা দিন।'
                  : isEn
                  ? 'BanglaQR online verification will be enabled by the administration soon.'
                  : 'অ্যাডমিন প্যানেল থেকে সক্রিয় করা হলে সরাসরি বাংলা কিউআর দিয়ে পেমেন্ট করা যাবে।'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 flex items-start gap-4">
            <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-slate-100 text-[#0F2C59] shrink-0">
              <Building2 className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                {isEn ? 'School Office Cash Counter' : 'বিদ্যালয় ক্যাশ কাউন্টার'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn
                  ? 'Guardians may pay any fee directly in cash at the school accounts counter during office hours and receive a printed receipt.'
                  : 'অফিস চলাকালীন সরাসরি বিদ্যালয়ের হিসাব শাখা কাউন্টারে নগদ ফি পরিশোধ করে অফিসিয়াল রসিদ সংগ্রহ করা যাবে।'}
              </p>
            </div>
          </div>
        </div>

        {data?.paymentInstructionsBn?.trim() && (
          <div className="bg-white rounded-2xl border border-slate-200/70 px-6 py-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
            <Info className="w-4 h-4 text-[#0F2C59] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{data.paymentInstructionsBn}</p>
          </div>
        )}

        <div className="bg-[#0F2C59] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">
              {isEn ? 'Ready to apply for admission?' : 'অনলাইনে ভর্তি আবেদন করতে প্রস্তুত?'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200/90 mt-1">
              {isEn
                ? 'Complete the 5-step online application and get your instant Tracking ID and receipt.'
                : 'মাত্র ৫টি সহজ ধাপে আবেদন সম্পন্ন করে তাৎক্ষণিক ট্র্যাকিং নম্বর ও প্রিন্ট রসিদ সংগ্রহ করুন।'}
            </p>
          </div>
          <Link
            href="/admission-portal"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-4 h-4" />
            <span>{isEn ? 'Start Application' : 'ভর্তি আবেদন শুরু করুন'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
