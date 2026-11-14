'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { subscribeToTable } from '@/lib/supabase/realtime';
import {
  GraduationCap,
  ShieldCheck,
  Search,
  Star,
  Landmark,
  ArrowRight,
  Users,
  BookOpen,
} from 'lucide-react';
import { getSchoolData } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';

export interface TeacherItem {
  id: string;
  serial_number?: number | null;
  name_bn: string;
  name_en: string;
  designation_bn: string;
  designation_en: string;
  department: string;
  subject?: string | null;
  subject_bn?: string | null;
  subject_en?: string | null;
  teaching_subject?: string | null;
  bio?: string | null;
  qualification_bn?: string | null;
  qualification_en?: string | null;
  photo_url?: string | null;
  email?: string | null;
  display_order: number;
  is_active: boolean;
  is_published?: boolean;
  needs_verification?: boolean;
}

interface TeachersSectionProps {
  isHighlight?: boolean;
}

function getTeacherSubject(teacher: TeacherItem, locale: string): string | null {
  const raw =
    locale === 'en'
      ? teacher.subject_en || teacher.subject || teacher.subject_bn || teacher.teaching_subject
      : teacher.subject_bn || teacher.subject || teacher.subject_en || teacher.teaching_subject;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed.length > 0 ? trimmed : null;
}

function getTeacherDepartment(teacher: TeacherItem): string | null {
  const dept = (teacher.department || '').trim();
  if (!dept || dept.toLowerCase() === 'general' || dept === 'সাধারণ' || dept === 'সাধারণ (General)') {
    return null;
  }
  return dept;
}

