'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  canOptimizeWithNextImage,
  TEACHER_BIO_MAX_LENGTH,
} from '@/lib/data/teacher-profile';
import { compressImageFile, formatFileBytes } from '@/lib/media/compress';

export interface FacultyPrefillTeacher {
  id: string;
  serial_number: number | null;
  name_bn: string;
  name_en: string;
  designation_bn: string;
  designation_en: string;
  department: string;
  subject: string;
  qualification_bn: string;
  qualification_en: string;
  phone: string;
  email: string;
  experience: string;
  joining_year: string;
  bio: string;
  photo_url: string;
}

export interface FacultyPendingSubmission {
  id: string;
  teacher_id: string;
  submitted_name_bn: string;
  submitted_name_en: string;
  submitted_designation_bn: string;
  submitted_designation_en: string;
  submitted_department: string;
  submitted_subject?: string | null;
  submitted_qualification_bn?: string | null;
  submitted_qualification_en?: string | null;
  submitted_phone?: string | null;
  submitted_email?: string | null;
  submitted_experience?: string | null;
  submitted_joining_year?: string | null;
  submitted_bio?: string | null;
  submitted_photo_url?: string | null;
  teacher_note?: string | null;
  updated_at?: string;
}

const DEPARTMENT_OPTIONS = [
  'বিজ্ঞান (Science)',
  'ব্যবসায় শিক্ষা (Business)',
  'মানবিক (Humanities)',
  'ভাষা ও সাহিত্য (Languages)',
  'প্রশাসন ও সাধারণ (Administration)',
];

const TRACKED_OPTIONAL_KEYS: Array<{ key: keyof FacultyPrefillTeacher; label: string }> = [
  { key: 'phone', label: 'মোবাইল নম্বর' },
  { key: 'department', label: 'বিভাগ' },
  { key: 'subject', label: 'পাঠদানের বিষয়' },
  { key: 'qualification_bn', label: 'যোগ্যতা (বাংলা)' },
  { key: 'qualification_en', label: 'Qualification (EN)' },
  { key: 'email', label: 'অফিসিয়াল ইমেইল' },
  { key: 'experience', label: 'অভিজ্ঞতা' },
  { key: 'joining_year', label: 'যোগদানের সাল' },
  { key: 'bio', label: 'পরিচিতি (Bio)' },
  { key: 'photo_url', label: 'প্রোফাইল ছবি' },
];

function countMissingFields(teacher: FacultyPrefillTeacher): number {
  return TRACKED_OPTIONAL_KEYS.filter(({ key }) => !String(teacher[key] || '').trim()).length;
}

function FieldStatusTag({
  value,
  baseline,
}: {
  value: string;
  baseline?: string;
}) {
  const hasValue = Boolean(value.trim());
  const isModified = baseline !== undefined && value.trim() !== baseline.trim();

  if (isModified) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
        পরিবর্তিত
      </span>
    );
  }

  if (hasValue) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
        তথ্য আছে ✓
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
      খালি / পূরণ করুন
    </span>
  );
}

