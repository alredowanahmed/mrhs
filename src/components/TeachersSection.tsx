'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { subscribeToTable } from '@/lib/supabase/realtime';
import {
  GraduationCap,
  Phone,
  ShieldCheck,
  Search,
  Star,
  Landmark,
  ArrowRight,
  Users,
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
  bio?: string | null;
  qualification_bn?: string | null;
  qualification_en?: string | null;
  photo_url?: string | null;
  phone?: string | null;
  mobile_number?: string | null;
  email?: string | null;
  display_order: number;
  is_active: boolean;
  is_published?: boolean;
  needs_verification?: boolean;
}

interface TeachersSectionProps {
  isHighlight?: boolean;
}

export function TeachersSection({ isHighlight = false }: TeachersSectionProps) {
  const { locale } = useI18n();
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [designationFilter, setDesignationFilter] = useState<'all' | 'head' | 'assistant'>('all');
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let isMounted = true;

    async function loadTeachers() {
      try {
        const data = await getSchoolData<TeacherItem>('teachers', { onlyPublished: true });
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
        setTeachers(normalized);
        setBrokenPhotoIds({});
      } catch (err) {
        console.warn('Teachers fetch note:', err);
        if (isMounted) setTeachers([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadTeachers();

    const unsubscribe = subscribeToTable('teachers', () => {
      loadTeachers();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((teacher) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        teacher.name_bn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        teacher.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (teacher.serial_number && teacher.serial_number.toString().includes(searchQuery.trim())) ||
        (teacher.subject && teacher.subject.toLowerCase().includes(searchQuery.toLowerCase()));

      const isHeadTeacher =
        teacher.designation_bn.includes('প্রধান শিক্ষক') &&
        !teacher.designation_bn.includes('সহকারী');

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
    return teachers.find(
      (item) =>
        item.designation_bn.includes('প্রধান শিক্ষক') &&
        !item.designation_bn.includes('সহকারী')
    );
  }, [teachers]);

  const assistantTeachers = useMemo(() => {
    return filteredTeachers.filter((item) => item.id !== headTeacher?.id);
  }, [filteredTeachers, headTeacher]);

  const headCount = headTeacher ? 1 : 0;
  const assistantCount = teachers.filter((tItem) => tItem.id !== headTeacher?.id).length;

  return (
    <section id="teachers" className="py-16 md:py-24 bg-slate-50/60 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-sky-900 bg-sky-100/80 border border-sky-200/80 px-3 py-1 rounded-full uppercase tracking-wider mb-3">
              <GraduationCap className="w-4 h-4 text-sky-800" />
              <span>{locale === 'en' ? 'Faculty & Academic Staff' : 'শিক্ষক ও কর্মচারী পরিষদ'}</span>
              <span className="text-sky-700 font-mono font-bold">({teachers.length} জন)</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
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
            <p className="mt-2 text-base text-slate-600 leading-relaxed">
              {locale === 'en'
                ? 'Dedicated educators guiding the students of Madanpur Rahmania High School (EIIN: 112380) with wisdom, integrity, and pedagogical excellence.'
                : '১৯৩৭ সাল থেকে ঐতিহ্যবাহী মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের শিক্ষার্থীদের মেধা, মনন ও নৈতিক মূল্যবোধে আলোকিত করার দায়িত্বে নিয়োজিত সম্মানিত শিক্ষকবৃন্দ।'}
            </p>
          </div>

          {isHighlight ? (
            <Link
              href="/teachers"
              className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow flex-shrink-0"
            >
              <span>সকল {teachers.length > 0 ? `${teachers.length} জন ` : ''}শিক্ষকের তালিকা দেখুন</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="শিক্ষকের নাম দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 shadow-sm"
                />
              </div>

              <div className="inline-flex bg-slate-200/80 p-1 rounded-xl text-xs font-semibold text-slate-700">
                <button
                  onClick={() => setDesignationFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    designationFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  সকল ({teachers.length})
                </button>
                <button
                  onClick={() => setDesignationFilter('head')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    designationFilter === 'head'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  প্রধান শিক্ষক ({headCount})
                </button>
                <button
                  onClick={() => setDesignationFilter('assistant')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    designationFilter === 'assistant'
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  সহকারী ও অন্যান্য ({assistantCount})
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-4 shadow-sm"
              >
                <div className="w-24 h-24 mx-auto rounded-full bg-slate-200" />
                <div className="h-4 bg-slate-200 rounded w-3/4 mx-auto" />
                <div className="h-3 bg-slate-200 rounded w-1/2 mx-auto" />
              </div>
            ))}
          </div>
        )}

        {/* Live Database Teachers Content */}
        {!loading && teachers.length > 0 && (
          <div className="space-y-12">
            {/* Head Teacher Spotlight */}
            {headTeacher && (designationFilter === 'all' || designationFilter === 'head') && (
              <div className="bg-gradient-to-br from-[#0F2C59] via-[#163a75] to-[#0A1F3E] text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-sky-800/80 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
                  <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden bg-slate-800 border-4 border-amber-400/80 shadow-2xl flex-shrink-0 flex items-center justify-center">
                    {headTeacher.photo_url && !brokenPhotoIds[headTeacher.id] ? (
                      <Image
                        src={headTeacher.photo_url}
                        alt={headTeacher.name_bn}
                        fill
                        sizes="176px"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenPhotoIds((prev) => ({ ...prev, [headTeacher.id]: true }))
                        }
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/80 text-amber-300 p-4 text-center">
                        <GraduationCap className="w-16 h-16 mb-2 stroke-[1.2]" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                          {headTeacher.designation_bn}
                        </span>
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 right-2 bg-black/80 backdrop-blur-md text-amber-300 text-[10px] font-black uppercase text-center py-1 rounded">
                      নেতৃত্ব ও প্রশাসন
                    </span>
                  </div>

                  <div className="flex-1 text-center md:text-left">
                    <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-300 border border-amber-400/40 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                      <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                      <span>প্রাতিষ্ঠানিক প্রধান ও সদস্য সচিব</span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                      {headTeacher.name_bn}
                    </h3>
                    <div className="text-sm font-sans text-sky-200 font-medium mt-0.5">
                      {headTeacher.name_en}
                    </div>

                    {headTeacher.bio && (
                      <div className="mt-3 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                        {headTeacher.bio}
                      </div>
                    )}
                    {!headTeacher.bio && (
                      <div className="mt-3 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                        মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের সামগ্রিক শিক্ষা ব্যবস্থাপনা, সহপাঠক্রমিক বিকাশ এবং ঢাকা শিক্ষা বোর্ডের সমন্বয়ে মানসম্মত পাঠদান নিশ্চিতকরণে দায়িত্ব পালন করছেন।
                      </div>
                    )}

                    <div className="mt-6 pt-5 border-t border-sky-800/80 flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                        <Landmark className="w-4 h-4 text-amber-400" />
                        <span>
                          পদবি: <strong>{headTeacher.designation_bn}</strong>
                        </span>
                      </div>
                      {headTeacher.qualification_bn && (
                        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>
                            যোগ্যতা: <strong>{headTeacher.qualification_bn}</strong>
                          </span>
                        </div>
                      )}
                      {(headTeacher.phone || headTeacher.mobile_number) && (
                        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                          <Phone className="w-4 h-4 text-sky-400" />
                          <span>
                            যোগাযোগ:{' '}
                            <strong className="font-mono text-white">
                              {headTeacher.phone || headTeacher.mobile_number}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Assistant Teachers & Staff Grid */}
            <div>
              {(designationFilter === 'all' || designationFilter === 'assistant') && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5 text-sky-800" />
                      <span>সহকারী শিক্ষক ও কর্মচারী মণ্ডলী ({assistantTeachers.length} জন)</span>
                    </h3>
                    <span className="text-xs text-slate-500 font-medium">
                      লাইভ ডাটাবেজ তালিকা অনুযায়ী বিন্যস্ত
                    </span>
                  </div>

                  {assistantTeachers.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-sm">
                      অনুসন্ধান অনুযায়ী কোনো শিক্ষকের তথ্য পাওয়া যায়নি।
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {(isHighlight ? assistantTeachers.slice(0, 8) : assistantTeachers).map(
                        (teacher) => (
                          <div
                            key={teacher.id}
                            className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between group"
                          >
                            <div className="p-5 text-center relative">
                              {teacher.serial_number && (
                                <span className="absolute top-3 left-3 bg-slate-100 text-slate-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-slate-200">
                                  ক্রমিক #
                                  {teacher.serial_number < 10
                                    ? `0${teacher.serial_number}`
                                    : teacher.serial_number}
                                </span>
                              )}

                              {teacher.needs_verification && (
                                <span
                                  className="absolute top-3 right-3 bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-bold px-1.5 py-0.5 rounded"
                                  title="মূল রেজিস্টার অনুযায়ী যাচাইকৃত"
                                >
                                  মূল রেজিস্টার
                                </span>
                              )}

                              <div className="relative w-24 h-24 mx-auto mt-4 mb-3 rounded-full overflow-hidden bg-gradient-to-tr from-sky-50 to-slate-100 border-2 border-sky-100 shadow-inner group-hover:scale-105 transition-transform duration-300">
                                {teacher.photo_url && !brokenPhotoIds[teacher.id] ? (
                                  <Image
                                    src={teacher.photo_url}
                                    alt={teacher.name_bn}
                                    fill
                                    sizes="96px"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenPhotoIds((prev) => ({
                                        ...prev,
                                        [teacher.id]: true,
                                      }))
                                    }
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-sky-50 text-sky-800">
                                    <GraduationCap className="w-10 h-10 stroke-[1.4]" />
                                  </div>
                                )}
                              </div>

                              <h4 className="font-bold text-slate-900 text-base group-hover:text-sky-800 transition-colors leading-snug">
                                {teacher.name_bn}
                              </h4>
                              <div className="text-[11px] text-slate-500 font-sans font-medium mt-0.5">
                                {teacher.name_en}
                              </div>

                              <div className="inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-900 border border-sky-100">
                                {teacher.designation_bn}
                              </div>

                              {teacher.department && (
                                <div className="text-[11px] text-slate-500 mt-2">
                                  বিভাগ:{' '}
                                  <span className="font-semibold text-slate-700">
                                    {teacher.department}
                                  </span>
                                </div>
                              )}

                              {teacher.qualification_bn && (
                                <div className="mt-2.5 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600 leading-tight">
                                  <span className="text-slate-400 font-medium">যোগ্যতা: </span>
                                  <span className="font-semibold text-slate-800">
                                    {teacher.qualification_bn}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="bg-slate-50/80 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                              <span className="flex items-center gap-1 text-emerald-700 font-medium">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <span>যাচাইকৃত শিক্ষক</span>
                              </span>
                              <span className="text-slate-400 font-mono text-[10px]">
                                EIIN 112380
                              </span>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {isHighlight && assistantTeachers.length > 8 && (
                    <div className="mt-8 text-center">
                      <Link
                        href="/teachers"
                        className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-sky-500 text-slate-800 font-bold px-6 py-3 rounded-xl text-xs transition-all shadow-sm hover:shadow"
                      >
                        <span>
                          সকল {teachers.length} জন সম্মানিত শিক্ষক ও কর্মকর্তাদের প্রোফাইল দেখুন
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

        {/* Empty State when no teachers in database */}
        {!loading && teachers.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              বর্তমানে কোনো প্রকাশিত শিক্ষক প্রোফাইল নেই
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              অ্যাডমিন বা সুপারভাইজার প্যানেল থেকে শিক্ষকদের তথ্য যুক্ত ও প্রকাশ করলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
