'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import { subscribeToTable } from '@/lib/supabase/realtime';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  Landmark,
  Mail,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { getSchoolData } from '@/lib/data/school-store';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import {
  canOptimizeWithNextImage,
  parseTeacherProfileMeta,
  TeacherPublicAssignment,
} from '@/lib/data/teacher-profile';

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
  assigned_classes?: TeacherPublicAssignment[];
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
  if (
    !dept ||
    dept.toLowerCase() === 'general' ||
    dept === 'সাধারণ' ||
    dept === 'সাধারণ (General)'
  ) {
    return null;
  }
  return dept;
}

function getTeacherQualification(teacher: TeacherItem, locale: string): string | null {
  const raw =
    locale === 'en'
      ? teacher.qualification_en || teacher.qualification_bn
      : teacher.qualification_bn || teacher.qualification_en;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed.length > 0 ? trimmed : null;
}

function formatTeacherInitials(nameEn?: string | null, nameBn?: string | null): string {
  const cleanedEn = (nameEn || '')
    .replace(/\b(MD|MST|MR|MRS|MS|DR|PROF)\.?\s*/gi, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanedEn) {
    const parts = cleanedEn.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  const cleanedBn = (nameBn || '').replace(/[.\-_,]/g, ' ').trim();
  return cleanedBn ? cleanedBn.slice(0, 2) : 'MR';
}

function formatAssignmentsSummary(
  assignments: TeacherPublicAssignment[] | undefined,
  locale: string
): string | null {
  if (!assignments || assignments.length === 0) return null;
  const items = assignments.slice(0, 3).map((item) => {
    const cls = locale === 'en' ? item.class_name_en : item.class_name_bn;
    const sub = locale === 'en' ? item.subject_name_en : item.subject_name_bn;
    return sub ? `${cls} (${sub})` : cls;
  });
  const suffix = assignments.length > 3 ? ` +${assignments.length - 3}` : '';
  return `${items.join(', ')}${suffix}`;
}

function normalizeTeacherList(data: TeacherItem[]): TeacherItem[] {
  return [...data]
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
}

export function TeachersSection({ isHighlight = false }: TeachersSectionProps) {
  const { locale } = useI18n();
  const showcaseRef = useRef<HTMLDivElement | null>(null);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTeacherId, setActiveTeacherId] = useState<string | null>(null);
  const [detailTeacher, setDetailTeacher] = useState<TeacherItem | null>(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [designationFilter, setDesignationFilter] = useState<'all' | 'head' | 'assistant'>('all');

  const hydrateAssignmentsFromServer = React.useCallback(async () => {
    try {
      const res = await fetch('/api/public-data?table=teachers', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? (json.data as TeacherItem[]) : [];
      if (rows.length === 0) return;

      const assignmentMap = new Map<string, TeacherPublicAssignment[]>();
      for (const row of rows) {
        if (row?.id && Array.isArray(row.assigned_classes) && row.assigned_classes.length > 0) {
          assignmentMap.set(row.id, row.assigned_classes);
        }
      }
      if (assignmentMap.size === 0) return;

      setTeachers((prev) =>
        prev.map((teacher) =>
          assignmentMap.has(teacher.id)
            ? { ...teacher, assigned_classes: assignmentMap.get(teacher.id) }
            : teacher
        )
      );
    } catch {
      // Optional enrichment failure must never disrupt teacher showcase rendering
    }
  }, []);

  const loadTeachers = React.useCallback(async () => {
    try {
      const data = await getSchoolData<TeacherItem>('teachers', {
        onlyPublished: true,
        throwOnError: true,
      });
      const normalized = normalizeTeacherList(data);
      setFetchError(null);
      setTeachers(normalized);
      setBrokenPhotoIds({});
      void hydrateAssignmentsFromServer();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Database connection failed';
      console.warn('Teachers fetch note:', err);
      setFetchError(message);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, [hydrateAssignmentsFromServer]);

  useEffect(() => {
    let isMounted = true;

    async function runInitialFetch() {
      try {
        const data = await getSchoolData<TeacherItem>('teachers', {
          onlyPublished: true,
          throwOnError: true,
        });
        if (!isMounted) return;
        const normalized = normalizeTeacherList(data);
        setFetchError(null);
        setTeachers(normalized);
        setBrokenPhotoIds({});
        void hydrateAssignmentsFromServer();
      } catch (err: unknown) {
        if (!isMounted) return;
        const message = err instanceof Error ? err.message : 'Database connection failed';
        console.warn('Teachers fetch note:', err);
        setFetchError(message);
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
  }, [hydrateAssignmentsFromServer, loadTeachers]);

  useEffect(() => {
    if (!detailTeacher) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDetailTeacher(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detailTeacher]);

  const safeActiveIndex = useMemo(() => {
    if (teachers.length === 0) return 0;
    if (activeTeacherId) {
      const idx = teachers.findIndex((t) => t.id === activeTeacherId);
      if (idx >= 0) return idx;
    }
    const firstWithPhoto = teachers.findIndex(
      (t) => Boolean(t.photo_url && !brokenPhotoIds[t.id])
    );
    return firstWithPhoto >= 0 ? firstWithPhoto : 0;
  }, [teachers, activeTeacherId, brokenPhotoIds]);

  const activeTeacher = teachers[safeActiveIndex] ?? null;
  const activeMeta = useMemo(
    () => parseTeacherProfileMeta(activeTeacher),
    [activeTeacher]
  );

  useEffect(() => {
    if (!activeTeacher) return;
    const container = tablistRef.current;
    const btn = tabButtonRefs.current[activeTeacher.id];
    if (!container || !btn) return;
    const targetLeft = btn.offsetLeft - container.clientWidth / 2 + btn.clientWidth / 2;
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    } else {
      container.scrollLeft = Math.max(0, targetLeft);
    }
  }, [activeTeacher]);

  const handleStepTeacher = (delta: -1 | 1) => {
    if (teachers.length <= 1) return;
    const nextIdx = (safeActiveIndex + delta + teachers.length) % teachers.length;
    setActiveTeacherId(teachers[nextIdx].id);
  };

  const headTeacher = useMemo(() => {
    return teachers.find((item) => {
      const desBn = item.designation_bn || '';
      return desBn.includes('প্রধান শিক্ষক') && !desBn.includes('সহকারী');
    });
  }, [teachers]);

  const headCount = headTeacher ? 1 : 0;
  const assistantCount = teachers.filter((tItem) => tItem.id !== headTeacher?.id).length;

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

      if (designationFilter === 'head') return matchesSearch && isHeadTeacher;
      if (designationFilter === 'assistant') return matchesSearch && !isHeadTeacher;
      return matchesSearch;
    });
  }, [teachers, searchQuery, designationFilter]);

  const handleSelectShowcaseTeacher = (teacherId: string) => {
    setActiveTeacherId(teacherId);
    if (showcaseRef.current) {
      showcaseRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const markPhotoBroken = (teacherId: string) => {
    setBrokenPhotoIds((prev) => (prev[teacherId] ? prev : { ...prev, [teacherId]: true }));
  };

  const activeSubject = activeTeacher ? getTeacherSubject(activeTeacher, locale) : null;
  const activeDepartment = activeTeacher ? getTeacherDepartment(activeTeacher) : null;
  const activeQualification = activeTeacher ? getTeacherQualification(activeTeacher, locale) : null;
  const activeAssignments = activeTeacher
    ? formatAssignmentsSummary(activeTeacher.assigned_classes, locale)
    : null;

  const detailMeta = useMemo(
    () => parseTeacherProfileMeta(detailTeacher),
    [detailTeacher]
  );

  return (
    <section id="teachers" className="border-b border-slate-200 bg-[#091220]">
      {/* Loading Skeleton */}
      {loading && (
        <div className="relative min-h-[540px] sm:min-h-[580px] lg:h-[calc(100svh-140px)] lg:min-h-[540px] lg:max-h-[780px] w-full overflow-hidden bg-[#091220] text-white">
          <div className="h-full max-w-[1440px] mx-auto flex flex-col justify-between px-6 pb-6 pt-8 sm:px-10 lg:px-16 lg:pt-10 animate-pulse">
            <div className="flex flex-col md:flex-row md:justify-between gap-8">
              <div className="space-y-4 max-w-xl">
                <div className="h-3.5 w-44 bg-white/15 rounded" />
                <div className="h-12 w-80 sm:w-96 bg-white/20 rounded" />
                <div className="h-4 w-72 bg-white/10 rounded" />
              </div>
              <div className="space-y-3 max-w-sm w-full">
                <div className="h-4 w-full bg-white/15 rounded" />
                <div className="h-4 w-5/6 bg-white/15 rounded" />
                <div className="h-4 w-2/3 bg-white/10 rounded" />
              </div>
            </div>

            <div className="space-y-5">
              <div className="flex items-center gap-3 overflow-hidden">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div key={idx} className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white/15 shrink-0" />
                ))}
              </div>
              <div className="border-t border-white/15 pt-4 flex items-center justify-between">
                <div className="h-4 w-48 bg-white/15 rounded" />
                <div className="h-4 w-32 bg-white/10 rounded" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error or Empty State */}
      {!loading && teachers.length === 0 && (
        <div className="bg-slate-50 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              {fetchError
                ? locale === 'en'
                  ? 'Unable to load faculty profiles'
                  : 'ডাটাবেজ থেকে শিক্ষক তালিকা লোড করা যায়নি'
                : locale === 'en'
                  ? 'No published faculty profiles yet'
                  : 'বর্তমানে কোনো প্রকাশিত শিক্ষক প্রোফাইল নেই'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {fetchError
                ? locale === 'en'
                  ? 'There was a temporary issue connecting to the database. Please try again.'
                  : 'ইন্টারনেট সংযোগ বা ডাটাবেজ সংযোগে সাময়িক সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'
                : locale === 'en'
                  ? 'Faculty profiles published by the school administration will appear here automatically.'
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
                <span>{locale === 'en' ? 'Retry' : 'পুনরায় লোড করুন'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Animated Editorial Teacher Showcase */}
      {!loading && activeTeacher && (
        <div
          id="teachers-showcase"
          ref={showcaseRef}
          className="relative flex flex-col md:justify-between w-full overflow-hidden text-white bg-[#091220] md:min-h-[580px] lg:h-[calc(100svh-140px)] lg:min-h-[540px] lg:max-h-[780px]"
        >
          {/* Desktop Full-Bleed Portrait Layers (700ms Opacity Crossfade, Centered Head-Safe Framing) */}
          <div className="hidden md:block absolute inset-0 z-0">
            {teachers.map((teacher, idx) => {
              const isActive = idx === safeActiveIndex;
              const photoUrl = teacher.photo_url;
              const hasUsablePhoto = Boolean(photoUrl && !brokenPhotoIds[teacher.id]);
              const displayName = locale === 'en' ? teacher.name_en : teacher.name_bn;

              return (
                <div
                  key={`bg-${teacher.id}`}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 bg-[#091220] transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                    isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  {hasUsablePhoto && photoUrl ? (
                    <div className="relative mx-auto h-full w-full md:max-w-[540px] lg:max-w-[580px]">
                      {canOptimizeWithNextImage(photoUrl) ? (
                        <Image
                          src={photoUrl}
                          alt={isActive ? displayName : ''}
                          fill
                          sizes="580px"
                          priority={idx === 0 || isActive}
                          loading={idx === 0 || isActive ? 'eager' : 'lazy'}
                          referrerPolicy="no-referrer"
                          onError={() => markPhotoBroken(teacher.id)}
                          className="object-cover object-[50%_14%]"
                        />
                      ) : (
                        <div
                          role="img"
                          aria-label={isActive ? displayName : ''}
                          className="absolute inset-0 bg-cover bg-[position:50%_14%]"
                          style={{ backgroundImage: `url(${JSON.stringify(photoUrl)})` }}
                        />
                      )}
                      {/* Seamless Studio Edge Feathering into #091220 Canvas */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#091220] to-transparent"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-[#091220] to-transparent"
                      />
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0F2C59] via-[#0B1F3F] to-[#060E1B] flex items-center justify-center">
                      <div className="flex flex-col items-center justify-center opacity-20 select-none">
                        <div className="w-40 h-40 rounded-full border border-white/25 flex items-center justify-center mb-4">
                          <span className="text-5xl font-light tracking-widest text-white">
                            {formatTeacherInitials(teacher.name_en, teacher.name_bn)}
                          </span>
                        </div>
                        <span className="text-xs uppercase tracking-[0.25em] text-white/75">
                          MRHS Faculty · EIIN 112380
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Balanced Dark Vignette Overlay for Crisp Typography Contrast on Desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#091220]/45 via-transparent to-[#091220]/85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#091220]/75 via-transparent to-[#091220]/75"
            />
          </div>

          {/* Content Layer */}
          <div className="relative z-10 flex flex-1 h-full max-w-[1440px] w-full mx-auto flex-col justify-between px-4 pb-5 pt-5 sm:px-6 md:px-10 md:pb-6 md:pt-8 lg:px-16 lg:pb-7 lg:pt-10">
            {/* Top Zone: Static Institutional Heading (Left) + Mobile Portrait Stage + Animated Teacher Credentials (Right) */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between md:gap-12">
              {/* Left Column */}
              <div className="order-1 max-w-md lg:max-w-lg">
                <p className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.18em] sm:tracking-[0.2em] text-white/80 mb-1.5 sm:mb-2.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
                  {locale === 'en'
                    ? `Madanpur Rahmania High School · ${teachers.length} Faculty`
                    : `মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · ${teachers.length} জন শিক্ষক`}
                </p>
                <h2 className="text-2xl sm:text-4xl lg:text-5xl xl:text-[54px] font-normal leading-[1.15] tracking-tight text-white text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
                  {locale === 'en'
                    ? 'Our Esteemed Teachers'
                    : 'আমাদের সম্মানিত শিক্ষকবৃন্দ'}
                </h2>
                <p className="mt-1.5 sm:mt-3.5 max-w-md text-xs sm:text-sm lg:text-base font-light leading-relaxed text-white/85 md:text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
                  {locale === 'en'
                    ? 'Our teachers work tirelessly to nurture knowledge, practical skills, and ethical character among every student.'
                    : 'শিক্ষার্থীদের জ্ঞান, দক্ষতা ও নৈতিক বিকাশে আমাদের শিক্ষকবৃন্দ নিরলসভাবে কাজ করে যাচ্ছেন।'}
                </p>
              </div>

              {/* Mobile-Only Clean Unobstructed Portrait Stage (Zero Text Over Face) */}
              <div className="order-2 md:hidden relative -mx-4 sm:-mx-6 mt-3.5 h-[260px] sm:h-[310px] overflow-hidden bg-[#091220]">
                {teachers.map((teacher, idx) => {
                  const isActive = idx === safeActiveIndex;
                  const photoUrl = teacher.photo_url;
                  const hasUsablePhoto = Boolean(photoUrl && !brokenPhotoIds[teacher.id]);
                  const displayName = locale === 'en' ? teacher.name_en : teacher.name_bn;

                  return (
                    <div
                      key={`mob-bg-${teacher.id}`}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 bg-[#091220] transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                        isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      {hasUsablePhoto && photoUrl ? (
                        canOptimizeWithNextImage(photoUrl) ? (
                          <Image
                            src={photoUrl}
                            alt={isActive ? displayName : ''}
                            fill
                            sizes="100vw"
                            priority={idx === 0 || isActive}
                            loading={idx === 0 || isActive ? 'eager' : 'lazy'}
                            referrerPolicy="no-referrer"
                            onError={() => markPhotoBroken(teacher.id)}
                            className="object-cover object-[50%_12%]"
                          />
                        ) : (
                          <div
                            role="img"
                            aria-label={isActive ? displayName : ''}
                            className="absolute inset-0 bg-cover bg-[position:50%_12%]"
                            style={{ backgroundImage: `url(${JSON.stringify(photoUrl)})` }}
                          />
                        )
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-[#0F2C59] via-[#0B1F3F] to-[#060E1B] flex items-center justify-center">
                          <div className="flex flex-col items-center justify-center opacity-30 select-none">
                            <div className="w-24 h-24 rounded-full border border-white/25 flex items-center justify-center mb-3">
                              <span className="text-3xl font-light tracking-widest text-white">
                                {formatTeacherInitials(teacher.name_en, teacher.name_bn)}
                              </span>
                            </div>
                            <span className="text-[11px] uppercase tracking-[0.2em] text-white/75">
                              MRHS Faculty · EIIN 112380
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091220] via-transparent to-[#091220]/30"
                />
              </div>

              {/* Right Column: Active Teacher Bio & Credentials */}
              <div
                key={activeTeacher.id}
                className="order-3 mt-2.5 md:mt-0 max-w-full md:max-w-sm lg:max-w-md md:pt-1 text-white animate-teacher-fade-in md:drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]"
              >
                <div className="md:hidden mb-2">
                  <h3 className="text-lg font-semibold text-white leading-snug">
                    {locale === 'en' ? activeTeacher.name_en : activeTeacher.name_bn}
                  </h3>
                  <p className="text-xs font-medium text-sky-300 mt-0.5">
                    {locale === 'en' ? activeTeacher.designation_en : activeTeacher.designation_bn}
                  </p>
                </div>

                <p className="text-[13px] sm:text-base font-light leading-relaxed text-white/90 md:text-white/95 line-clamp-4">
                  {activeMeta.bioText ||
                    (locale === 'en'
                      ? `${activeTeacher.name_en} serves as ${activeTeacher.designation_en}${activeSubject ? ` in ${activeSubject}` : ''} at Madanpur Rahmania High School.`
                      : `${activeTeacher.name_bn} মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে ${activeTeacher.designation_bn}${activeSubject ? ` (${activeSubject})` : ''} হিসেবে দায়িত্ব পালন করছেন।`)}
                </p>

                {/* Clean Unboxed Metadata Lines (Gracefully Omitted When Empty) */}
                {(activeSubject ||
                  activeDepartment ||
                  activeQualification ||
                  activeMeta.experience ||
                  activeMeta.joiningYear ||
                  activeAssignments) && (
                  <dl className="mt-3 pt-3 sm:mt-4 sm:pt-3.5 border-t border-white/20 space-y-1.5 text-xs sm:text-[13px] text-white/85">
                    {(activeSubject || activeDepartment) && (
                      <div className="flex items-start gap-2">
                        <BookOpen className="w-3.5 h-3.5 mt-0.5 text-white/75 shrink-0" />
                        <span>
                          {activeSubject}
                          {activeSubject && activeDepartment ? ' · ' : ''}
                          {activeDepartment}
                        </span>
                      </div>
                    )}

                    {activeQualification && (
                      <div className="flex items-start gap-2">
                        <GraduationCap className="w-3.5 h-3.5 mt-0.5 text-white/75 shrink-0" />
                        <span>{activeQualification}</span>
                      </div>
                    )}

                    {(activeMeta.experience || activeMeta.joiningYear) && (
                      <div className="flex items-start gap-2">
                        <Calendar className="w-3.5 h-3.5 mt-0.5 text-white/75 shrink-0" />
                        <span>
                          {activeMeta.experience ? `${activeMeta.experience}` : ''}
                          {activeMeta.experience && activeMeta.joiningYear ? ' · ' : ''}
                          {activeMeta.joiningYear
                            ? locale === 'en'
                              ? `Joined ${activeMeta.joiningYear}`
                              : `যোগদান: ${activeMeta.joiningYear}`
                            : ''}
                        </span>
                      </div>
                    )}

                    {activeAssignments && (
                      <div className="flex items-start gap-2">
                        <Landmark className="w-3.5 h-3.5 mt-0.5 text-white/75 shrink-0" />
                        <span>
                          {locale === 'en' ? 'Classes: ' : 'শ্রেণি: '}
                          {activeAssignments}
                        </span>
                      </div>
                    )}
                  </dl>
                )}

                <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-5 text-xs sm:text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => setDetailTeacher(activeTeacher)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 text-white hover:text-white/80 underline underline-offset-4 decoration-white/50 hover:decoration-white transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{locale === 'en' ? 'View Full Profile' : 'বিস্তারিত প্রোফাইল'}</span>
                  </button>

                  {isHighlight && (
                    <Link
                      href="/teachers"
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-white/85 hover:text-white transition-colors"
                    >
                      <span>
                        {locale === 'en'
                          ? `All ${teachers.length} Faculty`
                          : `সকল ${teachers.length} জন শিক্ষক`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Zone: Avatar Selector Row + Meta Footer */}
            <div className="mt-4 flex flex-col gap-3 sm:gap-4">
              {/* Circular Avatar Selector Row with Prev/Next Controls */}
              <div className="flex items-center gap-2">
                {teachers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleStepTeacher(-1)}
                    aria-label={locale === 'en' ? 'Previous teacher' : 'পূর্ববর্তী শিক্ষক'}
                    className="h-10 w-10 sm:h-11 sm:w-11 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 text-white" />
                  </button>
                )}

                <div
                  ref={tablistRef}
                  role="tablist"
                  aria-label={locale === 'en' ? 'Select Teacher Profile' : 'শিক্ষক প্রোফাইল নির্বাচন করুন'}
                  className="flex-1 min-w-0 flex items-center gap-2.5 sm:gap-3 overflow-x-auto pt-1 pb-1.5 px-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {teachers.map((teacher, idx) => {
                    const isActive = idx === safeActiveIndex;
                    const photoUrl = teacher.photo_url;
                    const hasPhoto = Boolean(photoUrl && !brokenPhotoIds[teacher.id]);
                    const label = locale === 'en' ? teacher.name_en : teacher.name_bn;

                    return (
                      <button
                        key={teacher.id}
                        ref={(el) => {
                          tabButtonRefs.current[teacher.id] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={label}
                        title={`${label} — ${locale === 'en' ? teacher.designation_en : teacher.designation_bn}`}
                        onClick={() => setActiveTeacherId(teacher.id)}
                        className="group relative flex flex-col items-center gap-1.5 shrink-0 focus:outline-none"
                      >
                        <span
                          className={`h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-white transition-opacity duration-300 motion-reduce:transition-none ${
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'
                          }`}
                        />
                        <span
                          className={`relative block h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden border transition-all duration-300 motion-reduce:transition-none ${
                            isActive
                              ? 'border-white ring-2 ring-white/50 scale-105'
                              : 'border-white/30 opacity-75 group-hover:opacity-100 group-hover:border-white/70'
                          }`}
                        >
                          {hasPhoto && photoUrl ? (
                            canOptimizeWithNextImage(photoUrl) ? (
                              <Image
                                src={photoUrl}
                                alt={label}
                                fill
                                sizes="48px"
                                referrerPolicy="no-referrer"
                                onError={() => markPhotoBroken(teacher.id)}
                                className="object-cover object-top"
                              />
                            ) : (
                              <span
                                className="block w-full h-full bg-cover bg-top"
                                style={{ backgroundImage: `url(${JSON.stringify(photoUrl)})` }}
                              />
                            )
                          ) : (
                            <span className="flex h-full w-full items-center justify-center bg-[#0F2C59]/90 text-xs font-medium text-white tracking-wide">
                              {formatTeacherInitials(teacher.name_en, teacher.name_bn)}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {teachers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleStepTeacher(1)}
                    aria-label={locale === 'en' ? 'Next teacher' : 'পরবর্তী শিক্ষক'}
                    className="h-10 w-10 sm:h-11 sm:w-11 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 text-white" />
                  </button>
                )}
              </div>

              {/* Editorial Meta Footer */}
              <div className="border-t border-white/20 pt-3 sm:pt-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4 text-sm font-medium">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline gap-x-6 gap-y-0.5 min-w-0">
                  <span
                    key={`name-${activeTeacher.id}`}
                    className="text-sm sm:text-lg font-medium text-white truncate animate-teacher-fade-in"
                  >
                    {locale === 'en' ? activeTeacher.name_en : activeTeacher.name_bn}
                  </span>

                  <span
                    key={`des-${activeTeacher.id}`}
                    className="text-xs sm:text-sm text-white/75 sm:text-white/80 font-normal animate-teacher-fade-only"
                  >
                    {locale === 'en' ? activeTeacher.designation_en : activeTeacher.designation_bn}
                  </span>

                  <span
                    key={`sub-${activeTeacher.id}`}
                    className="hidden md:inline text-white/70 font-light animate-teacher-fade-only"
                  >
                    {activeSubject ||
                      activeDepartment ||
                      activeQualification ||
                      (locale === 'en'
                        ? 'Madanpur Rahmania High School'
                        : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailTeacher(activeTeacher)}
                  className="min-h-[40px] inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white hover:text-white/80 transition-colors shrink-0"
                >
                  <span>{locale === 'en' ? 'Profile Details' : 'বিস্তারিত প্রোফাইল'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Searchable Faculty Directory (Only rendered on dedicated /teachers route) */}
      {!loading && !isHighlight && teachers.length > 0 && (
        <div className="bg-slate-50 py-14 sm:py-16 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-sky-900 uppercase tracking-wider mb-1.5">
                  <Users className="w-4 h-4 text-sky-800" />
                  <span>
                    {locale === 'en'
                      ? `Complete Faculty Directory (${teachers.length})`
                      : `পূর্ণাঙ্গ শিক্ষক ও কর্মকর্তা তালিকা (${teachers.length} জন)`}
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {locale === 'en'
                    ? 'Search & Explore All Faculty Profiles'
                    : 'সকল শিক্ষকের প্রোফাইল খুঁজুন ও দেখুন'}
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <div className="relative w-full sm:min-w-[260px]">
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

                <div className="flex w-full sm:w-auto max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-slate-200/80 p-1 rounded-xl text-xs font-semibold text-slate-700 self-start">
                  <button
                    type="button"
                    onClick={() => setDesignationFilter('all')}
                    className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[36px] rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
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
                    className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[36px] rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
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
                    className={`flex-1 sm:flex-none px-3 py-1.5 min-h-[36px] rounded-lg transition-all whitespace-nowrap shrink-0 tabular-nums ${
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
            </div>

            {filteredTeachers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
                {locale === 'en'
                  ? 'No teachers matched your search criteria.'
                  : 'অনুসন্ধান অনুযায়ী কোনো শিক্ষকের তথ্য পাওয়া যায়নি।'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTeachers.map((teacher) => {
                  const meta = parseTeacherProfileMeta(teacher);
                  const subjectText = getTeacherSubject(teacher, locale);
                  const departmentText = getTeacherDepartment(teacher);
                  const qualificationText = getTeacherQualification(teacher, locale);
                  const hasPhoto = Boolean(teacher.photo_url && !brokenPhotoIds[teacher.id]);
                  const isCurrentlyShowcased = activeTeacher?.id === teacher.id;

                  return (
                    <article
                      key={`dir-${teacher.id}`}
                      className={`bg-white border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between ${
                        isCurrentlyShowcased ? 'border-sky-600 ring-1 ring-sky-500/30' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="relative w-full h-64 bg-gradient-to-br from-[#0F2C59] to-[#0B1F3F] overflow-hidden">
                          {hasPhoto && teacher.photo_url ? (
                            canOptimizeWithNextImage(teacher.photo_url) ? (
                              <Image
                                src={teacher.photo_url}
                                alt={locale === 'en' ? teacher.name_en : teacher.name_bn}
                                fill
                                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                referrerPolicy="no-referrer"
                                onError={() => markPhotoBroken(teacher.id)}
                                className="object-cover object-[50%_14%]"
                              />
                            ) : (
                              <div
                                role="img"
                                aria-label={locale === 'en' ? teacher.name_en : teacher.name_bn}
                                className="w-full h-full bg-cover bg-top"
                                style={{ backgroundImage: `url(${JSON.stringify(teacher.photo_url)})` }}
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-white/80">
                              <div className="w-20 h-20 rounded-full border border-white/25 bg-white/10 flex items-center justify-center mb-2">
                                <User className="w-9 h-9 text-white/80" />
                              </div>
                              <span className="text-[11px] text-white/60">
                                {locale === 'en' ? 'MRHS Faculty' : 'সম্মানিত শিক্ষক'}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-5 sm:p-6">
                          <div className="text-xs font-semibold text-sky-800 mb-1">
                            {locale === 'en' ? teacher.designation_en : teacher.designation_bn}
                          </div>
                          <h4 className="font-bold text-slate-900 text-lg leading-snug">
                            {teacher.name_bn}
                          </h4>
                          <div className="text-xs text-slate-500 font-sans mt-0.5">
                            {teacher.name_en}
                          </div>

                          {meta.bioText && (
                            <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-2">
                              {meta.bioText}
                            </p>
                          )}

                          {(subjectText || departmentText || qualificationText || meta.experience) && (
                            <dl className="mt-4 pt-3.5 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                              {subjectText && (
                                <div className="flex items-start gap-2">
                                  <BookOpen className="w-3.5 h-3.5 text-sky-700 mt-0.5 shrink-0" />
                                  <span>
                                    <strong className="text-slate-800">{subjectText}</strong>
                                    {departmentText ? ` · ${departmentText}` : ''}
                                  </span>
                                </div>
                              )}
                              {!subjectText && departmentText && (
                                <div className="flex items-start gap-2">
                                  <Landmark className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                  <span>{departmentText}</span>
                                </div>
                              )}
                              {qualificationText && (
                                <div className="flex items-start gap-2">
                                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                  <span>{qualificationText}</span>
                                </div>
                              )}
                              {meta.experience && (
                                <div className="flex items-start gap-2">
                                  <Award className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                  <span>{meta.experience}</span>
                                </div>
                              )}
                            </dl>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50/80 px-5 py-2.5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleSelectShowcaseTeacher(teacher.id)}
                          className="min-h-[38px] inline-flex items-center font-semibold text-sky-800 hover:text-sky-950 transition-colors"
                        >
                          {locale === 'en' ? 'Show in Showcase' : 'শোকেসে দেখুন'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailTeacher(teacher)}
                          className="min-h-[38px] inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-950 transition-colors"
                        >
                          <span>{locale === 'en' ? 'Details' : 'বিস্তারিত'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Teacher Profile Detail Modal (Public-safe fields only; phone/mobile never exposed) */}
      {detailTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-detail-modal-title"
          onClick={() => setDetailTeacher(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-4 sm:my-auto"
          >
            <div className="flex flex-col sm:flex-row">
              {/* Modal Portrait Column */}
              <div className="relative w-full sm:w-64 h-60 sm:h-auto min-h-[240px] bg-[#0B1F3F] shrink-0">
                {detailTeacher.photo_url && !brokenPhotoIds[detailTeacher.id] ? (
                  canOptimizeWithNextImage(detailTeacher.photo_url) ? (
                    <Image
                      src={detailTeacher.photo_url}
                      alt={locale === 'en' ? detailTeacher.name_en : detailTeacher.name_bn}
                      fill
                      sizes="256px"
                      referrerPolicy="no-referrer"
                      onError={() => markPhotoBroken(detailTeacher.id)}
                      className="object-cover object-[50%_14%]"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={locale === 'en' ? detailTeacher.name_en : detailTeacher.name_bn}
                      className="w-full h-full bg-cover bg-[position:50%_14%]"
                      style={{ backgroundImage: `url(${JSON.stringify(detailTeacher.photo_url)})` }}
                    />
                  )
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/85 p-6">
                    <div className="w-20 h-20 rounded-full border border-white/25 bg-white/10 flex items-center justify-center mb-3 text-xl font-semibold">
                      {formatTeacherInitials(detailTeacher.name_en, detailTeacher.name_bn)}
                    </div>
                    <span className="text-xs text-white/70 text-center">
                      {locale === 'en' ? detailTeacher.designation_en : detailTeacher.designation_bn}
                    </span>
                  </div>
                )}
              </div>

              {/* Modal Body */}
              <div className="flex-1 p-5 sm:p-7 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-sky-800 uppercase tracking-wider">
                      {locale === 'en'
                        ? detailTeacher.designation_en
                        : detailTeacher.designation_bn}
                    </p>
                    <h3
                      id="teacher-detail-modal-title"
                      className="text-xl sm:text-2xl font-bold text-slate-900 mt-1"
                    >
                      {detailTeacher.name_bn}
                    </h3>
                    <p className="text-xs text-slate-500 font-sans mt-0.5">
                      {detailTeacher.name_en}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailTeacher(null)}
                    aria-label={locale === 'en' ? 'Close profile modal' : 'বন্ধ করুন'}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {detailMeta.bioText ||
                    (locale === 'en'
                      ? `${detailTeacher.name_en} serves as ${detailTeacher.designation_en} at Madanpur Rahmania High School.`
                      : `${detailTeacher.name_bn} মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে ${detailTeacher.designation_bn} হিসেবে দায়িত্ব পালন করছেন।`)}
                </p>

                <dl className="pt-3 border-t border-slate-100 space-y-2.5 text-xs sm:text-[13px] text-slate-700">
                  {getTeacherDepartment(detailTeacher) && (
                    <div className="flex items-start gap-2.5">
                      <Landmark className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Department: ' : 'বিভাগ: '}
                        </dt>
                        <dd className="inline font-semibold text-slate-900">
                          {getTeacherDepartment(detailTeacher)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {getTeacherSubject(detailTeacher, locale) && (
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Subject: ' : 'পাঠদানের বিষয়: '}
                        </dt>
                        <dd className="inline font-semibold text-slate-900">
                          {getTeacherSubject(detailTeacher, locale)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {(detailTeacher.qualification_bn || detailTeacher.qualification_en) && (
                    <div className="flex items-start gap-2.5">
                      <GraduationCap className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Qualification: ' : 'শিক্ষাগত যোগ্যতা: '}
                        </dt>
                        <dd className="inline font-semibold text-slate-900">
                          {detailTeacher.qualification_bn && detailTeacher.qualification_en
                            ? `${detailTeacher.qualification_bn} (${detailTeacher.qualification_en})`
                            : detailTeacher.qualification_bn || detailTeacher.qualification_en}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailMeta.experience && (
                    <div className="flex items-start gap-2.5">
                      <Award className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Experience: ' : 'অভিজ্ঞতা: '}
                        </dt>
                        <dd className="inline font-semibold text-slate-900">
                          {detailMeta.experience}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailMeta.joiningYear && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Joining Year: ' : 'যোগদানের সাল: '}
                        </dt>
                        <dd className="inline font-semibold text-slate-900">
                          {detailMeta.joiningYear}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailTeacher.assigned_classes && detailTeacher.assigned_classes.length > 0 && (
                    <div className="flex items-start gap-2.5">
                      <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="block text-slate-500 mb-1">
                          {locale === 'en' ? 'Assigned Classes & Subjects:' : 'নির্ধারিত শ্রেণি ও বিষয়:'}
                        </dt>
                        <dd className="space-y-1">
                          {detailTeacher.assigned_classes.map((cls, cIdx) => (
                            <div key={cIdx} className="text-slate-800 font-medium">
                              {locale === 'en' ? cls.class_name_en : cls.class_name_bn}
                              {cls.section_name_bn ? ` (${cls.section_name_bn})` : ''}
                              {cls.subject_name_bn || cls.subject_name_en
                                ? ` — ${locale === 'en' ? cls.subject_name_en || cls.subject_name_bn : cls.subject_name_bn || cls.subject_name_en}`
                                : ''}
                            </div>
                          ))}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailTeacher.email && (
                    <div className="flex items-start gap-2.5">
                      <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="inline text-slate-500">
                          {locale === 'en' ? 'Official Email: ' : 'অফিসিয়াল ইমেইল: '}
                        </dt>
                        <dd className="inline font-medium text-slate-900">
                          <a
                            href={`mailto:${detailTeacher.email}`}
                            className="hover:underline text-sky-800"
                          >
                            {detailTeacher.email}
                          </a>
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>{locale === 'en' ? 'Verified School Faculty' : 'যাচাইকৃত শিক্ষক'}</span>
                  </span>
                  <span className="font-mono tabular-nums">EIIN 112380</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