export function FacultyUpdateClient() {
  const [configChecking, setConfigChecking] = useState(true);
  const [pinConfigured, setPinConfigured] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);

  // Security: Keep unlocked bearer token strictly in React memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [teachers, setTeachers] = useState<FacultyPrefillTeacher[]>([]);
  const [pendingByTeacherId, setPendingByTeacherId] = useState<Record<string, FacultyPendingSubmission>>({});
  const [rosterSearch, setRosterSearch] = useState('');

  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    name_bn: '',
    name_en: '',
    designation_bn: '',
    designation_en: '',
    department: DEPARTMENT_OPTIONS[4],
    subject: '',
    qualification_bn: '',
    qualification_en: '',
    phone: '',
    email: '',
    experience: '',
    joining_year: '',
    bio: '',
    photo_url: '',
    teacher_note: '',
  });

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoCompressedMsg, setPhotoCompressedMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    id: string;
    teacherNameBn: string;
    updatedExisting: boolean;
    submittedAt: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/faculty-update/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setPinConfigured(Boolean(data?.configured));
        setMigrationRequired(Boolean(data?.migrationRequired));
      })
      .catch(() => {
        // fallback to letting user attempt PIN submit
      })
      .finally(() => {
        if (active) setConfigChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  const existingPendingForSelected = selectedTeacherId
    ? pendingByTeacherId[selectedTeacherId] || null
    : null;

  const filteredTeachers = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name_bn.toLowerCase().includes(q) ||
        t.name_en.toLowerCase().includes(q) ||
        t.designation_bn.toLowerCase().includes(q) ||
        (t.subject && t.subject.toLowerCase().includes(q)) ||
        (t.serial_number !== null && String(t.serial_number).includes(q))
    );
  }, [teachers, rosterSearch]);

  const loadTeacherIntoForm = (
    teacher: FacultyPrefillTeacher,
    pending?: FacultyPendingSubmission | null
  ) => {
    setSelectedTeacherId(teacher.id);
    setSubmittedReceipt(null);
    setFormError(null);
    setPhotoCompressedMsg(null);

    if (pending) {
      setFormState({
        name_bn: pending.submitted_name_bn || teacher.name_bn || '',
        name_en: pending.submitted_name_en || teacher.name_en || '',
        designation_bn: pending.submitted_designation_bn || teacher.designation_bn || '',
        designation_en: pending.submitted_designation_en || teacher.designation_en || '',
        department: pending.submitted_department || teacher.department || DEPARTMENT_OPTIONS[4],
        subject: pending.submitted_subject ?? teacher.subject ?? '',
        qualification_bn: pending.submitted_qualification_bn ?? teacher.qualification_bn ?? '',
        qualification_en: pending.submitted_qualification_en ?? teacher.qualification_en ?? '',
        phone: pending.submitted_phone ?? teacher.phone ?? '',
        email: pending.submitted_email ?? teacher.email ?? '',
        experience: pending.submitted_experience ?? teacher.experience ?? '',
        joining_year: pending.submitted_joining_year ?? teacher.joining_year ?? '',
        bio: pending.submitted_bio ?? teacher.bio ?? '',
        photo_url: pending.submitted_photo_url ?? teacher.photo_url ?? '',
        teacher_note: pending.teacher_note || '',
      });
      return;
    }

    setFormState({
      name_bn: teacher.name_bn || '',
      name_en: teacher.name_en || '',
      designation_bn: teacher.designation_bn || '',
      designation_en: teacher.designation_en || '',
      department: teacher.department || DEPARTMENT_OPTIONS[4],
      subject: teacher.subject || '',
      qualification_bn: teacher.qualification_bn || '',
      qualification_en: teacher.qualification_en || '',
      phone: teacher.phone || '',
      email: teacher.email || '',
      experience: teacher.experience || '',
      joining_year: teacher.joining_year || '',
      bio: teacher.bio || '',
      photo_url: teacher.photo_url || '',
      teacher_note: '',
    });
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const trimmed = pinInput.trim();
    if (trimmed.length < 4) {
      setPinError('অনুগ্রহ করে কমপক্ষে ৪ অক্ষরের গ্রুপ পিন দিন।');
      return;
    }

    setVerifyingPin(true);
    try {
      const res = await fetch('/api/faculty-update/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPinError(json?.error || 'পিন যাচাই করা যায়নি।');
        return;
      }
      setSessionToken(json.token || null);
      setTeachers(Array.isArray(json.teachers) ? json.teachers : []);
      setPendingByTeacherId(json.pendingByTeacherId || {});
      setPinInput('');
    } catch {
      setPinError('নেটওয়ার্ক সমস্যার কারণে পিন যাচাই করা যায়নি।');
    } finally {
      setVerifyingPin(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionToken) return;
    setFormError(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 'teacher');
      const fd = new FormData();
      fd.append('file', compressed.file);
      const res = await fetch('/api/faculty-update/upload-photo', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setSessionToken(null);
        setPinError('সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় গ্রুপ পিন দিন।');
        return;
      }
      if (!res.ok || !json?.publicUrl) {
        setFormError(json?.error || 'ছবি আপলোড করা যায়নি।');
        return;
      }
      setFormState((prev) => ({ ...prev, photo_url: json.publicUrl }));
      setFormError(null);
      if (compressed.wasCompressed) {
        setPhotoCompressedMsg(
          `অটো-কম্প্রেস সম্পন্ন: ${formatFileBytes(compressed.originalBytes)} → ${formatFileBytes(compressed.compressedBytes)}`
        );
      } else {
        setPhotoCompressedMsg(null);
      }
    } catch {
      setFormError('ছবি আপলোডের সময় নেটওয়ার্ক ত্রুটি হয়েছে।');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !selectedTeacher) return;
    if (formState.bio.trim().length > TEACHER_BIO_MAX_LENGTH) {
      setFormError(
        `সংক্ষিপ্ত পরিচিতি (Bio) সর্বোচ্চ ${TEACHER_BIO_MAX_LENGTH} অক্ষরের মধ্যে রাখুন (বর্তমানে ${formState.bio.trim().length} অক্ষর)।`
      );
      return;
    }
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/faculty-update/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          teacher_id: selectedTeacher.id,
          ...formState,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setSessionToken(null);
        setPinError('আপনার ফর্ম সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার পিন দিন।');
        return;
      }
      if (!res.ok || !json?.submission) {
        setFormError(json?.error || 'তথ্য জমা দেওয়া যায়নি।');
        return;
      }

      const savedSub: FacultyPendingSubmission = json.submission;
      setPendingByTeacherId((prev) => ({
        ...prev,
        [selectedTeacher.id]: savedSub,
      }));
      setSubmittedReceipt({
        id: savedSub.id,
        teacherNameBn: formState.name_bn,
        updatedExisting: Boolean(json.updatedExisting),
        submittedAt: new Date().toLocaleString('bn-BD'),
      });
    } catch {
      setFormError('নেটওয়ার্ক সমস্যার কারণে ফর্ম জমা দেওয়া যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const departmentChoices = useMemo(() => {
    const set = new Set(DEPARTMENT_OPTIONS);
    if (formState.department && !set.has(formState.department)) {
      return [formState.department, ...DEPARTMENT_OPTIONS];
    }
    return DEPARTMENT_OPTIONS;
  }, [formState.department]);

  const inputClass =
    'w-full min-h-[42px] px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-colors';
  const labelClass = 'flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 mb-1.5';

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex flex-col">
      <header className="bg-[#0A192F] text-white border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
              <Image
                src="/assets/aistudio/madanpur_rahmania_high_school_logo_transparent.png"
                alt="মদনপুর রহমানিয়া উচ্চ বিদ্যালয় লোগো"
                width={34}
                height={34}
                className="object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · EIIN 112380
              </p>
              <h1 className="text-sm sm:text-base font-bold truncate">
                শিক্ষক প্রোফাইল তথ্য যাচাই ও হালনাগাদ ফর্ম
              </h1>
            </div>
          </div>

          <Link
            href="/teachers"
            className="text-xs font-medium text-slate-200 hover:text-white border border-white/15 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors"
          >
            ওয়েবসাইট দেখুন
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {!sessionToken ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  টিচার্স গ্রুপ পিন (Passcode) দিন
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  শুধুমাত্র বিদ্যালয়ের শিক্ষকদের জন্য সংরক্ষিত ফর্ম
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 leading-relaxed space-y-1.5">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>কীভাবে ফর্ম পূরণ করবেন?</span>
              </p>
              <p>
                ১) প্রধান শিক্ষক / অফিসিয়াল টিচার্স গ্রুপে দেওয়া পিন দিয়ে ফর্মটি আনলক করুন।
              </p>
              <p>
                ২) তালিকা থেকে আপনার নাম নির্বাচন করে বিদ্যমান তথ্য যাচাই ও খালি ঘর পূরণ করুন।
              </p>
              <p>
                ৩) জমা দেওয়ার পর প্রধান শিক্ষক/অ্যাডমিন যাচাই করে অনুমোদন দিলে ওয়েবসাইটে আপডেট হবে।
              </p>
            </div>

            {!configChecking && (!pinConfigured || migrationRequired) && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">ফর্ম পিন এখনো সেট করা হয়নি</p>
                  <p className="mt-0.5 text-amber-800">
                    {migrationRequired
                      ? 'ডাটাবেজে Migration 015 চালু করে অ্যাডমিন প্যানেল থেকে টিচার্স গ্রুপ পিন নির্ধারণ করতে হবে।'
                      : 'অনুগ্রহ করে প্রধান শিক্ষক বা সুপার অ্যাডমিনকে Admin Panel > Teachers পাতা থেকে গ্রুপ পিন সেট করতে বলুন।'}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <label htmlFor="faculty-group-pin" className="block text-xs font-semibold text-slate-800 mb-1.5">
                  গ্রুপ পিন / পাসকোড *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="faculty-group-pin"
                    type={showPin ? 'text' : 'password'}
                    autoComplete="off"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="টিচার্স গ্রুপের পিন লিখুন..."
                    className={`${inputClass} pl-10 pr-10 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'পিন লুকান' : 'পিন দেখান'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {pinError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3.5 py-2.5 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pinError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={verifyingPin}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {verifyingPin ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>ফর্ম আনলক করুন</span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : submittedReceipt && selectedTeacher ? (
          <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                <Clock className="w-3.5 h-3.5" />
                অ্যাডমিনের অনুমোদনের অপেক্ষায়
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-1">
                {submittedReceipt.updatedExisting
                  ? 'আপনার পূর্বের আবেদনটি হালনাগাদ হয়েছে'
                  : 'আপনার তথ্য সফলভাবে জমা হয়েছে'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                ধন্যবাদ, <strong className="text-slate-900">{submittedReceipt.teacherNameBn}</strong>। আপনার প্রোফাইল
                তথ্য ও ছবি অ্যাডমিন প্যানেলে পাঠানো হয়েছে। প্রধান শিক্ষক বা অ্যাডমিন যাচাই করে অনুমোদন দিলে
                তাৎক্ষণিকভাবে ওয়েবসাইটে প্রকাশিত হবে।
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">আবেদন রেফারেন্স:</span>
                <span className="font-mono font-semibold text-slate-800">
                  #{submittedReceipt.id.slice(0, 8).toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">জমার সময়:</span>
                <span className="font-medium text-slate-800">{submittedReceipt.submittedAt}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() =>
                  loadTeacherIntoForm(selectedTeacher, pendingByTeacherId[selectedTeacher.id])
                }
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                তথ্য পুনরায় দেখুন / সংশোধন করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTeacherId(null);
                  setSubmittedReceipt(null);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
              >
                তালিকায় ফিরে যান
              </button>
            </div>
          </div>
        ) : !selectedTeacher ? (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    আপনার নাম নির্বাচন করুন ({teachers.length} জন শিক্ষক)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    তালিকা থেকে আপনার প্রোফাইল বেছে নিন — বর্তমান তথ্য স্বয়ংক্রিয়ভাবে লোড হবে।
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="নাম, পদবি বা ক্রমিক খুঁজুন..."
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredTeachers.map((teacher) => {
                  const missingCount = countMissingFields(teacher);
                  const hasPending = Boolean(pendingByTeacherId[teacher.id]);
                  return (
                    <button
                      key={teacher.id}
                      type="button"
                      onClick={() =>
                        loadTeacherIntoForm(teacher, pendingByTeacherId[teacher.id] || null)
                      }
                      className="text-left bg-white hover:bg-emerald-50/40 border border-slate-200 hover:border-emerald-600/40 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 relative">
                          {teacher.photo_url ? (
                            canOptimizeWithNextImage(teacher.photo_url) ? (
                              <Image
                                src={teacher.photo_url}
                                alt={teacher.name_bn}
                                fill
                                referrerPolicy="no-referrer"
                                className="object-cover object-top"
                              />
                            ) : (
                              <div
                                role="img"
                                aria-label={teacher.name_bn}
                                className="w-full h-full bg-cover bg-top"
                                style={{ backgroundImage: `url(${JSON.stringify(teacher.photo_url)})` }}
                              />
                            )
                          ) : (
                            <GraduationCap className="w-5 h-5 text-emerald-700" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {teacher.serial_number !== null && (
                              <span className="text-[11px] font-mono font-bold text-slate-400">
                                #{teacher.serial_number < 10 ? `0${teacher.serial_number}` : teacher.serial_number}
                              </span>
                            )}
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {teacher.name_bn}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 truncate">{teacher.designation_bn}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {hasPending ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                                <Clock className="w-3 h-3" />
                                অনুমোদনের অপেক্ষায়
                              </span>
                            ) : missingCount === 0 ? (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                সব তথ্য পূর্ণ ✓
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                {missingCount}টি তথ্য খালি
                              </span>
                            )}
                            {!teacher.photo_url && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium">
                                ছবি নেই
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
                    </button>
                  );
                })}
              </div>

              {filteredTeachers.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-500">
                  আপনার অনুসন্ধানের সাথে কোনো শিক্ষকের নাম মেলেনি।
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedTeacherId(null);
                  setFormError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>শিক্ষক তালিকায় ফিরে যান</span>
              </button>

              {existingPendingForSelected && (
                <button
                  type="button"
                  onClick={() => loadTeacherIntoForm(selectedTeacher, null)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  মূল ডাটাবেজের তথ্যে রিসেট করুন
                </button>
              )}
            </div>

            {existingPendingForSelected && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">আপনার পূর্বের একটি আবেদন অ্যাডমিনের অনুমোদনের অপেক্ষায় রয়েছে</p>
                  <p className="mt-0.5 text-blue-800">
                    নিচে আপনার সর্বশেষ পাঠানো তথ্য লোড করা হয়েছে। প্রয়োজন হলে পরিবর্তন করে পুনরায় পাঠাতে পারেন।
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-7 space-y-6">
              <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono font-semibold text-emerald-700 uppercase">
                    ক্রমিক #{selectedTeacher.serial_number || '—'} · প্রোফাইল যাচাই ও হালনাগাদ
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    {selectedTeacher.name_bn}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    সবুজ চিহ্নিত তথ্যগুলো আগে থেকেই ডাটাবেজে আছে (ভুল থাকলে ঠিক করুন) এবং হলুদ চিহ্নিত খালি ঘরগুলো পূরণ করুন।
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitProfile} className="space-y-5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      প্রোফাইল ছবি (Upload Photo)
                    </span>
                    <FieldStatusTag value={formState.photo_url} baseline={selectedTeacher.photo_url} />
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="w-24 h-28 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 relative">
                      {formState.photo_url ? (
                        canOptimizeWithNextImage(formState.photo_url) ? (
                          <Image
                            src={formState.photo_url}
                            alt={formState.name_bn || 'Teacher photo'}
                            fill
                            referrerPolicy="no-referrer"
                            className="object-cover object-top"
                          />
                        ) : (
                          <div
                            role="img"
                            aria-label="Teacher photo preview"
                            className="w-full h-full bg-cover bg-top"
                            style={{ backgroundImage: `url(${JSON.stringify(formState.photo_url)})` }}
                          />
                        )
                      ) : (
                        <GraduationCap className="w-8 h-8 text-slate-300" />
                      )}
                    </div>

                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                          {uploadingPhoto ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>আপলোড হচ্ছে...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4" />
                              <span>{formState.photo_url ? 'নতুন ছবি পরিবর্তন করুন' : 'পোর্ট্রেট ছবি আপলোড করুন'}</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingPhoto}
                            onChange={handlePhotoUpload}
                          />
                        </label>

                        {formState.photo_url && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormState((prev) => ({ ...prev, photo_url: '' }));
                              setPhotoCompressedMsg(null);
                            }}
                            className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                          >
                            ছবি সরান
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        পরিষ্কার সামনের দিকের পাসপোর্ট/পোর্ট্রেট ছবি দিন — বড় ছবি আপলোড করলে স্বয়ংক্রিয়ভাবে সাইজ কমে যাবে (JPG, PNG বা WEBP)।
                      </p>
                      {photoCompressedMsg && (
                        <p className="text-[11px] font-medium text-emerald-700">
                          ✓ {photoCompressedMsg}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-name-bn" className={labelClass}>
                      <span>শিক্ষকের নাম (বাংলায়) *</span>
                      <FieldStatusTag value={formState.name_bn} baseline={selectedTeacher.name_bn} />
                    </label>
                    <input
                      id="fu-name-bn"
                      type="text"
                      required
                      value={formState.name_bn}
                      onChange={(e) => setFormState((prev) => ({ ...prev, name_bn: e.target.value }))}
                      placeholder="যেমন: মো. নজরুল ইসলাম"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="fu-name-en" className={labelClass}>
                      <span>Teacher&apos;s Name (English) *</span>
                      <FieldStatusTag value={formState.name_en} baseline={selectedTeacher.name_en} />
                    </label>
                    <input
                      id="fu-name-en"
                      type="text"
                      required
                      value={formState.name_en}
                      onChange={(e) => setFormState((prev) => ({ ...prev, name_en: e.target.value }))}
                      placeholder="MD. NAZRUL ISLAM"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-desig-bn" className={labelClass}>
                      <span>পদবি (বাংলায়) *</span>
                      <FieldStatusTag
                        value={formState.designation_bn}
                        baseline={selectedTeacher.designation_bn}
                      />
                    </label>
                    <input
                      id="fu-desig-bn"
                      type="text"
                      required
                      list="faculty-designation-presets"
                      value={formState.designation_bn}
                      onChange={(e) => {
                        const val = e.target.value;
                        let nextEn = formState.designation_en;
                        if (val === 'প্রধান শিক্ষক') nextEn = 'Head Teacher';
                        else if (val === 'সহকারী প্রধান শিক্ষক') nextEn = 'Assistant Head Teacher';
                        else if (val === 'সিনিয়র শিক্ষক') nextEn = 'Senior Teacher';
                        else if (val === 'সহকারী শিক্ষক') nextEn = 'Assistant Teacher';
                        setFormState((prev) => ({
                          ...prev,
                          designation_bn: val,
                          designation_en: nextEn,
                        }));
                      }}
                      className={inputClass}
                    />
                    <datalist id="faculty-designation-presets">
                      <option value="প্রধান শিক্ষক" />
                      <option value="সহকারী প্রধান শিক্ষক" />
                      <option value="সিনিয়র শিক্ষক" />
                      <option value="সহকারী শিক্ষক" />
                      <option value="প্রদর্শক" />
                      <option value="গ্রন্থাগারিক" />
                    </datalist>
                  </div>
                  <div>
                    <label htmlFor="fu-desig-en" className={labelClass}>
                      <span>Designation (English) *</span>
                      <FieldStatusTag
                        value={formState.designation_en}
                        baseline={selectedTeacher.designation_en}
                      />
                    </label>
                    <input
                      id="fu-desig-en"
                      type="text"
                      required
                      value={formState.designation_en}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, designation_en: e.target.value }))
                      }
                      placeholder="Assistant Teacher"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-department" className={labelClass}>
                      <span>বিভাগ / প্রশাসনিক শাখা (Department) *</span>
                      <FieldStatusTag
                        value={formState.department}
                        baseline={selectedTeacher.department}
                      />
                    </label>
                    <select
                      id="fu-department"
                      value={formState.department}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, department: e.target.value }))
                      }
                      className={inputClass}
                    >
                      {departmentChoices.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fu-subject" className={labelClass}>
                      <span>পাঠদানের বিষয় (Teaching Subject)</span>
                      <FieldStatusTag value={formState.subject} baseline={selectedTeacher.subject} />
                    </label>
                    <input
                      id="fu-subject"
                      type="text"
                      value={formState.subject}
                      onChange={(e) => setFormState((prev) => ({ ...prev, subject: e.target.value }))}
                      placeholder="যেমন: গণিত, বাংলা, ইংরেজি, বিজ্ঞান"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-qual-bn" className={labelClass}>
                      <span>শিক্ষাগত যোগ্যতা (বাংলায়)</span>
                      <FieldStatusTag
                        value={formState.qualification_bn}
                        baseline={selectedTeacher.qualification_bn}
                      />
                    </label>
                    <input
                      id="fu-qual-bn"
                      type="text"
                      value={formState.qualification_bn}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, qualification_bn: e.target.value }))
                      }
                      placeholder="যেমন: এম.এসসি, বি.এড"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="fu-qual-en" className={labelClass}>
                      <span>Qualification (English)</span>
                      <FieldStatusTag
                        value={formState.qualification_en}
                        baseline={selectedTeacher.qualification_en}
                      />
                    </label>
                    <input
                      id="fu-qual-en"
                      type="text"
                      value={formState.qualification_en}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, qualification_en: e.target.value }))
                      }
                      placeholder="M.Sc, B.Ed"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-phone" className={labelClass}>
                      <span>মোবাইল নম্বর</span>
                      <FieldStatusTag value={formState.phone} baseline={selectedTeacher.phone} />
                    </label>
                    <input
                      id="fu-phone"
                      type="tel"
                      value={formState.phone}
                      onChange={(e) => setFormState((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="017XX-XXXXXX"
                      className={`${inputClass} font-mono`}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      গোপনীয়তা: মোবাইল নম্বর শুধুমাত্র অ্যাডমিনের অফিসিয়াল রেকর্ডের জন্য — পাবলিক ওয়েবসাইটে দেখানো হবে না।
                    </p>
                  </div>

                  <div>
                    <label htmlFor="fu-email" className={labelClass}>
                      <span>অফিসিয়াল ইমেইল</span>
                      <FieldStatusTag value={formState.email} baseline={selectedTeacher.email} />
                    </label>
                    <input
                      id="fu-email"
                      type="email"
                      value={formState.email}
                      onChange={(e) => setFormState((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="teacher@mrhs.edu.bd"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fu-experience" className={labelClass}>
                      <span>অভিজ্ঞতা (Experience)</span>
                      <FieldStatusTag
                        value={formState.experience}
                        baseline={selectedTeacher.experience}
                      />
                    </label>
                    <input
                      id="fu-experience"
                      type="text"
                      value={formState.experience}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, experience: e.target.value }))
                      }
                      placeholder="যেমন: ১২+ বছর"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="fu-joining-year" className={labelClass}>
                      <span>যোগদানের সাল (Joining Year)</span>
                      <FieldStatusTag
                        value={formState.joining_year}
                        baseline={selectedTeacher.joining_year}
                      />
                    </label>
                    <input
                      id="fu-joining-year"
                      type="text"
                      value={formState.joining_year}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, joining_year: e.target.value }))
                      }
                      placeholder="যেমন: ২০১৪"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="fu-bio" className={labelClass}>
                    <span>সংক্ষিপ্ত পরিচয় ও যোগ্যতার বিবরণী (Bio)</span>
                    <FieldStatusTag value={formState.bio} baseline={selectedTeacher.bio} />
                  </label>
                  <textarea
                    id="fu-bio"
                    rows={3}
                    maxLength={TEACHER_BIO_MAX_LENGTH}
                    value={formState.bio}
                    onChange={(e) => setFormState((prev) => ({ ...prev, bio: e.target.value }))}
                    placeholder="যেমন: দীর্ঘ ১২ বছর ধরে বিজ্ঞান বিভাগে গণিত ও পদার্থবিজ্ঞান পাঠদান করছেন..."
                    className={`${inputClass} min-h-[88px]`}
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500">
                      প্রোফাইল কার্ড সুন্দর রাখতে ২–৩ বাক্যে সংক্ষিপ্ত পরিচিতি লিখুন।
                    </span>
                    <span
                      className={`font-mono tabular-nums shrink-0 ${
                        formState.bio.length > TEACHER_BIO_MAX_LENGTH
                          ? 'text-red-600 font-semibold'
                          : 'text-slate-400'
                      }`}
                    >
                      {formState.bio.length}/{TEACHER_BIO_MAX_LENGTH}
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="fu-note" className={labelClass}>
                    <span>অ্যাডমিনের জন্য কোনো মন্তব্য (ঐচ্ছিক)</span>
                  </label>
                  <input
                    id="fu-note"
                    type="text"
                    value={formState.teacher_note}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, teacher_note: e.target.value }))
                    }
                    placeholder="যদি কোনো বিশেষ সংশোধন বা মন্তব্য জানাতে চান..."
                    className={inputClass}
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
                  নোট: ওয়েবসাইটে প্রদর্শন ক্রম (Display Order) অ্যাডমিন ও প্রধান শিক্ষক কর্তৃক নির্ধারিত হয়। ফর্ম জমা দিলে সরাসরি পাবলিক সাইটে পরিবর্তন না হয়ে অনুমোদনের জন্য অ্যাডমিন প্যানেলে যাবে।
                </div>

                {formError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3.5 py-2.5 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSelectedTeacherId(null)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingPhoto}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>জমা হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>যাচাইয়ের জন্য অ্যাডমিনের কাছে পাঠান</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
