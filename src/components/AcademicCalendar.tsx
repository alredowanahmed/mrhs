'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { formatDate } from '@/lib/utils';
import { getSchoolData, EventRecord } from '@/lib/data/school-store';
import { subscribeToTable } from '@/lib/supabase/realtime';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Clock,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface AcademicCalendarProps {
  isHighlight?: boolean;
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const BN_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toLocaleDigits(val: number | string, locale: 'bn' | 'en'): string {
  const str = String(val);
  if (locale !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function classifyEventType(event: EventRecord): 'exam' | 'holiday' | 'event' {
  const text = `${event.title_bn} ${event.title_en} ${event.description_bn || ''} ${event.description_en || ''}`.toLowerCase();
  if (
    text.includes('পরীক্ষা') ||
    text.includes('exam') ||
    text.includes('test') ||
    text.includes('মূল্যায়ন') ||
    text.includes('ssc')
  ) {
    return 'exam';
  }
  if (
    text.includes('ছুটি') ||
    text.includes('holiday') ||
    text.includes('vacation') ||
    text.includes('বন্ধ')
  ) {
    return 'holiday';
  }
  return 'event';
}

export function AcademicCalendar({ isHighlight = false }: AcademicCalendarProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'upcoming'>('calendar');
  const [typeFilter, setTypeFilter] = useState<'all' | 'exam' | 'holiday' | 'event'>('all');

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedIsoDate, setSelectedIsoDate] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const data = await getSchoolData<EventRecord>('events', { throwOnError: true });
      setFetchError(null);
      setEvents(data.filter((ev) => ev.status !== 'cancelled'));
    } catch (err: any) {
      setFetchError(err?.message || 'Failed to load academic calendar');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function runInitialLoad() {
      try {
        const data = await getSchoolData<EventRecord>('events', { throwOnError: true });
        if (!isMounted) return;
        setFetchError(null);
        setEvents(data.filter((ev) => ev.status !== 'cancelled'));
      } catch (err: any) {
        if (!isMounted) return;
        setFetchError(err?.message || 'Failed to load academic calendar');
        setEvents([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void runInitialLoad();
    const unsub = subscribeToTable('events', () => {
      if (isMounted) void loadEvents();
    });
    return () => {
      isMounted = false;
      unsub();
    };
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    if (typeFilter === 'all') return events;
    return events.filter((ev) => classifyEventType(ev) === typeFilter);
  }, [events, typeFilter]);

  const upcomingEvents = useMemo(() => {
    const todayIso = toIsoDate(new Date());
    const upcoming = filteredEvents.filter((ev) => {
      const endIso = (ev.end_date || ev.start_date || '').slice(0, 10);
      return endIso >= todayIso;
    });
    const source = upcoming.length > 0 ? upcoming : filteredEvents;
    return [...source].sort((a, b) => a.start_date.localeCompare(b.start_date));
  }, [filteredEvents]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ date: Date | null; iso: string | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ date: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ date: d, iso: toIsoDate(d) });
    }
    return cells;
  }, [currentMonth]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventRecord[]>();
    for (const ev of filteredEvents) {
      const startIso = (ev.start_date || '').slice(0, 10);
      const endIso = (ev.end_date || ev.start_date || '').slice(0, 10);
      if (!startIso) continue;

      const start = new Date(`${startIso}T00:00:00`);
      const end = new Date(`${endIso}T00:00:00`);
      if (Number.isNaN(start.getTime())) continue;

      const safeEnd = Number.isNaN(end.getTime()) || end < start ? start : end;
      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= safeEnd && guard < 62) {
        const key = toIsoDate(cursor);
        const existing = map.get(key) || [];
        existing.push(ev);
        map.set(key, existing);
        cursor.setDate(cursor.getDate() + 1);
        guard++;
      }
    }
    return map;
  }, [filteredEvents]);

  const monthEvents = useMemo(() => {
    const ym = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
    return filteredEvents.filter((ev) => {
      const s = (ev.start_date || '').slice(0, 7);
      const e = (ev.end_date || ev.start_date || '').slice(0, 7);
      return s === ym || e === ym || (s < ym && e > ym);
    });
  }, [filteredEvents, currentMonth]);

  const selectedDayEvents = useMemo(() => {
    if (!selectedIsoDate) return monthEvents;
    return eventsByDate.get(selectedIsoDate) || [];
  }, [selectedIsoDate, eventsByDate, monthEvents]);

  const todayIso = toIsoDate(new Date());

  const getTypeLabel = (type: 'exam' | 'holiday' | 'event') => {
    if (type === 'exam') return isEn ? 'Examination' : 'পরীক্ষা';
    if (type === 'holiday') return isEn ? 'Holiday' : 'সরকারি ছুটি';
    return isEn ? 'Academic Event' : 'একাডেমিক কার্যক্রম';
  };

  if (isHighlight) {
    const previewEvents = upcomingEvents.slice(0, 3);
    return (
      <section id="academic-calendar" className="py-14 md:py-18 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-800 mb-1">
                {isEn ? 'Academic Schedule · Live Calendar' : 'শিক্ষাপঞ্জি ও পরীক্ষা সূচি · সরাসরি ডাটাবেজ'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {isEn ? (
                  <>
                    Academic <span className="font-serif italic font-normal text-amber-800">Calendar & Events</span>
                  </>
                ) : (
                  <>
                    একাডেমিক ক্যালেন্ডার ও <span className="font-serif italic font-normal text-amber-800">কার্যক্রম সূচি</span>
                  </>
                )}
              </h2>
            </div>
            <Link
              href="/academics#academic-calendar"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{isEn ? `Full Academic Calendar (${events.length})` : `পূর্ণাঙ্গ একাডেমিক ক্যালেন্ডার (${toLocaleDigits(events.length, locale)})`}</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-5 animate-pulse space-y-2.5">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : fetchError ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
              <p className="text-sm text-slate-600">
                {isEn ? 'Unable to load academic calendar events right now.' : 'একাডেমিক ক্যালেন্ডারের তথ্য লোড করা যায়নি।'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  void loadEvents();
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2C59] text-white text-xs font-semibold rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isEn ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
              </button>
            </div>
          ) : previewEvents.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
              <CalendarIcon className="w-9 h-9 text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-600">
                {isEn
                  ? 'No upcoming academic calendar events are currently scheduled.'
                  : 'বর্তমানে কোনো আসন্ন পরীক্ষা, ছুটি বা একাডেমিক ইভেন্ট নির্ধারিত নেই।'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {previewEvents.map((ev) => {
                const evType = classifyEventType(ev);
                return (
                  <div
                    key={ev.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-2 tabular-nums">
                        <span className="font-semibold text-sky-800">{getTypeLabel(evType)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(ev.start_date, locale)}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {isEn ? ev.title_en || ev.title_bn : ev.title_bn || ev.title_en}
                      </h3>
                      {(ev.description_bn || ev.description_en) && (
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {isEn ? ev.description_en || ev.description_bn : ev.description_bn || ev.description_en}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 mt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{ev.location || (isEn ? 'School Campus' : 'বিদ্যালয় প্রাঙ্গণ')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section id="academic-calendar" className="py-16 md:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & View Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-800 mb-1">
              {isEn ? 'Official Academic Calendar · Real-time Database' : 'প্রাতিষ্ঠানিক শিক্ষাপঞ্জি · সরাসরি ডাটাবেজ'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {isEn ? (
                <>
                  Academic <span className="font-serif italic font-normal text-amber-800">Calendar & Dates</span>
                </>
              ) : (
                <>
                  বার্ষিক শিক্ষাপঞ্জি, পরীক্ষা ও <span className="font-serif italic font-normal text-amber-800">ছুটির তালিকা</span>
                </>
              )}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              {isEn
                ? 'Browse published school examinations, official holidays, and co-curricular academic dates by month or upcoming timeline.'
                : 'বিদ্যালয়ের অনুমোদিত পরীক্ষা, সরকারি ছুটি ও গুরুত্বপূর্ণ একাডেমিক কার্যক্রমের মাসভিত্তিক ও আসন্ন সময়সূচি।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Type Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', bn: 'সকল', en: 'All' },
                  { id: 'exam', bn: 'পরীক্ষা', en: 'Exams' },
                  { id: 'holiday', bn: 'ছুটি', en: 'Holidays' },
                  { id: 'event', bn: 'অনুষ্ঠান', en: 'Events' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === tab.id
                      ? 'bg-white text-[#0F2C59] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isEn ? tab.en : tab.bn}
                </button>
              ))}
            </div>

            {/* Monthly / Upcoming Switch */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-[#0F2C59] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isEn ? 'Monthly View' : 'মাসিক ক্যালেন্ডার'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('upcoming')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'upcoming'
                    ? 'bg-[#0F2C59] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isEn ? `Upcoming (${upcomingEvents.length})` : `আসন্ন সূচি (${toLocaleDigits(upcomingEvents.length, locale)})`}
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
            <div className="h-6 bg-slate-200 rounded w-1/4" />
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="h-14 bg-slate-200 rounded-lg" />
              ))}
            </div>
          </div>
        ) : fetchError ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10 text-center">
            <CalendarIcon className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">
              {isEn ? 'Failed to load academic calendar events.' : 'ডাটাবেজ থেকে একাডেমিক ক্যালেন্ডার লোড করা যায়নি।'}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                void loadEvents();
              }}
              className="mt-4 inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-4 py-2 rounded-lg text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Retry' : 'পুনরায় চেষ্টা করুন'}</span>
            </button>
          </div>
        ) : viewMode === 'calendar' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Monthly Calendar Grid */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-slate-900 tabular-nums">
                  {isEn
                    ? `${EN_MONTHS[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`
                    : `${BN_MONTHS[currentMonth.getMonth()]} ${toLocaleDigits(currentMonth.getFullYear(), 'bn')}`}
                </h3>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                      setSelectedIsoDate(null);
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    {isEn ? 'Today' : 'আজ'}
                  </button>
                  <button
                    type="button"
                    aria-label={isEn ? 'Previous month' : 'আগের মাস'}
                    onClick={() => {
                      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
                      setSelectedIsoDate(null);
                    }}
                    className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={isEn ? 'Next month' : 'পরের মাস'}
                    onClick={() => {
                      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
                      setSelectedIsoDate(null);
                    }}
                    className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-xs font-semibold text-slate-500">
                {(isEn ? EN_WEEKDAYS : BN_WEEKDAYS).map((dayName) => (
                  <div key={dayName} className="py-1.5">
                    {dayName}
                  </div>
                ))}
              </div>

              {/* Calendar Cells */}
              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell, idx) => {
                  if (!cell.date || !cell.iso) {
                    return <div key={`empty-${idx}`} className="h-12 sm:h-14 rounded-lg bg-slate-50/50" />;
                  }
                  const dayEvents = eventsByDate.get(cell.iso) || [];
                  const hasEvents = dayEvents.length > 0;
                  const isToday = cell.iso === todayIso;
                  const isSelected = cell.iso === selectedIsoDate;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedIsoDate(isSelected ? null : cell.iso)}
                      className={`h-12 sm:h-14 rounded-lg border text-left p-1.5 sm:p-2 flex flex-col justify-between transition-colors cursor-pointer tabular-nums ${
                        isSelected
                          ? 'bg-[#0F2C59] text-white border-[#0F2C59]'
                          : hasEvents
                            ? 'bg-amber-50/70 border-amber-200 hover:border-amber-400 text-slate-900'
                            : isToday
                              ? 'bg-sky-50 border-sky-300 text-[#0F2C59]'
                              : 'bg-white border-slate-100 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="text-xs font-bold leading-none">
                        {toLocaleDigits(cell.date.getDate(), locale)}
                      </span>
                      {hasEvents && (
                        <span
                          className={`text-[10px] font-semibold truncate w-full ${
                            isSelected ? 'text-amber-300' : 'text-amber-800'
                          }`}
                        >
                          {toLocaleDigits(dayEvents.length, locale)} {isEn ? 'ev' : 'টি'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day / Month Events Detail Panel */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedIsoDate
                      ? formatDate(selectedIsoDate, locale)
                      : isEn
                        ? `${EN_MONTHS[currentMonth.getMonth()]} Schedule`
                        : `${BN_MONTHS[currentMonth.getMonth()]} মাসের তালিকা`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {isEn
                      ? `${selectedDayEvents.length} record(s)`
                      : `${toLocaleDigits(selectedDayEvents.length, 'bn')}টি নির্ধারিত কার্যক্রম`}
                  </p>
                </div>
                {selectedIsoDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedIsoDate(null)}
                    className="text-xs font-semibold text-sky-800 hover:underline cursor-pointer"
                  >
                    {isEn ? 'Show whole month' : 'পুরো মাস দেখুন'}
                  </button>
                )}
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm text-slate-600">
                    {isEn
                      ? 'No scheduled exams, holidays, or events for this selection.'
                      : 'এই তারিখ বা মাসে কোনো নির্ধারিত পরীক্ষা, ছুটি বা ইভেন্ট নেই।'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {selectedDayEvents.map((ev) => {
                    const evType = classifyEventType(ev);
                    return (
                      <div key={ev.id} className="bg-white border border-slate-200 rounded-xl p-4">
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1 tabular-nums">
                          <span className="font-semibold text-sky-800">{getTypeLabel(evType)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatDate(ev.start_date, locale)}
                            {ev.end_date && ev.end_date !== ev.start_date
                              ? ` – ${formatDate(ev.end_date, locale)}`
                              : ''}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {isEn ? ev.title_en || ev.title_bn : ev.title_bn || ev.title_en}
                        </h4>
                        {(ev.description_bn || ev.description_en) && (
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {isEn ? ev.description_en || ev.description_bn : ev.description_bn || ev.description_en}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{ev.location || (isEn ? 'School Campus' : 'বিদ্যালয় প্রাঙ্গণ')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Upcoming Events List View */
          <div className="space-y-4">
            {upcomingEvents.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center">
                <CalendarIcon className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-600">
                  {isEn
                    ? 'No upcoming academic calendar records found.'
                    : 'বর্তমানে কোনো আসন্ন পরীক্ষা, ছুটি বা একাডেমিক ইভেন্ট পাওয়া যায়নি।'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcomingEvents.map((ev) => {
                  const evType = classifyEventType(ev);
                  return (
                    <div
                      key={ev.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2 tabular-nums">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sky-800">{getTypeLabel(evType)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {formatDate(ev.start_date, locale)}
                              {ev.end_date && ev.end_date !== ev.start_date
                                ? ` – ${formatDate(ev.end_date, locale)}`
                                : ''}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 capitalize">
                            {ev.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {isEn ? ev.title_en || ev.title_bn : ev.title_bn || ev.title_en}
                        </h3>
                        {(ev.description_bn || ev.description_en) && (
                          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                            {isEn ? ev.description_en || ev.description_bn : ev.description_bn || ev.description_en}
                          </p>
                        )}
                      </div>
                      <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{ev.location || (isEn ? 'School Campus' : 'বিদ্যালয় প্রাঙ্গণ')}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{ev.start_date.slice(0, 10)}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