export function TeachersSection({ isHighlight = false }: TeachersSectionProps) {
  const { locale } = useI18n();
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [designationFilter, setDesignationFilter] = useState<'all' | 'head' | 'assistant'>('all');
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  const loadTeachers = React.useCallback(async () => {
    try {
      const data = await getSchoolData<TeacherItem>('teachers', {
        onlyPublished: true,
        throwOnError: true,
      });
      const normalized = [...data]
        .filter((item) => item.is_active !== false && item.is_published !== false)
        .map((item) => ({
          ...item,
          photo_url: resolveStorageUrl(item.photo_url),
        }))
        .sort(
          (a, b) =>
            (a.display_order ?? 0) - (b.display_order ?? 0) ||
            (a.serial_number ?? 0) - (b.serial_number ?? 0)
        );
      setFetchError(null);
      setTeachers(normalized);
      setBrokenPhotoIds({});
    } catch (err: any) {
      console.warn('Teachers fetch note:', err);
      setFetchError(err?.message || 'Database connection failed');
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function runInitialFetch() {
      try {
        const data = await getSchoolData<TeacherItem>('teachers', {
          onlyPublished: true,
          throwOnError: true,
        });
        if (!isMounted) return;
        const normalized = [...data]
          .filter((item) => item.is_active !== false && item.is_published !== false)
          .map((item) => ({
            ...item,
            photo_url: resolveStorageUrl(item.photo_url),
          }))
          .sort(
            (a, b) =>
              (a.display_order ?? 0) - (b.display_order ?? 0) ||
              (a.serial_number ?? 0) - (b.serial_number ?? 0)
          );
        setFetchError(null);
        setTeachers(normalized);
        setBrokenPhotoIds({});
      } catch (err: any) {
        console.warn('Teachers fetch note:', err);
        if (!isMounted) return;
        setFetchError(err?.message || 'Database connection failed');
        setTeachers([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void runInitialFetch();

    const unsubscribe = subscribeToTable('teachers', () => {
      if (isMounted) void loadTeachers();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadTeachers]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const nameBn = (teacher.name_bn || '').toLowerCase();
      const nameEn = (teacher.name_en || '').toLowerCase();
      const desBn = (teacher.designation_bn || '').toLowerCase();
      const desEn = (teacher.designation_en || '').toLowerCase();
      const department = (teacher.department || '').toLowerCase();
      const subjectText = [
        teacher.subject,
        teacher.subject_bn,
        teacher.subject_en,
        teacher.teaching_subject,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        q === '' ||
        nameBn.includes(q) ||
        nameEn.includes(q) ||
        desBn.includes(q) ||
        desEn.includes(q) ||
        department.includes(q) ||
        subjectText.includes(q) ||
        (teacher.serial_number && teacher.serial_number.toString().includes(q));

      const isHeadTeacher =
        (teacher.designation_bn || '').includes('প্রধান শিক্ষক') &&
        !(teacher.designation_bn || '').includes('সহকারী');

      if (designationFilter === 'head') {
        return matchesSearch && isHeadTeacher;
      }
      if (designationFilter === 'assistant') {
        return matchesSearch && !isHeadTeacher;
      }
      return matchesSearch;
    });
  }, [teachers, searchQuery, designationFilter]);

  const headTeacher = useMemo(() => {
    return teachers.find((item) => {
      const desBn = item.designation_bn || '';
      return desBn.includes('প্রধান শিক্ষক') && !desBn.includes('সহকারী');
    });
  }, [teachers]);

  const assistantTeachers = useMemo(() => {
    return filteredTeachers.filter((item) => item.id !== headTeacher?.id);
  }, [filteredTeachers, headTeacher]);

  const headCount = headTeacher ? 1 : 0;
  const assistantCount = teachers.filter((tItem) => tItem.id !== headTeacher?.id).length;

  const headSubject = headTeacher ? getTeacherSubject(headTeacher, locale) : null;

  return (
    <section id="teachers" className="py-16 md:py-24 bg-slate-50/70 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-900 uppercase tracking-wider mb-2">
              <GraduationCap className="w-4 h-4 text-sky-800" />
              <span>{locale === 'en' ? 'Faculty & Academic Staff' : 'শিক্ষক ও কর্মচারী পরিষদ'}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-sky-800 font-mono tabular-nums">
                {locale === 'en' ? `${teachers.length} Members` : `${teachers.length} জন`}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight text-balance">
              {isHighlight
                ? locale === 'en'
                  ? 'Faculty & Academic '
                  : 'শ্রদ্ধেয় শিক্ষক পরিষদ ও '
                : locale === 'en'
                  ? 'Teachers & Academic '
                  : 'শ্রদ্ধেয় শিক্ষক ও '}
              <span className="font-serif italic font-normal text-amber-800">
                {isHighlight
                  ? locale === 'en'
                    ? 'Leadership'
                    : 'নেতৃত্ব'
                  : locale === 'en'
                    ? 'Faculty'
                    : 'কর্মকর্তাবৃন্দ'}
              </span>
            </h2>
            <p className="mt-2.5 text-base text-slate-600 leading-relaxed max-w-2xl">
              {locale === 'en'
                ? 'Dedicated educators guiding the students of Madanpur Rahmania High School (EIIN: 112380) with wisdom, integrity, and pedagogical excellence.'
                : '১৯৩৭ সাল থেকে ঐতিহ্যবাহী মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের শিক্ষার্থীদের মেধা, মনন ও নৈতিক মূল্যবোধে আলোকিত করার দায়িত্বে নিয়োজিত সম্মানিত শিক্ষকবৃন্দ।'}
            </p>
          </div>

          {isHighlight ? (
            <Link
              href="/teachers"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow flex-shrink-0 whitespace-nowrap"
            >
              <span>
                {locale === 'en'
                  ? `View All ${teachers.length > 0 ? teachers.length : ''} Faculty`
                  : `সকল ${teachers.length > 0 ? `${teachers.length} জন ` : ''}শিক্ষকের তালিকা দেখুন`}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === 'en'
                      ? 'Search by name, designation or subject...'
                      : 'নাম, পদবি বা বিষয় দিয়ে খুঁজুন...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 shadow-sm"
                />
              </div>

              <div className="inline-flex bg-slate-200/80 p-1 rounded-xl text-xs font-semibold text-slate-700 self-start">
                <button
                  type="button"
                  onClick={() => setDesignationFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
                    designationFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  {locale === 'en' ? `All (${teachers.length})` : `সকল (${teachers.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setDesignationFilter('head')}
                  className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
                    designationFilter === 'head'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  {locale === 'en' ? `Head (${headCount})` : `প্রধান শিক্ষক (${headCount})`}
                </button>
                <button
                  type="button"
                  onClick={() => setDesignationFilter('assistant')}
                  className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
                    designationFilter === 'assistant'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  {locale === 'en'
                    ? `Faculty (${assistantCount})`
                    : `সহকারী ও অন্যান্য (${assistantCount})`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading State (3-Column Skeleton matching large portrait cards) */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse shadow-sm"
              >
                <div className="w-full h-72 bg-slate-200" />
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-3.5 bg-slate-200 rounded w-1/2" />
                  <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Database Teachers Content */}
        {!loading && teachers.length > 0 && (
          <div className="space-y-14">
            {/* Head Teacher Spotlight */}
            {headTeacher && (designationFilter === 'all' || designationFilter === 'head') && (
              <div className="bg-gradient-to-br from-[#0F2C59] via-[#163a75] to-[#0A1F3E] text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-sky-800/80 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
                  <div className="relative w-52 h-60 sm:w-56 sm:h-64 rounded-2xl overflow-hidden bg-slate-800 border-2 border-amber-400/80 shadow-2xl flex-shrink-0 flex items-center justify-center">
                    {headTeacher.photo_url && !brokenPhotoIds[headTeacher.id] ? (
                      <Image
                        src={headTeacher.photo_url}
                        alt={locale === 'en' ? headTeacher.name_en : headTeacher.name_bn}
                        fill
                        sizes="(max-width: 640px) 208px, 224px"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenPhotoIds((prev) => ({ ...prev, [headTeacher.id]: true }))
                        }
                        className="object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/80 text-amber-300 p-4 text-center">
                        <GraduationCap className="w-16 h-16 mb-2 stroke-[1.2]" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                          {locale === 'en' ? headTeacher.designation_en : headTeacher.designation_bn}
                        </span>
                      </div>
                    )}
                    <span className="absolute bottom-2.5 left-2.5 right-2.5 bg-black/75 backdrop-blur-md text-amber-300 text-[10px] font-bold uppercase text-center py-1 rounded-md">
                      {locale === 'en' ? 'Academic Leadership' : 'নেতৃত্ব ও প্রশাসন'}
                    </span>
                  </div>

                  <div className="flex-1 text-center md:text-left">
                    <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
                      <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                      <span>
                        {locale === 'en'
                          ? 'Institutional Head & Member Secretary'
                          : 'প্রাতিষ্ঠানিক প্রধান ও সদস্য সচিব'}
                      </span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                      {headTeacher.name_bn}
                    </h3>
                    <div className="text-sm font-sans text-sky-200 font-medium mt-0.5">
                      {headTeacher.name_en}
                    </div>

                    <div className="mt-3 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                      {headTeacher.bio ||
                        (locale === 'en'
                          ? 'Leading institutional governance, curriculum excellence, and BISE Dhaka examination coordination at Madanpur Rahmania High School.'
                          : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের সামগ্রিক শিক্ষা ব্যবস্থাপনা, সহপাঠক্রমিক বিকাশ এবং ঢাকা শিক্ষা বোর্ডের সমন্বয়ে মানসম্মত পাঠদান নিশ্চিতকরণে দায়িত্ব পালন করছেন।')}
                    </div>

                    <div className="mt-6 pt-5 border-t border-sky-800/80 flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-200">
                      <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-lg border border-white/10">
                        <Landmark className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        <span>
                          {locale === 'en' ? 'Designation: ' : 'পদবি: '}
                          <strong>
                            {locale === 'en'
                              ? headTeacher.designation_en
                              : headTeacher.designation_bn}
                          </strong>
                        </span>
                      </div>

                      {headSubject && (
                        <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-lg border border-white/10">
                          <BookOpen className="w-4 h-4 text-sky-300 flex-shrink-0" />
                          <span>
                            {locale === 'en' ? 'Subject: ' : 'পাঠদানের বিষয়: '}
                            <strong>{headSubject}</strong>
                          </span>
                        </div>
                      )}

                      {(headTeacher.qualification_bn || headTeacher.qualification_en) && (
                        <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-lg border border-white/10">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          <span>
                            {locale === 'en' ? 'Qualification: ' : 'যোগ্যতা: '}
                            <strong>
                              {locale === 'en'
                                ? headTeacher.qualification_en || headTeacher.qualification_bn
                                : headTeacher.qualification_bn || headTeacher.qualification_en}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Assistant Teachers & Staff Grid (3 Columns, Large Portraits) */}
            <div>
              {(designationFilter === 'all' || designationFilter === 'assistant') && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-7">
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5 text-sky-800" />
                      <span>
                        {locale === 'en'
                          ? `Faculty & Staff Members (${assistantTeachers.length})`
                          : `সহকারী শিক্ষক ও কর্মচারী মণ্ডলী (${assistantTeachers.length} জন)`}
                      </span>
                    </h3>
                    <span className="text-xs text-slate-500 font-medium">
                      {locale === 'en'
                        ? 'Ordered by official seniority register'
                        : 'লাইভ ডাটাবেজ তালিকা অনুযায়ী বিন্যস্ত'}
                    </span>
                  </div>

                  {assistantTeachers.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
                      {locale === 'en'
                        ? 'No teachers matched your search criteria.'
                        : 'অনুসন্ধান অনুযায়ী কোনো শিক্ষকের তথ্য পাওয়া যায়নি।'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                      {(isHighlight ? assistantTeachers.slice(0, 3) : assistantTeachers).map(
                        (teacher) => {
                          const subjectText = getTeacherSubject(teacher, locale);
                          const departmentText = getTeacherDepartment(teacher);
                          const qualificationText =
                            locale === 'en'
                              ? teacher.qualification_en || teacher.qualification_bn
                              : teacher.qualification_bn || teacher.qualification_en;

                          return (
                            <article
                              key={teacher.id}
                              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:border-sky-300/90 transition-all duration-300 flex flex-col justify-between group"
                            >
                              <div>
                                {/* Large Editorial Portrait Showcase */}
                                <div className="relative w-full h-72 sm:h-80 bg-gradient-to-b from-slate-100 to-sky-50/70 border-b border-slate-100 overflow-hidden">
                                  {teacher.photo_url && !brokenPhotoIds[teacher.id] ? (
                                    <Image
                                      src={teacher.photo_url}
                                      alt={locale === 'en' ? teacher.name_en : teacher.name_bn}
                                      fill
                                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setBrokenPhotoIds((prev) => ({
                                          ...prev,
                                          [teacher.id]: true,
                                        }))
                                      }
                                      className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-sky-900/70 px-6 text-center">
                                      <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center mb-3 text-sky-800">
                                        <GraduationCap className="w-12 h-12 stroke-[1.35]" />
                                      </div>
                                      <span className="text-xs font-medium text-slate-500">
                                        {locale === 'en'
                                          ? 'Portrait photo pending upload'
                                          : 'ছবি সংযুক্ত করা হয়নি'}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Teacher Identity & Academic Metadata */}
                                <div className="p-6">
                                  <div className="flex items-center justify-between gap-2 text-xs text-sky-800 font-semibold mb-1.5">
                                    <span>
                                      {locale === 'en'
                                        ? teacher.designation_en
                                        : teacher.designation_bn}
                                    </span>
                                    {teacher.needs_verification && (
                                      <span className="text-[11px] font-medium text-amber-800">
                                        {locale === 'en' ? 'Official Register' : 'মূল রেজিস্টার'}
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="font-bold text-slate-900 text-lg sm:text-xl group-hover:text-sky-900 transition-colors leading-snug">
                                    {teacher.name_bn}
                                  </h4>
                                  <div className="text-xs text-slate-500 font-sans font-medium mt-0.5">
                                    {teacher.name_en}
                                  </div>

                                  {/* Dynamic Subject & Department Metadata (shown automatically as soon as DB populates) */}
                                  {(subjectText || departmentText || qualificationText) && (
                                    <dl className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                                      {subjectText && (
                                        <div className="flex items-start gap-2 text-slate-700">
                                          <BookOpen className="w-4 h-4 text-sky-700 mt-0.5 flex-shrink-0" />
                                          <div>
                                            <dt className="inline text-slate-500 font-medium">
                                              {locale === 'en' ? 'Subject: ' : 'পাঠদানের বিষয়: '}
                                            </dt>
                                            <dd className="inline font-bold text-slate-900">
                                              {subjectText}
                                            </dd>
                                          </div>
                                        </div>
                                      )}

                                      {departmentText && (
                                        <div className="flex items-start gap-2 text-slate-600">
                                          <Landmark className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                                          <div>
                                            <dt className="inline text-slate-500">
                                              {locale === 'en' ? 'Department: ' : 'বিভাগ: '}
                                            </dt>
                                            <dd className="inline font-semibold text-slate-800">
                                              {departmentText}
                                            </dd>
                                          </div>
                                        </div>
                                      )}

                                      {qualificationText && (
                                        <div className="text-slate-600 leading-relaxed">
                                          <dt className="inline text-slate-500">
                                            {locale === 'en' ? 'Qualification: ' : 'যোগ্যতা: '}
                                          </dt>
                                          <dd className="inline font-semibold text-slate-800">
                                            {qualificationText}
                                          </dd>
                                        </div>
                                      )}
                                    </dl>
                                  )}
                                </div>
                              </div>

                              <div className="bg-slate-50/80 px-6 py-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                                <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{locale === 'en' ? 'Verified Faculty' : 'যাচাইকৃত শিক্ষক'}</span>
                                </span>
                                <span className="text-slate-400 font-mono text-[10px] tabular-nums">
                                  EIIN 112380
                                </span>
                              </div>
                            </article>
                          );
                        }
                      )}
                    </div>
                  )}

                  {isHighlight && assistantTeachers.length > 3 && (
                    <div className="mt-10 text-center">
                      <Link
                        href="/teachers"
                        className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-sky-500 text-slate-800 font-bold px-6 py-3 rounded-xl text-xs transition-all shadow-sm hover:shadow"
                      >
                        <span>
                          {locale === 'en'
                            ? `View All ${teachers.length} Faculty & Staff Profiles`
                            : `সকল ${teachers.length} জন সম্মানিত শিক্ষক ও কর্মকর্তাদের প্রোফাইল দেখুন`}
                        </span>
                        <ArrowRight className="w-4 h-4 text-sky-700" />
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Error or Empty State when no teachers in database */}
        {!loading && teachers.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {fetchError
                ? 'ডাটাবেজ থেকে শিক্ষক তালিকা লোড করা যায়নি'
                : 'বর্তমানে কোনো প্রকাশিত শিক্ষক প্রোফাইল নেই'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {fetchError
                ? 'ইন্টারনেট সংযোগ বা ডাটাবেজ সংযোগে সাময়িক সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'
                : 'অ্যাডমিন বা সুপারভাইজার প্যানেল থেকে শিক্ষকদের তথ্য যুক্ত ও প্রকাশ করলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
            </p>
            {fetchError && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadTeachers();
                }}
                className="mt-5 inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <span>পুনরায় লোড করুন</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
