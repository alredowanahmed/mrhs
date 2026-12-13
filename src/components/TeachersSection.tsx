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

const MODAL_BIO_COLLAPSE_THRESHOLD = 210;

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

function isHeadTeacherRole(teacher: TeacherItem): boolean {
  const desBn = teacher.designation_bn || '';
  return desBn.includes('প্রধান শিক্ষক') && !desBn.includes('সহকারী');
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

function TeacherPortrait({
  teacher,
  alt,
  sizes,
  priority = false,
  onBroken,
  broken,
  initialsClassName = 'text-xl',
}: {
  teacher: TeacherItem;
  alt: string;
  sizes: string;
  priority?: boolean;
  onBroken: () => void;
  broken: boolean;
  initialsClassName?: string;
}) {
  const photoUrl = teacher.photo_url;
  const hasUsablePhoto = Boolean(photoUrl && !broken);

  if (hasUsablePhoto && photoUrl) {
    if (canOptimizeWithNextImage(photoUrl)) {
      return (
        <Image
          src={photoUrl}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          referrerPolicy="no-referrer"
          onError={onBroken}
          className="object-cover object-[50%_15%]"
        />
      );
    }
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-cover bg-[position:50%_15%]"
        style={{ backgroundImage: `url(${JSON.stringify(photoUrl)})` }}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#0F2C59] to-[#081730] flex flex-col items-center justify-center select-none p-2">
      <span className={`font-semibold tracking-wider text-amber-300/90 ${initialsClassName}`}>
        {formatTeacherInitials(teacher.name_en, teacher.name_bn)}
      </span>
    </div>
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
  const [expandedBioTeacherId, setExpandedBioTeacherId] = useState<string | null>(null);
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

  // Showcase prioritizes teachers with verified portraits (avoiding 29 repetitive empty circles in the switcher),
  // while still allowing any teacher selected from the directory below to appear in the spotlight.
  const showcaseList = useMemo(() => {
    if (teachers.length === 0) return [];
    const withPhotos = teachers.filter(
      (t) => Boolean(t.photo_url && !brokenPhotoIds[t.id])
    );
    const base = withPhotos.length > 0 ? withPhotos : teachers.slice(0, 6);
    if (activeTeacherId && !base.some((t) => t.id === activeTeacherId)) {
      const selected = teachers.find((t) => t.id === activeTeacherId);
      if (selected) return [selected, ...base];
    }
    return base;
  }, [teachers, brokenPhotoIds, activeTeacherId]);

  const safeActiveIndex = useMemo(() => {
    if (showcaseList.length === 0) return 0;
    if (activeTeacherId) {
      const idx = showcaseList.findIndex((t) => t.id === activeTeacherId);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [showcaseList, activeTeacherId]);

  const activeTeacher = showcaseList[safeActiveIndex] ?? null;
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
    if (showcaseList.length <= 1) return;
    const nextIdx = (safeActiveIndex + delta + showcaseList.length) % showcaseList.length;
    setActiveTeacherId(showcaseList[nextIdx].id);
  };

  const headTeacher = useMemo(
    () => teachers.find((item) => isHeadTeacherRole(item)) ?? null,
    [teachers]
  );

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

      const isHead = isHeadTeacherRole(teacher);

      if (designationFilter === 'head') return matchesSearch && isHead;
      if (designationFilter === 'assistant') return matchesSearch && !isHead;
      return matchesSearch;
    });
  }, [teachers, searchQuery, designationFilter]);

  // Show the Head Teacher in an elevated editorial banner on the directory when visible in default view
  const featuredHeadInDirectory = useMemo(() => {
    if (!headTeacher || designationFilter === 'assistant') return null;
    return filteredTeachers.find((t) => t.id === headTeacher.id) ?? null;
  }, [headTeacher, designationFilter, filteredTeachers]);

  const directoryGridTeachers = useMemo(() => {
    if (!featuredHeadInDirectory) return filteredTeachers;
    return filteredTeachers.filter((t) => t.id !== featuredHeadInDirectory.id);
  }, [filteredTeachers, featuredHeadInDirectory]);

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

  const detailBioRaw = detailMeta.bioText || '';
  const isDetailBioLong = detailBioRaw.length > MODAL_BIO_COLLAPSE_THRESHOLD;

  return (
    <section id="teachers" className="border-b border-slate-200 bg-[#07162B]">
      {/* Loading Skeleton */}
      {loading && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 animate-pulse text-white">
          <div className="space-y-3 mb-10">
            <div className="h-3 w-48 bg-white/15 rounded" />
            <div className="h-10 w-72 sm:w-96 bg-white/20 rounded" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 lg:col-span-4 flex justify-center md:justify-start">
              <div className="w-48 sm:w-56 md:w-full max-w-[300px] aspect-[4/5] rounded-2xl bg-white/10" />
            </div>
            <div className="md:col-span-7 lg:col-span-8 space-y-4">
              <div className="h-4 w-36 bg-white/15 rounded" />
              <div className="h-8 w-64 bg-white/20 rounded" />
              <div className="h-4 w-full max-w-lg bg-white/10 rounded" />
              <div className="h-4 w-4/5 max-w-md bg-white/10 rounded" />
            </div>
          </div>
        </div>
      )}

      {/* Error or Empty State */}
      {!loading && teachers.length === 0 && (
        <div className="bg-slate-50 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-xl bg-slate-100 text-[#0F2C59] flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-7 h-7" />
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
                  : 'ইন্টারনেট বা ডাটাবেজ সংযোগে সাময়িক সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'
                : locale === 'en'
                  ? 'Faculty profiles published by the school administration will appear here automatically.'
                  : 'অ্যাডমিন প্যানেল থেকে শিক্ষকদের তথ্য প্রকাশ করলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
            </p>
            {fetchError && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadTeachers();
                }}
                className="mt-5 inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163e7c] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <span>{locale === 'en' ? 'Retry' : 'পুনরায় লোড করুন'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Editorial Faculty Spotlight (Clean 2-Column Stage — Zero Text Over Faces) */}
      {!loading && activeTeacher && (
        <div
          id="teachers-showcase"
          ref={showcaseRef}
          className="relative overflow-hidden bg-gradient-to-b from-[#07162B] via-[#091B36] to-[#061224] text-white"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
            {/* Clean Editorial Header Band */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 sm:pb-9 border-b border-white/12">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-wide text-amber-300/90 mb-2">
                  {locale === 'en'
                    ? `Madanpur Rahmania High School · ${teachers.length} Active Faculty`
                    : `মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · ${teachers.length} জন সম্মানিত শিক্ষক`}
                </p>
                <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.18] text-white text-balance">
                  {locale === 'en' ? (
                    <>
                      Our Esteemed <span className="font-serif italic font-normal text-amber-300">Faculty</span>
                    </>
                  ) : (
                    <>
                      আমাদের সম্মানিত{' '}
                      <span className="font-serif italic font-normal text-amber-300">শিক্ষকমণ্ডলী</span>
                    </>
                  )}
                </h2>
              </div>

              {isHighlight && (
                <Link
                  href="/teachers"
                  className="self-start md:self-auto min-h-[40px] inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors shrink-0"
                >
                  <span>
                    {locale === 'en'
                      ? `Explore All ${teachers.length} Faculty`
                      : `সকল ${teachers.length} জন শিক্ষকের তালিকা`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Asymmetric 2-Column Editorial Spotlight (Mobile Centered Portrait + Desktop Split) */}
            <div className="pt-8 sm:pt-10 grid grid-cols-1 md:grid-cols-12 gap-7 sm:gap-9 lg:gap-12 items-center">
              {/* Portrait Column (Strict 4:5 Vertical Studio Ratio, Head-Safe) */}
              <div className="md:col-span-5 lg:col-span-4 flex justify-center md:justify-start">
                <div className="relative w-48 sm:w-56 md:w-full max-w-[300px] aspect-[4/5] rounded-2xl overflow-hidden border border-white/15 bg-[#0B1F3F] shadow-xl">
                  {showcaseList.map((teacher, idx) => {
                    const isActive = idx === safeActiveIndex;
                    const displayName = locale === 'en' ? teacher.name_en : teacher.name_bn;
                    return (
                      <div
                        key={`spot-${teacher.id}`}
                        aria-hidden={!isActive}
                        className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                          isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        <TeacherPortrait
                          teacher={teacher}
                          alt={isActive ? displayName : ''}
                          sizes="(max-width: 768px) 224px, 300px"
                          priority={idx === 0 || isActive}
                          broken={Boolean(brokenPhotoIds[teacher.id])}
                          onBroken={() => markPhotoBroken(teacher.id)}
                          initialsClassName="text-4xl"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bio & Credentials Column (Single Clean Presentation — Zero Duplication) */}
              <div
                key={activeTeacher.id}
                className="md:col-span-7 lg:col-span-8 text-center md:text-left animate-teacher-fade-in"
              >
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1 text-xs font-semibold text-amber-300 mb-2">
                  <span>
                    {locale === 'en' ? activeTeacher.designation_en : activeTeacher.designation_bn}
                  </span>
                  {activeTeacher.serial_number !== null &&
                    activeTeacher.serial_number !== undefined && (
                      <>
                        <span aria-hidden="true" className="text-white/30">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-white/65">
                          #{activeTeacher.serial_number < 10
                            ? `0${activeTeacher.serial_number}`
                            : activeTeacher.serial_number}
                        </span>
                      </>
                    )}
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
                  {locale === 'en' ? activeTeacher.name_en : activeTeacher.name_bn}
                </h3>
                {activeTeacher.name_en && activeTeacher.name_bn && (
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    {locale === 'en' ? activeTeacher.name_bn : activeTeacher.name_en}
                  </p>
                )}

                <p className="mt-4 max-w-2xl mx-auto md:mx-0 text-sm sm:text-[15px] text-slate-200/95 leading-relaxed line-clamp-3">
                  {activeMeta.bioText ||
                    (locale === 'en'
                      ? `${activeTeacher.name_en} serves as ${activeTeacher.designation_en}${activeSubject ? ` (${activeSubject})` : ''} at Madanpur Rahmania High School.`
                      : `${activeTeacher.name_bn} মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে ${activeTeacher.designation_bn}${activeSubject ? ` (${activeSubject})` : ''} হিসেবে নিষ্ঠার সাথে দায়িত্ব পালন করছেন।`)}
                </p>

                {/* Unboxed Credential Grid (Only Populated Fields Rendered) */}
                {(activeSubject ||
                  activeDepartment ||
                  activeQualification ||
                  activeMeta.experience ||
                  activeMeta.joiningYear ||
                  activeAssignments) && (
                  <dl className="mt-5 pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-left text-xs sm:text-[13px] text-slate-200 max-w-2xl mx-auto md:mx-0">
                    {(activeSubject || activeDepartment) && (
                      <div className="flex items-start gap-2">
                        <BookOpen className="w-3.5 h-3.5 mt-0.5 text-amber-300/80 shrink-0" />
                        <span>
                          {activeSubject}
                          {activeSubject && activeDepartment ? ' · ' : ''}
                          {activeDepartment}
                        </span>
                      </div>
                    )}

                    {activeQualification && (
                      <div className="flex items-start gap-2">
                        <GraduationCap className="w-3.5 h-3.5 mt-0.5 text-amber-300/80 shrink-0" />
                        <span>{activeQualification}</span>
                      </div>
                    )}

                    {(activeMeta.experience || activeMeta.joiningYear) && (
                      <div className="flex items-start gap-2">
                        <Calendar className="w-3.5 h-3.5 mt-0.5 text-amber-300/80 shrink-0" />
                        <span>
                          {activeMeta.experience || ''}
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
                      <div className="flex items-start gap-2 sm:col-span-2">
                        <Landmark className="w-3.5 h-3.5 mt-0.5 text-amber-300/80 shrink-0" />
                        <span>
                          {locale === 'en' ? 'Classes: ' : 'শ্রেণি: '}
                          {activeAssignments}
                        </span>
                      </div>
                    )}
                  </dl>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-4">
                  <button
                    type="button"
                    onClick={() => setDetailTeacher(activeTeacher)}
                    className="min-h-[42px] px-5 py-2.5 rounded-xl bg-white text-[#07162B] hover:bg-amber-300 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{locale === 'en' ? 'Read Full Profile' : 'বিস্তারিত প্রোফাইল দেখুন'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Portrait Selector Rail */}
            {showcaseList.length > 1 && (
              <div className="mt-9 pt-6 border-t border-white/12 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleStepTeacher(-1)}
                    aria-label={locale === 'en' ? 'Previous teacher' : 'পূর্ববর্তী শিক্ষক'}
                    className="h-10 w-10 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 text-white" />
                  </button>

                  <div
                    ref={tablistRef}
                    role="tablist"
                    aria-label={locale === 'en' ? 'Select Teacher Profile' : 'শিক্ষক নির্বাচন করুন'}
                    className="flex-1 min-w-0 flex items-center gap-2.5 overflow-x-auto py-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {showcaseList.map((teacher, idx) => {
                      const isActive = idx === safeActiveIndex;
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
                          className={`group relative flex items-center gap-2.5 rounded-full pr-3 pl-1 py-1 shrink-0 transition-colors cursor-pointer border ${
                            isActive
                              ? 'bg-white/12 border-amber-300/70 text-white'
                              : 'bg-transparent border-white/15 text-white/75 hover:border-white/35 hover:text-white'
                          }`}
                        >
                          <span className="relative block h-8 w-8 rounded-full overflow-hidden shrink-0 bg-[#0B1F3F]">
                            <TeacherPortrait
                              teacher={teacher}
                              alt={label}
                              sizes="32px"
                              broken={Boolean(brokenPhotoIds[teacher.id])}
                              onBroken={() => markPhotoBroken(teacher.id)}
                              initialsClassName="text-[10px]"
                            />
                          </span>
                          <span className="text-xs font-medium whitespace-nowrap max-w-[130px] truncate">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStepTeacher(1)}
                    aria-label={locale === 'en' ? 'Next teacher' : 'পরবর্তী শিক্ষক'}
                    className="h-10 w-10 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="hidden sm:block text-xs font-mono tabular-nums text-white/60 shrink-0 pl-2">
                  {safeActiveIndex + 1} / {showcaseList.length}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Searchable Faculty Directory (Only rendered on dedicated /teachers route) */}
      {!loading && !isHighlight && teachers.length > 0 && (
        <div className="bg-[#F8FAFC] py-12 sm:py-16 border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Directory Controls Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10 pb-6 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-sky-900 tracking-wide mb-1.5 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-800" />
                  <span>
                    {locale === 'en'
                      ? `Complete Faculty Roster · ${teachers.length} Members`
                      : `পূর্ণাঙ্গ শিক্ষকমণ্ডলী · মোট ${teachers.length} জন`}
                  </span>
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {locale === 'en'
                    ? 'Faculty & Academic Staff Directory'
                    : 'সকল শিক্ষক ও কর্মকর্তার তালিকা'}
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      locale === 'en'
                        ? 'Search name, subject or dept...'
                        : 'নাম, পদবি বা বিষয় খুঁজুন...'
                    }
                    className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20 focus:border-[#0F2C59]"
                  />
                </div>

                <div className="flex w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-slate-200/75 p-1 rounded-xl text-xs font-semibold text-slate-700 self-start">
                  <button
                    type="button"
                    onClick={() => setDesignationFilter('all')}
                    className={`flex-1 sm:flex-none px-3.5 py-2 min-h-[36px] rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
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
                    className={`flex-1 sm:flex-none px-3.5 py-2 min-h-[36px] rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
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
                    className={`flex-1 sm:flex-none px-3.5 py-2 min-h-[36px] rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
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
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-600 text-sm">
                {locale === 'en'
                  ? 'No teachers matched your search criteria.'
                  : 'অনুসন্ধান অনুযায়ী কোনো শিক্ষকের তথ্য পাওয়া যায়নি।'}
              </div>
            ) : (
              <div className="space-y-6">
                {/* Elevated Head Teacher Feature Row */}
                {featuredHeadInDirectory && (
                  <article className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                      <div className="relative w-24 h-28 sm:w-28 sm:h-36 rounded-xl overflow-hidden border border-slate-200 bg-[#0F2C59] shrink-0 mx-auto sm:mx-0">
                        <TeacherPortrait
                          teacher={featuredHeadInDirectory}
                          alt={
                            locale === 'en'
                              ? featuredHeadInDirectory.name_en
                              : featuredHeadInDirectory.name_bn
                          }
                          sizes="112px"
                          broken={Boolean(brokenPhotoIds[featuredHeadInDirectory.id])}
                          onBroken={() => markPhotoBroken(featuredHeadInDirectory.id)}
                          initialsClassName="text-2xl"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-semibold text-sky-900 mb-1">
                          <span>
                            {locale === 'en'
                              ? featuredHeadInDirectory.designation_en
                              : featuredHeadInDirectory.designation_bn}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-slate-500 font-normal">
                            {locale === 'en' ? 'School Leadership' : 'প্রাতিষ্ঠানিক নেতৃত্ব'}
                          </span>
                        </div>

                        <h4 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                          {featuredHeadInDirectory.name_bn}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {featuredHeadInDirectory.name_en}
                        </p>

                        {(() => {
                          const headMeta = parseTeacherProfileMeta(featuredHeadInDirectory);
                          const headQual = getTeacherQualification(featuredHeadInDirectory, locale);
                          const headSub = getTeacherSubject(featuredHeadInDirectory, locale);
                          return (
                            <>
                              {headMeta.bioText && (
                                <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2 max-w-2xl mx-auto sm:mx-0">
                                  {headMeta.bioText}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 text-xs text-slate-600">
                                {headQual && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{headQual}</span>
                                  </span>
                                )}
                                {headSub && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{headSub}</span>
                                  </span>
                                )}
                                {headMeta.experience && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{headMeta.experience}</span>
                                  </span>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-center gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <button
                          type="button"
                          onClick={() => setDetailTeacher(featuredHeadInDirectory)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#163e7c] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>{locale === 'en' ? 'View Profile' : 'বিস্তারিত প্রোফাইল'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                )}

                {/* Uniform Compact Editorial Cards Grid (Portrait Thumbnail on Left — Zero Giant Empty Boxes) */}
                {directoryGridTeachers.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {directoryGridTeachers.map((teacher) => {
                      const meta = parseTeacherProfileMeta(teacher);
                      const subjectText = getTeacherSubject(teacher, locale);
                      const departmentText = getTeacherDepartment(teacher);
                      const qualificationText = getTeacherQualification(teacher, locale);
                      const isCurrentlyShowcased = activeTeacher?.id === teacher.id;
                      const serialLabel =
                        teacher.serial_number !== null && teacher.serial_number !== undefined
                          ? `#${teacher.serial_number < 10 ? `0${teacher.serial_number}` : teacher.serial_number}`
                          : null;

                      return (
                        <article
                          key={`dir-${teacher.id}`}
                          className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-shadow duration-200 hover:shadow-md ${
                            isCurrentlyShowcased
                              ? 'border-[#0F2C59] ring-1 ring-[#0F2C59]/20'
                              : 'border-slate-200'
                          }`}
                        >
                          <div>
                            {/* Compact Identity Header: 4:5 Portrait/Monogram + Name/Designation */}
                            <div className="flex items-start gap-3.5">
                              <div className="relative w-16 h-20 sm:w-[72px] sm:h-[90px] rounded-xl overflow-hidden border border-slate-200 bg-[#0F2C59] shrink-0">
                                <TeacherPortrait
                                  teacher={teacher}
                                  alt={locale === 'en' ? teacher.name_en : teacher.name_bn}
                                  sizes="72px"
                                  broken={Boolean(brokenPhotoIds[teacher.id])}
                                  onBroken={() => markPhotoBroken(teacher.id)}
                                  initialsClassName="text-lg"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span className="text-[11px] font-semibold text-sky-900 truncate">
                                    {locale === 'en'
                                      ? teacher.designation_en
                                      : teacher.designation_bn}
                                  </span>
                                  {serialLabel && (
                                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                                      {serialLabel}
                                    </span>
                                  )}
                                </div>

                                <h4 className="font-bold text-slate-900 text-base leading-snug">
                                  {teacher.name_bn}
                                </h4>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">
                                  {teacher.name_en}
                                </p>

                                {(subjectText || departmentText) && (
                                  <p className="mt-2 text-xs text-slate-700 font-medium truncate">
                                    {subjectText || departmentText}
                                    {subjectText && departmentText ? ` · ${departmentText}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Optional Clean Bio & Academic Details */}
                            {(meta.bioText || qualificationText || meta.experience) && (
                              <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2">
                                {meta.bioText && (
                                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                                    {meta.bioText}
                                  </p>
                                )}

                                {(qualificationText || meta.experience) && (
                                  <div className="space-y-1 text-xs text-slate-600">
                                    {qualificationText && (
                                      <div className="flex items-start gap-1.5">
                                        <GraduationCap className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                        <span className="line-clamp-1">{qualificationText}</span>
                                      </div>
                                    )}
                                    {meta.experience && (
                                      <div className="flex items-start gap-1.5">
                                        <Award className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                        <span className="line-clamp-1">{meta.experience}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Card Footer Actions */}
                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => handleSelectShowcaseTeacher(teacher.id)}
                              className="min-h-[36px] inline-flex items-center font-medium text-slate-500 hover:text-[#0F2C59] transition-colors cursor-pointer"
                            >
                              {locale === 'en' ? 'Spotlight' : 'শোকেসে দেখুন'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailTeacher(teacher)}
                              className="min-h-[36px] inline-flex items-center gap-1 font-semibold text-[#0F2C59] hover:text-sky-800 transition-colors cursor-pointer"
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
            )}
          </div>
        </div>
      )}

      {/* Overflow-Proof Editorial Profile Detail Modal */}
      {detailTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-detail-modal-title"
          onClick={() => setDetailTeacher(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            {/* Pinned Identity Header (Portrait Never Stretches) */}
            <div className="flex items-start gap-4 sm:gap-5 p-5 sm:p-6 bg-slate-50/90 border-b border-slate-200 shrink-0">
              <div className="relative w-20 h-24 sm:w-24 sm:h-[120px] rounded-xl overflow-hidden border border-slate-200 bg-[#0F2C59] shrink-0">
                <TeacherPortrait
                  teacher={detailTeacher}
                  alt={locale === 'en' ? detailTeacher.name_en : detailTeacher.name_bn}
                  sizes="96px"
                  broken={Boolean(brokenPhotoIds[detailTeacher.id])}
                  onBroken={() => markPhotoBroken(detailTeacher.id)}
                  initialsClassName="text-2xl"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-sky-900">
                  {locale === 'en'
                    ? detailTeacher.designation_en
                    : detailTeacher.designation_bn}
                </p>
                <h3
                  id="teacher-detail-modal-title"
                  className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 leading-snug"
                >
                  {detailTeacher.name_bn}
                </h3>
                {detailTeacher.name_en && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {detailTeacher.name_en}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDetailTeacher(null)}
                aria-label={locale === 'en' ? 'Close profile modal' : 'বন্ধ করুন'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body (Long Bios Auto-Collapse Cleanly) */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              <div>
                <p
                  className={`max-w-prose text-sm text-slate-700 leading-relaxed whitespace-pre-line ${
                    isDetailBioLong && expandedBioTeacherId !== detailTeacher.id
                      ? 'line-clamp-4'
                      : ''
                  }`}
                >
                  {detailBioRaw ||
                    (locale === 'en'
                      ? `${detailTeacher.name_en} serves as ${detailTeacher.designation_en} at Madanpur Rahmania High School.`
                      : `${detailTeacher.name_bn} মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে ${detailTeacher.designation_bn} হিসেবে দায়িত্ব পালন করছেন।`)}
                </p>

                {isDetailBioLong && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBioTeacherId((prev) =>
                        prev === detailTeacher.id ? null : detailTeacher.id
                      )
                    }
                    className="mt-2 text-xs font-semibold text-[#0F2C59] hover:text-sky-800 underline underline-offset-4 cursor-pointer"
                  >
                    {expandedBioTeacherId === detailTeacher.id
                      ? locale === 'en'
                        ? 'Show less'
                        : 'সংক্ষিপ্ত করুন'
                      : locale === 'en'
                        ? 'Read full biography'
                        : 'পুরো বায়ো পড়ুন'}
                  </button>
                )}
              </div>

              {(getTeacherDepartment(detailTeacher) ||
                getTeacherSubject(detailTeacher, locale) ||
                detailTeacher.qualification_bn ||
                detailTeacher.qualification_en ||
                detailMeta.experience ||
                detailMeta.joiningYear ||
                (detailTeacher.assigned_classes && detailTeacher.assigned_classes.length > 0) ||
                detailTeacher.email) && (
                <dl className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-[13px] text-slate-700">
                  {getTeacherDepartment(detailTeacher) && (
                    <div className="flex items-start gap-2.5">
                      <Landmark className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Department' : 'বিভাগ'}
                        </dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
                          {getTeacherDepartment(detailTeacher)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {getTeacherSubject(detailTeacher, locale) && (
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="w-4 h-4 text-sky-800 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Teaching Subject' : 'পাঠদানের বিষয়'}
                        </dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
                          {getTeacherSubject(detailTeacher, locale)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {(detailTeacher.qualification_bn || detailTeacher.qualification_en) && (
                    <div className="flex items-start gap-2.5">
                      <GraduationCap className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Qualification' : 'শিক্ষাগত যোগ্যতা'}
                        </dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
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
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Experience' : 'অভিজ্ঞতা'}
                        </dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
                          {detailMeta.experience}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailMeta.joiningYear && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Joining Year' : 'যোগদানের সাল'}
                        </dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
                          {detailMeta.joiningYear}
                        </dd>
                      </div>
                    </div>
                  )}

                  {detailTeacher.email && (
                    <div className="flex items-start gap-2.5">
                      <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-slate-500 text-[11px]">
                          {locale === 'en' ? 'Official Email' : 'অফিসিয়াল ইমেইল'}
                        </dt>
                        <dd className="font-medium text-slate-900 mt-0.5 truncate">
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

                  {detailTeacher.assigned_classes && detailTeacher.assigned_classes.length > 0 && (
                    <div className="flex items-start gap-2.5 sm:col-span-2 pt-2 border-t border-slate-200/70">
                      <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-slate-500 text-[11px] mb-1">
                          {locale === 'en' ? 'Assigned Classes & Subjects' : 'নির্ধারিত শ্রেণি ও বিষয়'}
                        </dt>
                        <dd className="space-y-1 text-slate-800 font-medium">
                          {detailTeacher.assigned_classes.map((cls, cIdx) => (
                            <div key={cIdx}>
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
                </dl>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between gap-3 text-xs shrink-0">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {locale === 'en'
                    ? 'Verified Faculty · EIIN 112380'
                    : 'যাচাইকৃত শিক্ষক · EIIN 112380'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => setDetailTeacher(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
              >
                {locale === 'en' ? 'Close' : 'বন্ধ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
