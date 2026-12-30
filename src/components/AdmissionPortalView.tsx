'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n/context';
import {
  GraduationCap,
  Send,
  User,
  Users,
  Phone,
  Mail,
  Search,
  AlertCircle,
  Upload,
  RefreshCw,
  Camera,
  FileBadge,
  Printer,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Building2,
  QrCode,
  Info,
  Calendar,
  Clock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Check,
  Award,
  School,
  Hash,
  UserCheck,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getSchoolData, type SchoolSettingsRecord } from '@/lib/data/school-store';
import { broadcastTableUpdate, subscribeToTable } from '@/lib/supabase/realtime';
import { uploadImageToStorage, resolveStorageUrl } from '@/lib/supabase/storage';
import { compressImageFile, formatFileBytes } from '@/lib/media/compress';
import { AdmissionReceipt, type AdmissionReceiptData } from './AdmissionReceipt';

type AdmissionPayMethod = 'banglaqr';
type PortalMode = 'apply' | 'track';
type StepId = 1 | 2 | 3 | 4 | 5;

const INITIAL_FORM = {
  session_id: '',
  academic_year: 2026,
  student_name_bn: '',
  student_name_en: '',
  applying_for_class: 'Class 6',
  desired_stream: 'General',
  gender: '' as '' | 'male' | 'female',
  date_of_birth: '',
  birth_registration_no: '',
  father_name: '',
  mother_name: '',
  guardian_phone: '',
  guardian_email: '',
  present_address: '',
  previous_school_name: '',
  previous_exam_gpa: '',
  student_photo_url: '',
  birth_certificate_url: '',
  birth_certificate_name: '',
  extra_doc_ref: '',
  extra_doc_name: '',
  payment_choice: 'pay_at_school' as 'online_mfs' | 'pay_at_school',
  payment_method: 'banglaqr' as AdmissionPayMethod,
  payment_sender_number: '',
  transaction_id: '',
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

function calculateAgeText(dob: string, isEn: boolean): string {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return '';
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return '';
  const now = new Date();
  if (birth > now) return '';

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';

  if (isEn) {
    return months > 0
      ? `${years} ${years === 1 ? 'Year' : 'Years'} ${months} ${months === 1 ? 'Month' : 'Months'}`
      : `${years} ${years === 1 ? 'Year' : 'Years'}`;
  }
  return months > 0
    ? `${toBnDigits(years)} বছর ${toBnDigits(months)} মাস`
    : `${toBnDigits(years)} বছর`;
}

function classLabel(cls: string, isEn: boolean): string {
  const map: Record<string, { bn: string; en: string }> = {
    'Class 6': { bn: 'ষষ্ঠ শ্রেণি', en: 'Class 6' },
    'Class 7': { bn: 'সপ্তম শ্রেণি', en: 'Class 7' },
    'Class 8': { bn: 'অষ্টম শ্রেণি', en: 'Class 8' },
    'Class 9': { bn: 'নবম শ্রেণি', en: 'Class 9' },
  };
  return map[cls] ? (isEn ? map[cls].en : map[cls].bn) : cls;
}

function streamLabel(stream: string, isEn: boolean): string {
  const map: Record<string, { bn: string; en: string }> = {
    Science: { bn: 'বিজ্ঞান', en: 'Science' },
    'Business Studies': { bn: 'ব্যবসায় শিক্ষা', en: 'Business Studies' },
    Humanities: { bn: 'মানবিক', en: 'Humanities' },
    General: { bn: 'সাধারণ', en: 'General' },
  };
  return map[stream] ? (isEn ? map[stream].en : map[stream].bn) : stream;
}

interface FieldShellProps {
  label: string;
  required?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}

function FieldShell({ label, required, icon: Icon, children, hint, className = '' }: FieldShellProps) {
  return (
    <div className={className}>
      <label className="block text-[13px] font-semibold text-slate-800 mb-1.5 leading-snug">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 flex items-center text-slate-400">
          <Icon className="w-4 h-4" />
        </span>
        {children}
      </div>
      {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

const INPUT_CLS =
  'w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white rounded-xl border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[#0F2C59] focus:ring-4 focus:ring-[#0F2C59]/10 transition-all';

const SELECT_CLS =
  'w-full min-h-[44px] pl-10 pr-9 py-2.5 text-sm text-slate-900 bg-white rounded-xl border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[#0F2C59] focus:ring-4 focus:ring-[#0F2C59]/10 transition-all appearance-none cursor-pointer bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%2716%27%20height%3D%2716%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%2364748b%27%20stroke-width%3D%272%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27%2F%3E%3C%2Fsvg%3E")] bg-[length:16px_16px] bg-[position:right_12px_center] bg-no-repeat';

export function AdmissionPortalView() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const cardTopRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<PortalMode>('apply');
  const [step, setStep] = useState<StepId>(1);
  const [maxVisitedStep, setMaxVisitedStep] = useState<StepId>(1);

  const [sessions, setSessions] = useState<Array<{ id: string; name: string; is_current: boolean }>>([]);
  const [paymentConfig, setPaymentConfig] = useState<Partial<SchoolSettingsRecord> | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoSavedInfo, setPhotoSavedInfo] = useState('');
  const [isUploadingBirthDoc, setIsUploadingBirthDoc] = useState(false);
  const [isUploadingExtraDoc, setIsUploadingExtraDoc] = useState(false);
  const [docError, setDocError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AdmissionReceiptData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicateAppNo, setDuplicateAppNo] = useState('');
  const [savedDraft, setSavedDraft] = useState<{
    form: typeof INITIAL_FORM;
    step: StepId;
    updatedAt: string;
  } | null>(null);
  const [draftLoadedChecked, setDraftLoadedChecked] = useState(false);

  // Status Lookup State
  const [searchAppNo, setSearchAppNo] = useState('');
  const [searchVerify, setSearchVerify] = useState('');
  const [searchResult, setSearchResult] = useState<
    (AdmissionReceiptData & { review_notes?: string; enrolled_student_code?: string }) | 'not_found' | null
  >(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchReceipt, setShowSearchReceipt] = useState(false);
  const [latePaySender, setLatePaySender] = useState('');
  const [latePayTrx, setLatePayTrx] = useState('');
  const [isSubmittingLatePay, setIsSubmittingLatePay] = useState(false);
  const [latePayError, setLatePayError] = useState('');
  const [latePaySuccess, setLatePaySuccess] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem('mrhs_admission_draft_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          const f = parsed?.form;
          const hasContent = Boolean(
            f &&
              (String(f.student_name_bn || '').trim() ||
                String(f.student_name_en || '').trim() ||
                String(f.birth_registration_no || '').trim() ||
                String(f.guardian_phone || '').trim())
          );
          if (hasContent) {
            const parsedStep = Number(parsed?.step);
            const safeStep: StepId =
              parsedStep >= 1 && parsedStep <= 5 ? (parsedStep as StepId) : 1;
            setSavedDraft({
              form: {
                ...INITIAL_FORM,
                ...f,
                transaction_id: '',
                payment_sender_number: '',
              },
              step: safeStep,
              updatedAt: String(parsed?.updatedAt || ''),
            });
          }
        }
      } catch {
        // Ignore storage parsing errors
      } finally {
        setDraftLoadedChecked(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!draftLoadedChecked || submittedRecord || typeof window === 'undefined') return;
    const hasMeaningfulInput = Boolean(
      form.student_name_bn.trim() ||
        form.student_name_en.trim() ||
        form.birth_registration_no.trim() ||
        form.guardian_phone.trim() ||
        form.father_name.trim() ||
        form.mother_name.trim()
    );
    if (!hasMeaningfulInput) return;

    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          'mrhs_admission_draft_v1',
          JSON.stringify({
            form: {
              ...form,
              transaction_id: '',
              payment_sender_number: '',
            },
            step,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore quota errors
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [form, step, draftLoadedChecked, submittedRecord]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    (supabase.from('academic_sessions') as any)
      .select('id, name, is_current, status')
      .in('status', ['active', 'upcoming'])
      .order('start_date', { ascending: false })
      .then(({ data }: any) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setSessions(data);
        const preferred = data.find((s: any) => s.is_current) || data[0];
        const parsedYear = Number(preferred.name?.match(/\d{4}/)?.[0]) || 2026;
        setForm((prev) => ({
          ...prev,
          session_id: prev.session_id || preferred.id,
          academic_year: parsedYear,
        }));
      });

    const loadPaymentSettings = async () => {
      try {
        const rows = await getSchoolData<SchoolSettingsRecord>('school_settings');
        if (!active || !rows[0]) return;
        setPaymentConfig(rows[0]);
      } catch {
        // Non-blocking
      }
    };

    void loadPaymentSettings();
    const unsubSettings = subscribeToTable('school_settings', () => {
      void loadPaymentSettings();
    });

    return () => {
      active = false;
      unsubSettings();
    };
  }, []);

  const hasBanglaQrOption = Boolean(paymentConfig?.banglaqr_enabled);
  const configuredFeeAmount = Number(paymentConfig?.admission_fee_amount || 0);
  const computedAge = useMemo(
    () => calculateAgeText(form.date_of_birth, isEn),
    [form.date_of_birth, isEn]
  );

  const selectedSessionName = useMemo(() => {
    const found = sessions.find((s) => s.id === form.session_id);
    if (found) return found.name;
    return isEn ? String(form.academic_year) : toBnDigits(form.academic_year);
  }, [sessions, form.session_id, form.academic_year, isEn]);

  const steps: Array<{
    id: StepId;
    label: string;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = useMemo(
    () => [
      {
        id: 1,
        label: isEn ? 'Student' : 'শিক্ষার্থী',
        title: isEn ? 'Student Information' : 'শিক্ষার্থীর তথ্য',
        subtitle: isEn
          ? 'Upload a clear passport photo and enter student identity details.'
          : 'স্পষ্ট পাসপোর্ট সাইজের ছবি আপলোড করুন এবং শিক্ষার্থীর মৌলিক তথ্য লিখুন।',
        icon: User,
      },
      {
        id: 2,
        label: isEn ? 'Academic' : 'পূর্ববর্তী শিক্ষা',
        title: isEn ? 'Academic Background & Documents' : 'পূর্ববর্তী শিক্ষা ও ডকুমেন্টস',
        subtitle: isEn
          ? 'Provide previous school details and upload protected copies if available.'
          : 'পূর্ববর্তী বিদ্যালয়ের তথ্য দিন এবং জন্ম নিবন্ধন/নম্বরপত্রের কপি সংযুক্ত করুন।',
        icon: BookOpen,
      },
      {
        id: 3,
        label: isEn ? 'Parents' : 'পিতা-মাতা',
        title: isEn ? 'Parents & Contact Details' : 'পিতা-মাতা ও যোগাযোগের তথ্য',
        subtitle: isEn
          ? 'Official SMS notifications and admission updates will be sent to this mobile number.'
          : 'ভর্তি সংক্রান্ত সকল আপডেট ও এসএমএস এই অভিভাবকের মোবাইল নম্বরে পাঠানো হবে।',
        icon: Users,
      },
      {
        id: 4,
        label: isEn ? 'Address' : 'ঠিকানা',
        title: isEn ? 'Present Address & Review' : 'বর্তমান ঠিকানা ও তথ্য যাচাই',
        subtitle: isEn
          ? 'Enter your complete residential address and double-check entered details.'
          : 'সম্পূর্ণ বর্তমান ঠিকানা লিখুন এবং পূর্বের দেওয়া তথ্যগুলো এক নজরে মিলিয়ে নিন।',
        icon: MapPin,
      },
      {
        id: 5,
        label: isEn ? 'Payment' : 'পেমেন্ট ও জমা',
        title: isEn ? 'Application Fee & Submit' : 'আবেদন ফি ও চূড়ান্ত দাখিল',
        subtitle: isEn
          ? 'Choose BanglaQR or School-Counter Cash payment to complete your application.'
          : 'বাংলা কিউআর অথবা স্কুল কাউন্টারে নগদ পরিশোধ বেছে নিয়ে আবেদন জমা দিন।',
        icon: Wallet,
      },
    ],
    [isEn]
  );

  const activeStepMeta = steps.find((s) => s.id === step) || steps[0];
  const progressPercent = ((step - 1) / (steps.length - 1)) * 100;

  const scrollToCardTop = () => {
    cardTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setErrorMsg('');
    setDuplicateAppNo('');
    setForm((prev) => {
      if (name === 'applying_for_class' && value !== 'Class 9') {
        return { ...prev, applying_for_class: value, desired_stream: 'General' };
      }
      return { ...prev, [name]: value };
    });
  };

  const handlePrivateDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'birth_certificate' | 'supporting_doc'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (kind === 'birth_certificate') setIsUploadingBirthDoc(true);
    else setIsUploadingExtraDoc(true);
    setDocError('');

    try {
      const compressed = file.type.startsWith('image/')
        ? await compressImageFile(file, 'document_scan')
        : {
            file,
            originalBytes: file.size,
            compressedBytes: file.size,
            wasCompressed: false,
            savedPercent: 0,
          };

      const fd = new FormData();
      fd.append('file', compressed.file);
      fd.append('kind', kind);
      const res = await fetch('/api/admissions/upload-doc', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Document upload failed.');
      }

      const displayName = compressed.wasCompressed
        ? `${json.fileName || compressed.file.name} (${formatFileBytes(compressed.compressedBytes)})`
        : json.fileName || file.name;

      if (kind === 'birth_certificate') {
        setForm((prev) => ({
          ...prev,
          birth_certificate_url: json.privateRef,
          birth_certificate_name: displayName,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          extra_doc_ref: json.privateRef,
          extra_doc_name: displayName,
        }));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setDocError(
        msg ||
          (isEn
            ? 'Private document upload failed.'
            : 'প্রাইভেট ডকুমেন্ট আপলোডে সমস্যা হয়েছে।')
      );
    } finally {
      setIsUploadingBirthDoc(false);
      setIsUploadingExtraDoc(false);
    }
  };

  const handleStudentPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    setPhotoError('');
    setPhotoSavedInfo('');
    try {
      const { publicUrl, wasCompressed, originalBytes, compressedBytes } =
        await uploadImageToStorage(file, 'admissions', { maxSizeMb: 5 });
      setForm((prev) => ({ ...prev, student_photo_url: publicUrl }));
      if (wasCompressed) {
        setPhotoSavedInfo(
          isEn
            ? `Optimized: ${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}`
            : `অপ্টিমাইজ সম্পন্ন: ${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}`
        );
      } else {
        setPhotoSavedInfo(isEn ? 'Photo attached successfully.' : 'ছবি সফলভাবে যুক্ত হয়েছে।');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setPhotoError(
        msg || (isEn ? 'Failed to upload student photo.' : 'শিক্ষার্থীর ছবি আপলোডে সমস্যা হয়েছে।')
      );
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const validateStep = (targetStep: StepId): string => {
    if (targetStep === 1) {
      if (form.student_name_bn.trim().length < 2) {
        return isEn
          ? 'Please enter the student name in Bangla.'
          : 'অনুগ্রহ করে শিক্ষার্থীর বাংলা পূর্ণ নাম লিখুন।';
      }
      if (form.student_name_en.trim().length < 2) {
        return isEn
          ? 'Please enter the student name in English.'
          : 'অনুগ্রহ করে শিক্ষার্থীর ইংরেজি পূর্ণ নাম লিখুন।';
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
        return isEn
          ? 'Please select the student date of birth.'
          : 'অনুগ্রহ করে শিক্ষার্থীর জন্ম তারিখ নির্বাচন করুন।';
      }
      if (!form.gender) {
        return isEn
          ? 'Please select gender.'
          : 'অনুগ্রহ করে শিক্ষার্থীর লিঙ্গ নির্বাচন করুন।';
      }
      if (!form.applying_for_class) {
        return isEn
          ? 'Please select the class you are applying for.'
          : 'অনুগ্রহ করে ভর্তিচ্ছু শ্রেণি নির্বাচন করুন।';
      }
      if (
        form.applying_for_class === 'Class 9' &&
        !['Science', 'Business Studies', 'Humanities'].includes(form.desired_stream)
      ) {
        return isEn
          ? 'Please select your preferred group for Class 9.'
          : 'নবম শ্রেণির জন্য পছন্দের বিভাগ নির্বাচন করুন।';
      }
      const cleanBirthReg = form.birth_registration_no.replace(/\s+/g, '');
      if (!/^\d{10,17}$/.test(cleanBirthReg)) {
        return isEn
          ? 'Please enter a valid 10 to 17 digit digital Birth Registration number.'
          : 'অনুগ্রহ করে ১০ থেকে ১৭ ডিজিটের সঠিক ডিজিটাল জন্ম নিবন্ধন নম্বর দিন।';
      }
    }

    if (targetStep === 3) {
      if (form.father_name.trim().length < 2) {
        return isEn
          ? "Please enter father's full name."
          : 'অনুগ্রহ করে পিতার পূর্ণ নাম লিখুন।';
      }
      if (form.mother_name.trim().length < 2) {
        return isEn
          ? "Please enter mother's full name."
          : 'অনুগ্রহ করে মাতার পূর্ণ নাম লিখুন।';
      }
      const cleanPhone = form.guardian_phone.replace(/[\s-]/g, '');
      if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
        return isEn
          ? 'Please enter a valid 11-digit Bangladeshi mobile number (e.g., 017XXXXXXXX).'
          : 'অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।';
      }
      if (
        form.guardian_email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardian_email.trim())
      ) {
        return isEn
          ? 'Please enter a valid email address.'
          : 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন অথবা খালি রাখুন।';
      }
    }

    if (targetStep === 4) {
      if (form.present_address.trim().length < 3) {
        return isEn
          ? 'Please enter the complete present address.'
          : 'অনুগ্রহ করে বর্তমান ঠিকানা বিস্তারিত লিখুন।';
      }
    }

    return '';
  };

  const handleNextStep = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      scrollToCardTop();
      return;
    }
    setErrorMsg('');
    if (step < 5) {
      const next = (step + 1) as StepId;
      setStep(next);
      setMaxVisitedStep((prev) => (next > prev ? next : prev));
      scrollToCardTop();
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    if (step > 1) {
      setStep((step - 1) as StepId);
      scrollToCardTop();
    }
  };

  const handleJumpToStep = (target: StepId) => {
    if (target === step) return;
    if (target < step) {
      setErrorMsg('');
      setStep(target);
      scrollToCardTop();
      return;
    }
    // Validate intermediate steps before jumping forward
    for (let s = step; s < target; s += 1) {
      const err = validateStep(s as StepId);
      if (err) {
        setStep(s as StepId);
        setErrorMsg(err);
        scrollToCardTop();
        return;
      }
    }
    setErrorMsg('');
    setStep(target);
    setMaxVisitedStep((prev) => (target > prev ? target : prev));
    scrollToCardTop();
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 5) {
      handleNextStep();
      return;
    }

    setErrorMsg('');
    setDuplicateAppNo('');

    if (!isSupabaseConfigured) {
      setErrorMsg(
        isEn ? 'Database connection is not configured.' : 'ডাটাবেজ সংযোগ কনফিগার করা হয়নি।'
      );
      return;
    }

    // Full validation pass across steps 1, 3, 4
    for (const s of [1, 3, 4] as StepId[]) {
      const stepErr = validateStep(s);
      if (stepErr) {
        setStep(s);
        setErrorMsg(stepErr);
        scrollToCardTop();
        return;
      }
    }

    if (!hasBanglaQrOption && form.payment_choice === 'online_mfs') {
      setErrorMsg(
        isEn
          ? 'BanglaQR payment is not enabled yet. Please select "School-Counter Cash Payment" to submit your application.'
          : 'বাংলা কিউআর পেমেন্ট এখনো চালু করা হয়নি। আবেদন জমা দিতে "স্কুল কাউন্টারে নগদ পরিশোধ" নির্বাচন করুন।'
      );
      return;
    }

    const cleanBirthReg = form.birth_registration_no.replace(/\s+/g, '');
    const cleanPhone = form.guardian_phone.replace(/[\s-]/g, '');
    const isPayingOnline = hasBanglaQrOption && form.payment_choice === 'online_mfs';
    const cleanSender = form.payment_sender_number
      .replace(/[\s\-()]+/g, '')
      .replace(/^\+?88(?=01)/, '');
    const cleanTrxId = form.transaction_id.trim().toUpperCase();

    if (isPayingOnline) {
      if (!/^[A-Z0-9-]{4,30}$/.test(cleanTrxId)) {
        setErrorMsg(
          isEn
            ? 'Please enter a valid Transaction ID.'
            : 'অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি (Transaction ID) লিখুন।'
        );
        scrollToCardTop();
        return;
      }
      if (!/^01[3-9]\d{8}$/.test(cleanSender)) {
        setErrorMsg(
          isEn
            ? 'Please enter a valid 11-digit phone number (e.g., 01XXXXXXXXX).'
            : 'সঠিক ১১ ডিজিটের ফোন নাম্বার দিন (যেমন: 01XXXXXXXXX)।'
        );
        scrollToCardTop();
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const selectedSession = sessions.find((s) => s.id === form.session_id);
      const academicYear =
        Number(selectedSession?.name?.match(/\d{4}/)?.[0]) || form.academic_year || 2026;
      const streamValue = form.applying_for_class === 'Class 9' ? form.desired_stream : 'General';
      const extraDocuments = form.extra_doc_ref
        ? [
            {
              title: 'Academic Marksheet / Supporting Certificate',
              ref: form.extra_doc_ref,
              fileName: form.extra_doc_name,
            },
          ]
        : [];

      const res = await fetch('/api/admissions/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: form.session_id || null,
          academic_year: academicYear,
          student_name_bn: form.student_name_bn.trim(),
          student_name_en: form.student_name_en.trim(),
          gender: form.gender || 'male',
          date_of_birth: form.date_of_birth,
          birth_registration_no: cleanBirthReg,
          applying_for_class: form.applying_for_class,
          desired_stream: streamValue,
          father_name: form.father_name.trim(),
          mother_name: form.mother_name.trim(),
          guardian_phone: cleanPhone,
          guardian_email: form.guardian_email.trim() || null,
          present_address: form.present_address.trim(),
          previous_school_name: form.previous_school_name.trim() || null,
          previous_exam_gpa: form.previous_exam_gpa.trim() || null,
          student_photo_url: form.student_photo_url || null,
          birth_certificate_url: form.birth_certificate_url || null,
          extra_documents: extraDocuments,
          payment_choice: isPayingOnline ? 'online_mfs' : 'school_office',
          payment_method: isPayingOnline ? 'banglaqr' : 'school_office',
          payment_sender_number: isPayingOnline ? cleanSender : null,
          transaction_id: isPayingOnline ? cleanTrxId : null,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.record) {
        if (json?.existingApplicationNo) {
          setSearchAppNo(json.existingApplicationNo);
          setDuplicateAppNo(json.existingApplicationNo);
        }
        setErrorMsg(
          json?.error ||
            (isEn
              ? 'Failed to submit admission application. Please try again.'
              : 'ভর্তি আবেদন দাখিলে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।')
        );
        scrollToCardTop();
        return;
      }

      broadcastTableUpdate('student_admissions');
      setSubmittedRecord({
        ...json.record,
        student_photo_url: resolveStorageUrl(json.record.student_photo_url) || null,
      });
      try {
        window.localStorage.removeItem('mrhs_admission_draft_v1');
      } catch {
        // Ignore storage errors
      }
      setSavedDraft(null);
      setForm(INITIAL_FORM);
      setStep(1);
      setMaxVisitedStep(1);
      scrollToCardTop();
    } catch (err: unknown) {
      console.error('Admission submit error:', err);
      setErrorMsg(
        isEn ? 'Server connection error. Please try again.' : 'সার্ভার সংযোগে ত্রুটি হয়েছে।'
      );
      scrollToCardTop();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearchStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchAppNo.trim() || !searchVerify.trim()) return;

    setIsSearching(true);
    setSearchResult(null);
    setShowSearchReceipt(false);
    setLatePayError('');
    setLatePaySuccess('');

    try {
      const appNoParam = encodeURIComponent(searchAppNo.trim().toUpperCase());
      const verifyParam = encodeURIComponent(searchVerify.replace(/[\s-]+/g, ''));
      const res = await fetch(`/api/admissions/lookup?appNo=${appNoParam}&verify=${verifyParam}`, {
        method: 'GET',
        cache: 'no-store',
      });

      if (res.ok) {
        const json = await res.json();
        if (json?.found && json?.data) {
          setSearchResult({
            ...json.data,
            student_photo_url: resolveStorageUrl(json.data.student_photo_url),
          });
          return;
        }
      }

      // Fallback if authenticated admin checks status locally
      const { data } = await (supabase.from('student_admissions') as any)
        .select('*')
        .eq('application_no', searchAppNo.trim().toUpperCase())
        .maybeSingle();

      if (data) {
        setSearchResult({
          ...data,
          student_photo_url: resolveStorageUrl(data.student_photo_url),
        });
      } else {
        setSearchResult('not_found');
      }
    } catch {
      setSearchResult('not_found');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmitLateMfsPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchResult || searchResult === 'not_found') return;
    setLatePayError('');
    setLatePaySuccess('');
    setIsSubmittingLatePay(true);

    try {
      const res = await fetch('/api/admissions/submit-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationNo: searchResult.application_no,
          verify: searchVerify.trim(),
          paymentMethod: 'banglaqr',
          senderNumber: latePaySender.trim(),
          transactionId: latePayTrx.trim().toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'পেমেন্ট তথ্য জমা দেওয়া যায়নি।');
      }
      if (json.admission) {
        setSearchResult({
          ...json.admission,
          student_photo_url: resolveStorageUrl(json.admission.student_photo_url),
        });
      }
      setLatePaySender('');
      setLatePayTrx('');
      setLatePaySuccess(
        isEn
          ? 'BanglaQR payment details submitted! Admin will verify shortly.'
          : 'বাংলা কিউআর পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন যাচাই করলে স্ট্যাটাস Paid হয়ে যাবে।'
      );
    } catch (err: unknown) {
      setLatePayError(err instanceof Error ? err.message : 'পেমেন্ট জমা ব্যর্থ হয়েছে।');
    } finally {
      setIsSubmittingLatePay(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      {/* Rich Institutional Navy Hero Band */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#061426] via-[#0F2C59] to-[#163D76] pt-10 pb-28 sm:pt-14 sm:pb-32 no-print">
        {/* Subtle Architectural Grid & Lighting Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[720px] rounded-full bg-sky-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-10 h-48 w-48 rounded-full bg-amber-300/10 blur-3xl"
        />

        {/* Floating Subtle Academic Icon Frames (Desktop Only, Matching Reference Mood) */}
        <div
          aria-hidden="true"
          className="hidden lg:flex items-center justify-center w-14 h-14 rounded-2xl bg-white/95 text-[#0F2C59] shadow-xl absolute left-14 xl:left-24 top-16 -rotate-6"
        >
          <BookOpen className="w-6 h-6" />
        </div>
        <div
          aria-hidden="true"
          className="hidden lg:flex items-center justify-center w-14 h-14 rounded-2xl bg-white/95 text-[#0F2C59] shadow-xl absolute right-14 xl:right-24 bottom-24 rotate-6"
        >
          <GraduationCap className="w-6 h-6" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Crest & Unboxed Institutional Meta */}
          <div className="flex flex-col items-center gap-3 mb-5">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt="Madanpur Rahmania High School Crest"
                fill
                sizes="64px"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-amber-200/95 tracking-wide">
              <span>{isEn ? 'Madanpur Rahmania High School' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="font-mono tabular-nums">{isEn ? 'EIIN: 112380' : 'EIIN: 112380'}</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span>{isEn ? 'Est. 1937' : 'স্থাপিত ১৯৩৭'}</span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.18] max-w-2xl mx-auto [text-wrap:balance]">
            {isEn ? (
              <>
                Online <span className="font-serif italic font-normal text-amber-300">Admission</span> Form
              </>
            ) : (
              <>
                অনলাইন <span className="font-serif italic font-normal text-amber-300">ভর্তি আবেদন</span>
              </>
            )}
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-200/90 max-w-xl mx-auto leading-relaxed">
            {isEn
              ? `Direct online admission for Classes 6–9 · Session ${selectedSessionName}`
              : `আগামীর আলোকিত ভবিষ্যতের সন্ধানে · ৬ষ্ঠ থেকে ৯ম শ্রেণি · শিক্ষাবর্ষ ${selectedSessionName}`}
          </p>

          {/* Clean Mode Switcher (Interactive Segmented Tabs) */}
          <div className="mt-7 inline-flex items-center p-1 rounded-xl bg-white/10 border border-white/15 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                setMode('apply');
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'apply'
                  ? 'bg-white text-[#0F2C59] shadow-md'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>{isEn ? 'New Application' : 'নতুন আবেদন ফরম'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('track');
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'track'
                  ? 'bg-white text-[#0F2C59] shadow-md'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>{isEn ? 'Track & Print Receipt' : 'আবেদন যাচাই ও রসিদ'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Overlapping Elevated Workspace Container */}
      <div
        ref={cardTopRef}
        id="admission-form"
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 -mt-20 sm:-mt-22 pb-16 scroll-mt-24"
      >
        {mode === 'track' ? (
          /* ================= TRACK & PRINT RECEIPT MODE ================= */
          <div className="bg-white rounded-3xl shadow-[0_20px_60px_-20px_rgba(6,20,38,0.22)] border border-slate-200/70 overflow-hidden no-print">
            <div className="px-6 py-6 sm:px-10 sm:py-8 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0F2C59]/10 text-[#0F2C59]">
                  <Search className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {isEn ? 'Track Application & Print Receipt' : 'আবেদনের অবস্থা যাচাই ও রসিদ প্রিন্ট'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {isEn
                      ? 'Enter your Tracking ID and Guardian Mobile or Birth Registration number.'
                      : 'আপনার ট্র্যাকিং নম্বর ও অভিভাবকের মোবাইল অথবা জন্ম নিবন্ধন নম্বর দিয়ে অবস্থা দেখুন।'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <form
                onSubmit={handleSearchStatus}
                className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
              >
                <FieldShell
                  label={isEn ? 'Tracking ID' : 'ট্র্যাকিং নম্বর'}
                  required
                  icon={Hash}
                  className="sm:col-span-4"
                >
                  <input
                    type="text"
                    required
                    value={searchAppNo}
                    onChange={(e) => setSearchAppNo(e.target.value)}
                    placeholder="MRHS-2026-XXXX"
                    className={`${INPUT_CLS} font-mono uppercase tabular-nums`}
                  />
                </FieldShell>

                <FieldShell
                  label={isEn ? 'Guardian Mobile / Birth Reg.' : 'মোবাইল / জন্ম নিবন্ধন নম্বর'}
                  required
                  icon={Phone}
                  className="sm:col-span-5"
                >
                  <input
                    type="text"
                    required
                    value={searchVerify}
                    onChange={(e) => setSearchVerify(e.target.value)}
                    placeholder={isEn ? '01XXXXXXXXX or Birth Reg. No.' : '01XXXXXXXXX অথবা জন্ম নিবন্ধন'}
                    className={`${INPUT_CLS} font-mono tabular-nums`}
                  />
                </FieldShell>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {isSearching ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    <span>
                      {isSearching
                        ? isEn
                          ? 'Checking...'
                          : 'খোঁজা হচ্ছে...'
                        : isEn
                        ? 'Check Status'
                        : 'যাচাই করুন'}
                    </span>
                  </button>
                </div>
              </form>

              {searchResult && searchResult !== 'not_found' && (
                <div className="pt-6 border-t border-slate-100">
                  {!showSearchReceipt ? (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                        <div className="flex items-center gap-4">
                          {searchResult.student_photo_url ? (
                            <div className="relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-white shadow-sm bg-white shrink-0">
                              <Image
                                src={searchResult.student_photo_url}
                                alt={searchResult.student_name_en}
                                fill
                                sizes="64px"
                                referrerPolicy="no-referrer"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-[#0F2C59]/10 text-[#0F2C59] flex items-center justify-center shrink-0">
                              <User className="w-7 h-7" />
                            </div>
                          )}
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className="font-mono font-bold text-[#0F2C59] tabular-nums">
                                {searchResult.application_no}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-semibold text-emerald-700 capitalize">
                                {searchResult.status || 'submitted'}
                              </span>
                              {searchResult.enrolled_student_code && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <span className="font-mono font-bold text-amber-700">
                                    ID: {searchResult.enrolled_student_code}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="font-bold text-slate-900 text-base">
                              {searchResult.student_name_bn} ({searchResult.student_name_en})
                            </div>
                            <div className="text-xs text-slate-600">
                              {classLabel(searchResult.applying_for_class, isEn)} ·{' '}
                              {searchResult.father_name || searchResult.guardian_name}
                            </div>
                            {searchResult.review_notes && (
                              <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 mt-1.5">
                                <strong>{isEn ? 'Office Remarks:' : 'অফিসিয়াল মন্তব্য:'}</strong>{' '}
                                {searchResult.review_notes}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowSearchReceipt(true)}
                          className="inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>{isEn ? 'View / Print Receipt' : 'রসিদ দেখুন / প্রিন্ট করুন'}</span>
                        </button>
                      </div>

                      {hasBanglaQrOption &&
                        (searchResult.payment_status === 'unpaid' ||
                          searchResult.payment_status === 'failed') && (
                          <form
                            onSubmit={handleSubmitLateMfsPayment}
                            className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-5 space-y-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#0F2C59]">
                              <span className="inline-flex items-center gap-2">
                                <QrCode className="w-4 h-4 text-emerald-700" />
                                <span>
                                  {isEn
                                    ? 'Pay Admission Fee via BanglaQR'
                                    : 'বাংলা কিউআর পেমেন্ট করতে নিচে ট্রানজেকশন আইডি ও ফোন নাম্বার দিন'}
                                </span>
                              </span>
                              {configuredFeeAmount > 0 && (
                                <span className="font-mono tabular-nums text-emerald-800">
                                  ৳{configuredFeeAmount}
                                </span>
                              )}
                            </div>

                            {paymentConfig?.banglaqr_image_url && (
                              <div className="flex flex-col sm:flex-row items-center gap-4 bg-white rounded-xl p-4 border border-emerald-200/70">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={paymentConfig.banglaqr_image_url}
                                  alt="BanglaQR Code"
                                  className="w-28 h-28 object-contain rounded-lg border border-slate-200 p-1 bg-white shrink-0"
                                />
                                <div className="text-xs text-slate-600 text-center sm:text-left leading-relaxed">
                                  <div className="font-bold text-slate-900 mb-0.5">
                                    {paymentConfig.banglaqr_merchant_name ||
                                      (isEn ? 'Madanpur Rahmania High School' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়')}
                                  </div>
                                  {isEn
                                    ? 'Scan this BanglaQR from any banking or mobile app, then submit the Transaction ID and Phone Number below.'
                                    : 'যেকোনো বাংলা কিউআর সমর্থিত ব্যাংক বা মোবাইল অ্যাপ থেকে স্ক্যান করে পেমেন্টের পর ট্রানজেকশন আইডি ও ফোন নাম্বার জমা দিন।'}
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <input
                                type="text"
                                required
                                value={latePayTrx}
                                onChange={(e) => setLatePayTrx(e.target.value)}
                                placeholder={isEn ? 'Transaction ID' : 'ট্রানজেকশন আইডি'}
                                className="min-h-[44px] px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-600"
                              />
                              <input
                                type="tel"
                                required
                                value={latePaySender}
                                onChange={(e) => setLatePaySender(e.target.value)}
                                placeholder={isEn ? 'Phone Number (01XXXXXXXXX)' : 'ফোন নাম্বার (01XXXXXXXXX)'}
                                className="min-h-[44px] px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-600"
                              />
                              <button
                                type="submit"
                                disabled={isSubmittingLatePay}
                                className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                {isSubmittingLatePay
                                  ? isEn
                                    ? 'Submitting...'
                                    : 'জমা হচ্ছে...'
                                  : isEn
                                  ? 'Submit Payment'
                                  : 'পেমেন্ট জমা দিন'}
                              </button>
                            </div>
                            {latePayError && (
                              <div className="text-xs font-medium text-rose-700">{latePayError}</div>
                            )}
                            {latePaySuccess && (
                              <div className="text-xs font-semibold text-emerald-700">{latePaySuccess}</div>
                            )}
                          </form>
                        )}
                    </div>
                  ) : (
                    <AdmissionReceipt
                      data={searchResult}
                      isEn={isEn}
                      onNewApplication={() => setShowSearchReceipt(false)}
                      newActionLabel={isEn ? 'Close Receipt' : 'রসিদ বন্ধ করুন'}
                    />
                  )}
                </div>
              )}

              {searchResult === 'not_found' && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    {isEn
                      ? 'No record found matching this Tracking ID and verification number.'
                      : 'প্রদত্ত ট্র্যাকিং নম্বর ও মোবাইল/জন্ম নিবন্ধন নম্বরে কোনো আবেদন পাওয়া যায়নি।'}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : submittedRecord ? (
          /* ================= SUBMITTED RECEIPT VIEW ================= */
          <div className="bg-white rounded-3xl shadow-[0_20px_60px_-20px_rgba(6,20,38,0.22)] border border-slate-200/70 p-4 sm:p-8">
            <AdmissionReceipt
              data={submittedRecord}
              isEn={isEn}
              onNewApplication={() => {
                setSubmittedRecord(null);
                setStep(1);
                setMaxVisitedStep(1);
              }}
              newActionLabel={isEn ? 'Submit Another Application' : 'আরেকটি আবেদন করুন'}
            />
          </div>
        ) : (
          /* ================= SIGNATURE MULTI-STEP ADMISSION WIZARD ================= */
          <div className="no-print space-y-5">
            {savedDraft && (
              <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 text-amber-700 shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <div className="text-xs sm:text-sm">
                    <div className="font-bold text-slate-900">
                      {isEn
                        ? 'Saved application draft found'
                        : 'আপনার একটি অসম্পূর্ণ আবেদন সংরক্ষিত আছে'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {savedDraft.form.student_name_bn || savedDraft.form.student_name_en || ''}{' '}
                      {isEn
                        ? `· Resume from Step ${savedDraft.step}`
                        : `· ধাপ ${toBnDigits(savedDraft.step)} থেকে আবার চালু করুন`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...savedDraft.form,
                        session_id: savedDraft.form.session_id || prev.session_id,
                      }));
                      setStep(savedDraft.step);
                      setMaxVisitedStep((prev) =>
                        savedDraft.step > prev ? savedDraft.step : prev
                      );
                      setSavedDraft(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{isEn ? 'Continue Draft' : 'আগের ফর্ম চালু করুন'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        window.localStorage.removeItem('mrhs_admission_draft_v1');
                      } catch {
                        // Ignore
                      }
                      setSavedDraft(null);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isEn ? 'Discard' : 'মুছে ফেলুন'}
                  </button>
                </div>
              </div>
            )}
            <div className="bg-white rounded-3xl shadow-[0_22px_60px_-20px_rgba(6,20,38,0.22)] border border-slate-200/70 overflow-hidden">
              {/* Top Horizontal Icon-Circle Stepper */}
              <div className="px-4 pt-6 pb-4 sm:px-10 sm:pt-7 sm:pb-5 border-b border-slate-100">
                <div className="relative flex items-start justify-between">
                  {/* Connecting Background Line */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute left-10 right-10 top-5 h-[2px] bg-slate-200"
                  />
                  {/* Active Progress Line */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute left-10 top-5 h-[2px] bg-[#0F2C59] transition-all duration-300"
                    style={{ width: `calc(${progressPercent}% - ${progressPercent > 0 ? 2 : 0}%)`, maxWidth: 'calc(100% - 80px)' }}
                  />

                  {steps.map((s) => {
                    const Icon = s.icon;
                    const isActive = s.id === step;
                    const isCompleted = s.id < step;
                    const isReachable = s.id <= maxVisitedStep || s.id === step;

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleJumpToStep(s.id)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`relative z-10 flex flex-col items-center gap-2 group flex-1 min-w-0 focus:outline-none ${
                          isReachable ? 'cursor-pointer' : 'cursor-pointer'
                        }`}
                      >
                        <span
                          className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all duration-200 border-2 ${
                            isActive
                              ? 'bg-white border-[#0F2C59] text-[#0F2C59] shadow-[0_0_0_4px_rgba(15,44,89,0.08)] scale-105'
                              : isCompleted
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-400 group-hover:border-slate-300 group-hover:text-slate-600'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                          ) : (
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                          )}
                        </span>
                        <span
                          className={`text-[11px] sm:text-xs font-semibold truncate max-w-full px-0.5 transition-colors ${
                            isActive
                              ? 'text-[#0F2C59]'
                              : isCompleted
                              ? 'text-emerald-700'
                              : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        >
                          {s.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thin Bottom Active Progress Bar (Reference Signature Detail) */}
              <div className="h-[3px] w-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#0F2C59] via-[#1D4F91] to-emerald-600 transition-all duration-300 ease-out"
                  style={{ width: `${(step / steps.length) * 100}%` }}
                />
              </div>

              {/* Form Body */}
              <form onSubmit={handleApply} noValidate className="p-5 sm:p-8 lg:p-10">
                {/* Active Step Heading */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-7">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#0F2C59]/8 text-[#0F2C59] shrink-0 mt-0.5">
                      <activeStepMeta.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                        {activeStepMeta.title}
                      </h2>
                      <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5 leading-relaxed">
                        {activeStepMeta.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap shrink-0 pl-12 sm:pl-0">
                    {isEn
                      ? `Step ${step} of ${steps.length}`
                      : `ধাপ ${toBnDigits(step)} / ${toBnDigits(steps.length)}`}
                  </div>
                </div>

                {/* Validation / Server Error Callout */}
                {errorMsg && (
                  <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                    {duplicateAppNo && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchAppNo(duplicateAppNo);
                          setMode('track');
                          setErrorMsg('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{isEn ? 'Track Existing Application' : 'আবেদন যাচাই করুন'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* ================= STEP 1: STUDENT INFO + CIRCULAR PHOTO ================= */}
                {step === 1 && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Left Signature Circular Photo Upload Panel */}
                    <div className="lg:col-span-4 rounded-2xl bg-[#F4F6FB] border border-slate-200/80 p-6 flex flex-col items-center justify-center text-center gap-4">
                      <div className="w-full text-left lg:text-center">
                        <span className="text-[13px] font-semibold text-slate-800">
                          {isEn ? 'Student Photo' : 'শিক্ষার্থীর ছবি'}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {isEn
                            ? 'Optional now, recommended for admit receipt'
                            : 'স্পষ্ট সামনের দিকের রঙিন ছবি (রসিদে যুক্ত হবে)'}
                        </p>
                      </div>

                      <label
                        className="relative w-40 h-40 rounded-full overflow-hidden bg-gradient-to-br from-[#DCE5F4] to-[#E9EEF7] ring-4 ring-white shadow-md flex items-center justify-center cursor-pointer group transition-transform duration-200 hover:scale-[1.02]"
                        title={isEn ? 'Click to upload photo' : 'ছবি আপলোড করতে ক্লিক করুন'}
                      >
                        {form.student_photo_url ? (
                          <Image
                            src={form.student_photo_url}
                            alt="Student Preview"
                            fill
                            sizes="160px"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        ) : (
                          <Camera className="w-10 h-10 text-[#0F2C59]/45 group-hover:text-[#0F2C59]/75 transition-colors" />
                        )}
                        <span className="absolute inset-0 bg-[#0F2C59]/0 group-hover:bg-[#0F2C59]/20 transition-colors flex items-center justify-center">
                          {isUploadingPhoto && (
                            <RefreshCw className="w-7 h-7 text-white animate-spin drop-shadow" />
                          )}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleStudentPhotoUpload}
                          disabled={isUploadingPhoto}
                          className="hidden"
                        />
                      </label>

                      <div className="space-y-2 w-full">
                        <label className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap">
                          {isUploadingPhoto ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isUploadingPhoto
                              ? isEn
                                ? 'Uploading...'
                                : 'আপলোড হচ্ছে...'
                              : form.student_photo_url
                              ? isEn
                                ? 'Change Photo'
                                : 'ছবি পরিবর্তন করুন'
                              : isEn
                              ? 'Choose Photo'
                              : 'ছবি নির্বাচন করুন'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleStudentPhotoUpload}
                            disabled={isUploadingPhoto}
                            className="hidden"
                          />
                        </label>

                        <p className="text-[11px] text-slate-500">
                          {isEn
                            ? 'Allowed format: JPG, PNG, WEBP (Max 5MB)'
                            : 'অনুমোদিত ফরম্যাট: JPG, PNG, WEBP (সর্বোচ্চ ৫MB)'}
                        </p>

                        {photoSavedInfo && (
                          <p className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{photoSavedInfo}</span>
                          </p>
                        )}
                        {photoError && (
                          <p className="text-xs font-medium text-rose-600">{photoError}</p>
                        )}
                      </div>
                    </div>

                    {/* Right Clean 2-Column Icon-Prefixed Form Grid */}
                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4 content-start">
                      <FieldShell
                        label={isEn ? 'Student Name (Bangla)' : 'শিক্ষার্থীর নাম (বাংলা)'}
                        required
                        icon={GraduationCap}
                      >
                        <input
                          type="text"
                          name="student_name_bn"
                          required
                          value={form.student_name_bn}
                          onChange={handleChange}
                          placeholder={isEn ? 'Full name in Bangla' : 'বাংলায় পুরো নাম'}
                          className={INPUT_CLS}
                        />
                      </FieldShell>

                      <FieldShell
                        label={isEn ? 'Student Name (English)' : 'Student Name (English)'}
                        required
                        icon={User}
                      >
                        <input
                          type="text"
                          name="student_name_en"
                          required
                          value={form.student_name_en}
                          onChange={handleChange}
                          placeholder="Full Name in English"
                          className={INPUT_CLS}
                        />
                      </FieldShell>

                      <FieldShell
                        label={isEn ? 'Date of Birth' : 'জন্ম তারিখ'}
                        required
                        icon={Calendar}
                      >
                        <input
                          type="date"
                          name="date_of_birth"
                          required
                          value={form.date_of_birth}
                          onChange={handleChange}
                          max={new Date().toISOString().split('T')[0]}
                          className={`${INPUT_CLS} tabular-nums`}
                        />
                      </FieldShell>

                      <FieldShell label={isEn ? 'Age (Auto-calculated)' : 'বয়স'} icon={Clock}>
                        <input
                          type="text"
                          readOnly
                          value={computedAge}
                          placeholder={isEn ? 'Calculated automatically' : 'স্বয়ংক্রিয় গণনা হবে'}
                          className={`${INPUT_CLS} bg-slate-50 text-slate-700 cursor-default`}
                        />
                      </FieldShell>

                      <FieldShell label={isEn ? 'Gender' : 'লিঙ্গ'} required icon={UserCheck}>
                        <select
                          name="gender"
                          required
                          value={form.gender}
                          onChange={handleChange}
                          className={SELECT_CLS}
                        >
                          <option value="">
                            {isEn ? 'Select gender' : 'লিঙ্গ নির্বাচন করুন'}
                          </option>
                          <option value="male">{isEn ? 'Male' : 'ছাত্র (Male)'}</option>
                          <option value="female">{isEn ? 'Female' : 'ছাত্রী (Female)'}</option>
                        </select>
                      </FieldShell>

                      <FieldShell label={isEn ? 'Session' : 'শিক্ষাবর্ষ (Session)'} required icon={GraduationCap}>
                        {sessions.length > 0 ? (
                          <select
                            name="session_id"
                            value={form.session_id}
                            onChange={handleChange}
                            className={SELECT_CLS}
                          >
                            {sessions.map((ses) => (
                              <option key={ses.id} value={ses.id}>
                                {ses.name} {ses.is_current ? (isEn ? '(Current)' : '(চলমান)') : ''}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            readOnly
                            value={selectedSessionName}
                            className={`${INPUT_CLS} bg-slate-50 text-slate-700 tabular-nums`}
                          />
                        )}
                      </FieldShell>

                      <FieldShell
                        label={isEn ? 'Applying for Class' : 'যে শ্রেণিতে ভর্তি হতে আগ্রহী'}
                        required
                        icon={BookOpen}
                      >
                        <select
                          name="applying_for_class"
                          value={form.applying_for_class}
                          onChange={handleChange}
                          className={SELECT_CLS}
                        >
                          <option value="Class 6">
                            {isEn ? 'Class 6' : 'ষষ্ঠ শ্রেণি (Class 6)'}
                          </option>
                          <option value="Class 7">
                            {isEn ? 'Class 7' : 'সপ্তম শ্রেণি (Class 7)'}
                          </option>
                          <option value="Class 8">
                            {isEn ? 'Class 8' : 'অষ্টম শ্রেণি (Class 8)'}
                          </option>
                          <option value="Class 9">
                            {isEn ? 'Class 9' : 'নবম শ্রেণি (Class 9)'}
                          </option>
                        </select>
                      </FieldShell>

                      {form.applying_for_class === 'Class 9' ? (
                        <FieldShell
                          label={isEn ? 'Preferred Group' : 'পছন্দের বিভাগ (নবম শ্রেণি)'}
                          required
                          icon={Award}
                        >
                          <select
                            name="desired_stream"
                            value={form.desired_stream}
                            onChange={handleChange}
                            className={SELECT_CLS}
                          >
                            <option value="Science">
                              {isEn ? 'Science' : 'বিজ্ঞান (Science)'}
                            </option>
                            <option value="Business Studies">
                              {isEn ? 'Business Studies' : 'ব্যবসায় শিক্ষা (Business Studies)'}
                            </option>
                            <option value="Humanities">
                              {isEn ? 'Humanities' : 'মানবিক (Humanities)'}
                            </option>
                          </select>
                        </FieldShell>
                      ) : (
                        <FieldShell
                          label={isEn ? 'Group / Stream' : 'বিভাগ'}
                          icon={Award}
                        >
                          <input
                            type="text"
                            readOnly
                            value={isEn ? 'General (Classes 6–8)' : 'সাধারণ (৬ষ্ঠ–৮ম শ্রেণি)'}
                            className={`${INPUT_CLS} bg-slate-50 text-slate-600 cursor-default`}
                          />
                        </FieldShell>
                      )}

                      <FieldShell
                        label={
                          isEn
                            ? 'Digital Birth Registration No.'
                            : 'ডিজিটাল জন্ম নিবন্ধন নম্বর'
                        }
                        required
                        icon={Hash}
                        className="sm:col-span-2"
                        hint={
                          isEn
                            ? 'Enter 10 to 17 digit birth registration number without spaces.'
                            : '১০ থেকে ১৭ ডিজিটের জন্ম নিবন্ধন নম্বর কোনো স্পেস ছাড়া লিখুন।'
                        }
                      >
                        <input
                          type="text"
                          name="birth_registration_no"
                          required
                          inputMode="numeric"
                          value={form.birth_registration_no}
                          onChange={handleChange}
                          placeholder="2014XXXXXXXXXXXXX"
                          className={`${INPUT_CLS} font-mono tabular-nums tracking-wide`}
                        />
                      </FieldShell>
                    </div>
                  </div>
                )}

                {/* ================= STEP 2: ACADEMIC & DOCUMENTS ================= */}
                {step === 2 && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <FieldShell
                        label={isEn ? 'Previous School Name' : 'পূর্ববর্তী বিদ্যালয়ের নাম'}
                        icon={School}
                        hint={isEn ? 'Optional — recommended for Class 7–9 applicants.' : 'ঐচ্ছিক — ৭ম থেকে ৯ম শ্রেণির ক্ষেত্রে উল্লেখ করা উত্তম।'}
                      >
                        <input
                          type="text"
                          name="previous_school_name"
                          value={form.previous_school_name}
                          onChange={handleChange}
                          placeholder={
                            isEn
                              ? 'e.g., Madanpur Govt. Primary School'
                              : 'যেমন: মদনপুর সরকারি প্রাথমিক বিদ্যালয়'
                          }
                          className={INPUT_CLS}
                        />
                      </FieldShell>

                      <FieldShell
                        label={isEn ? 'Previous Exam GPA / Result' : 'পূর্ববর্তী পরীক্ষার ফলাফল / GPA'}
                        icon={Award}
                        hint={isEn ? 'Optional — e.g., 5.00 or Passed.' : 'ঐচ্ছিক — যেমন: ৫.০০ অথবা উত্তীর্ণ।'}
                      >
                        <input
                          type="text"
                          name="previous_exam_gpa"
                          value={form.previous_exam_gpa}
                          onChange={handleChange}
                          placeholder={isEn ? 'e.g., 5.00 / Passed' : 'যেমন: ৫.০০ বা উত্তীর্ণ'}
                          className={INPUT_CLS}
                        />
                      </FieldShell>
                    </div>

                    {/* Protected Document Uploads */}
                    <div className="pt-6 border-t border-slate-100 space-y-4">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {isEn
                              ? 'Protected Document Attachments (Optional)'
                              : 'সুরক্ষিত ডকুমেন্ট সংযুক্তি (ঐচ্ছিক)'}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {isEn
                              ? 'Uploaded files are stored privately and viewable only by authorized school administrators.'
                              : 'আপলোডকৃত কপিগুলো সম্পূর্ণ সুরক্ষিত স্টোরেজে সংরক্ষিত থাকে এবং শুধুমাত্র অনুমোদিত বিদ্যালয় কর্তৃপক্ষ দেখতে পারেন।'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="group flex items-center gap-4 p-5 rounded-2xl bg-[#F4F6FB] border border-dashed border-slate-300 hover:border-[#0F2C59] hover:bg-white transition-all cursor-pointer">
                          <span
                            className={`flex items-center justify-center w-12 h-12 rounded-xl shrink-0 transition-colors ${
                              form.birth_certificate_url
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-white text-[#0F2C59] shadow-sm'
                            }`}
                          >
                            {isUploadingBirthDoc ? (
                              <RefreshCw className="w-5 h-5 animate-spin" />
                            ) : form.birth_certificate_url ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <FileBadge className="w-5 h-5" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                              {isUploadingBirthDoc
                                ? isEn
                                  ? 'Uploading...'
                                  : 'আপলোড হচ্ছে...'
                                : form.birth_certificate_name
                                ? form.birth_certificate_name
                                : isEn
                                ? 'Birth Certificate Copy'
                                : 'জন্ম নিবন্ধন সনদের কপি'}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {form.birth_certificate_url
                                ? isEn
                                  ? 'Uploaded — click to replace'
                                  : 'সংযুক্ত হয়েছে — পরিবর্তন করতে ক্লিক করুন'
                                : isEn
                                ? 'PDF, JPG, PNG or WEBP'
                                : 'PDF, JPG, PNG অথবা WEBP ফাইল'}
                            </div>
                          </div>
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            onChange={(e) => handlePrivateDocUpload(e, 'birth_certificate')}
                            disabled={isUploadingBirthDoc}
                            className="hidden"
                          />
                        </label>

                        <label className="group flex items-center gap-4 p-5 rounded-2xl bg-[#F4F6FB] border border-dashed border-slate-300 hover:border-[#0F2C59] hover:bg-white transition-all cursor-pointer">
                          <span
                            className={`flex items-center justify-center w-12 h-12 rounded-xl shrink-0 transition-colors ${
                              form.extra_doc_ref
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-white text-[#0F2C59] shadow-sm'
                            }`}
                          >
                            {isUploadingExtraDoc ? (
                              <RefreshCw className="w-5 h-5 animate-spin" />
                            ) : form.extra_doc_ref ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <FileText className="w-5 h-5" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                              {isUploadingExtraDoc
                                ? isEn
                                  ? 'Uploading...'
                                  : 'আপলোড হচ্ছে...'
                                : form.extra_doc_name
                                ? form.extra_doc_name
                                : isEn
                                ? 'Previous Marksheet / TC'
                                : 'পূর্ববর্তী নম্বরপত্র / ছাড়পত্র (TC)'}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {form.extra_doc_ref
                                ? isEn
                                  ? 'Uploaded — click to replace'
                                  : 'সংযুক্ত হয়েছে — পরিবর্তন করতে ক্লিক করুন'
                                : isEn
                                ? 'Optional · PDF, JPG, PNG or WEBP'
                                : 'ঐচ্ছিক · PDF, JPG, PNG অথবা WEBP ফাইল'}
                            </div>
                          </div>
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            onChange={(e) => handlePrivateDocUpload(e, 'supporting_doc')}
                            disabled={isUploadingExtraDoc}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {docError && (
                        <div className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{docError}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ================= STEP 3: PARENTS & CONTACT ================= */}
                {step === 3 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FieldShell
                      label={isEn ? "Father's Full Name" : 'পিতার পূর্ণ নাম'}
                      required
                      icon={User}
                    >
                      <input
                        type="text"
                        name="father_name"
                        required
                        value={form.father_name}
                        onChange={handleChange}
                        placeholder={isEn ? "Father's full name" : 'পিতার পূর্ণ নাম লিখুন'}
                        className={INPUT_CLS}
                      />
                    </FieldShell>

                    <FieldShell
                      label={isEn ? "Mother's Full Name" : 'মাতার পূর্ণ নাম'}
                      required
                      icon={User}
                    >
                      <input
                        type="text"
                        name="mother_name"
                        required
                        value={form.mother_name}
                        onChange={handleChange}
                        placeholder={isEn ? "Mother's full name" : 'মাতার পূর্ণ নাম লিখুন'}
                        className={INPUT_CLS}
                      />
                    </FieldShell>

                    <FieldShell
                      label={isEn ? 'Guardian Mobile Number' : 'অভিভাবকের মোবাইল নম্বর'}
                      required
                      icon={Phone}
                      hint={
                        isEn
                          ? '11-digit Bangladeshi mobile number (also used to verify application status).'
                          : '১১ ডিজিটের সঠিক নম্বর দিন — ট্র্যাকিং যাচাইয়ে এই নম্বরটি প্রয়োজন হবে।'
                      }
                    >
                      <input
                        type="tel"
                        name="guardian_phone"
                        required
                        inputMode="tel"
                        value={form.guardian_phone}
                        onChange={handleChange}
                        placeholder="01XXXXXXXXX"
                        className={`${INPUT_CLS} font-mono tabular-nums`}
                      />
                    </FieldShell>

                    <FieldShell
                      label={isEn ? 'Guardian Email' : 'অভিভাবকের ইমেইল'}
                      icon={Mail}
                      hint={isEn ? 'Optional.' : 'ঐচ্ছিক।'}
                    >
                      <input
                        type="email"
                        name="guardian_email"
                        value={form.guardian_email}
                        onChange={handleChange}
                        placeholder="guardian@example.com"
                        className={INPUT_CLS}
                      />
                    </FieldShell>
                  </div>
                )}

                {/* ================= STEP 4: ADDRESS & SUMMARY PREVIEW ================= */}
                {step === 4 && (
                  <div className="space-y-7">
                    <FieldShell
                      label={
                        isEn
                          ? 'Present Address (Village/Area, Post Office, Upazila, District)'
                          : 'বর্তমান ঠিকানা (গ্রাম/মহল্লা, ডাকঘর, থানা/উপজেলা, জেলা)'
                      }
                      required
                      icon={MapPin}
                    >
                      <textarea
                        name="present_address"
                        required
                        rows={3}
                        value={form.present_address}
                        onChange={handleChange}
                        placeholder={
                          isEn
                            ? 'e.g., Madanpur, Bandar, Narayanganj - 1411'
                            : 'যেমন: মদনপুর, বন্দর, নারায়ণগঞ্জ - ১৪১১'
                        }
                        className="w-full pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 bg-white rounded-xl border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[#0F2C59] focus:ring-4 focus:ring-[#0F2C59]/10 transition-all"
                      />
                    </FieldShell>

                    {/* Clean Unboxed Summary Review */}
                    <div className="pt-6 border-t border-slate-100">
                      <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          {isEn ? 'Quick Application Preview' : 'তথ্যের সংক্ষিপ্ত প্রিভিউ'}
                        </span>
                      </h3>
                      <div className="rounded-2xl bg-[#F4F6FB] border border-slate-200/70 p-5 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 mb-4 border-b border-slate-200/70">
                          {form.student_photo_url ? (
                            <div className="relative w-14 h-14 rounded-full overflow-hidden ring-2 ring-white shadow-sm shrink-0">
                              <Image
                                src={form.student_photo_url}
                                alt="Student Preview"
                                fill
                                sizes="56px"
                                referrerPolicy="no-referrer"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-white text-[#0F2C59] flex items-center justify-center shadow-sm shrink-0">
                              <User className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <div className="text-base font-bold text-slate-900">
                              {form.student_name_bn || '—'}
                            </div>
                            <div className="text-xs text-slate-600">
                              {form.student_name_en || '—'} ·{' '}
                              {classLabel(form.applying_for_class, isEn)}
                              {form.applying_for_class === 'Class 9'
                                ? ` (${streamLabel(form.desired_stream, isEn)})`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-xs">
                          <div>
                            <dt className="text-slate-500">{isEn ? 'Date of Birth' : 'জন্ম তারিখ'}</dt>
                            <dd className="font-semibold text-slate-900 tabular-nums mt-0.5">
                              {form.date_of_birth || '—'}{' '}
                              {computedAge && <span className="text-slate-500 font-normal">({computedAge})</span>}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{isEn ? 'Birth Reg. No.' : 'জন্ম নিবন্ধন নম্বর'}</dt>
                            <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                              {form.birth_registration_no || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{isEn ? 'Session' : 'শিক্ষাবর্ষ'}</dt>
                            <dd className="font-semibold text-slate-900 tabular-nums mt-0.5">
                              {selectedSessionName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{isEn ? "Father's Name" : 'পিতার নাম'}</dt>
                            <dd className="font-semibold text-slate-900 mt-0.5">
                              {form.father_name || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{isEn ? "Mother's Name" : 'মাতার নাম'}</dt>
                            <dd className="font-semibold text-slate-900 mt-0.5">
                              {form.mother_name || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{isEn ? 'Guardian Mobile' : 'অভিভাবকের মোবাইল'}</dt>
                            <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                              {form.guardian_phone || '—'}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                )}

                {/* ================= STEP 5: PAYMENT & SUBMIT ================= */}
                {step === 5 && (
                  <div className="space-y-6">
                    {configuredFeeAmount > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                        <span className="text-sm font-medium text-slate-600">
                          {isEn ? 'Official Application Fee' : 'নির্ধারিত আবেদন ফি'}
                        </span>
                        <span className="text-xl font-black font-mono tabular-nums text-[#0F2C59]">
                          ৳{configuredFeeAmount}
                        </span>
                      </div>
                    )}

                    {/* Clean Option Cards */}
                    <div
                      role="radiogroup"
                      aria-label={isEn ? 'Payment method' : 'পেমেন্ট পদ্ধতি'}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={form.payment_choice === 'online_mfs'}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            payment_choice: 'online_mfs',
                            payment_method: 'banglaqr',
                          }))
                        }
                        className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                          form.payment_choice === 'online_mfs'
                            ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${
                            form.payment_choice === 'online_mfs'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <QrCode className="w-5 h-5" />
                        </span>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900">
                            {isEn ? 'BanglaQR Payment' : 'বাংলা কিউআর পেমেন্ট'}
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {isEn
                              ? 'Scan BanglaQR now and submit your Transaction ID & Phone Number.'
                              : 'এখনই QR কোড স্ক্যান করে পেমেন্ট সম্পন্ন করুন ও ট্রানজেকশন আইডি জমা দিন।'}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={form.payment_choice === 'pay_at_school'}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            payment_choice: 'pay_at_school',
                            payment_sender_number: '',
                            transaction_id: '',
                          }))
                        }
                        className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                          form.payment_choice === 'pay_at_school'
                            ? 'border-[#0F2C59] bg-[#F4F6FB] shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${
                            form.payment_choice === 'pay_at_school'
                              ? 'bg-[#0F2C59] text-white'
                              : 'bg-slate-100 text-[#0F2C59]'
                          }`}
                        >
                          <Building2 className="w-5 h-5" />
                        </span>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900">
                            {isEn ? 'School-Counter Cash' : 'স্কুল কাউন্টারে নগদ পরিশোধ'}
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {isEn
                              ? 'Submit now without paying; pay cash when handing in hardcopy papers.'
                              : 'এখন টাকা ছাড়াই জমা দিন; মূল কাগজপত্র জমার সময় অফিসে নগদ ফি পরিশোধ করবেন।'}
                          </p>
                        </div>
                      </button>
                    </div>

                    {/* Conditional Payment Details */}
                    {form.payment_choice === 'online_mfs' ? (
                      hasBanglaQrOption ? (
                        <div className="rounded-2xl bg-[#F4F6FB] border border-slate-200/80 p-5 sm:p-6 space-y-5">
                          <div className="flex flex-col sm:flex-row items-center gap-5 bg-white rounded-2xl p-5 border border-emerald-200/80">
                            {paymentConfig?.banglaqr_image_url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={paymentConfig.banglaqr_image_url}
                                alt="BanglaQR Code"
                                className="w-36 h-36 object-contain rounded-xl border border-slate-200 p-1.5 bg-white shrink-0"
                              />
                            ) : (
                              <div className="w-32 h-32 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                                <QrCode className="w-16 h-16 text-emerald-700" />
                              </div>
                            )}
                            <div className="space-y-1.5 text-center sm:text-left">
                              <div className="text-sm sm:text-base font-bold text-[#0F2C59]">
                                {isEn
                                  ? 'Scan BanglaQR to pay your application fee'
                                  : 'বাংলা কিউআর পেমেন্ট করতে QR কোড স্ক্যান করুন'}
                              </div>
                              {paymentConfig?.banglaqr_merchant_name && (
                                <div className="text-xs font-semibold text-slate-700">
                                  {paymentConfig.banglaqr_merchant_name}
                                </div>
                              )}
                              <p className="text-xs text-slate-600 leading-relaxed max-w-md">
                                {isEn
                                  ? 'Pay using any BanglaQR-supported bank or mobile app, then enter the Transaction ID and Phone Number below.'
                                  : 'যেকোনো বাংলা কিউআর সমর্থিত ব্যাংক বা মোবাইল অ্যাপ থেকে স্ক্যান করে ফি পরিশোধের পর নিচে ট্রানজেকশন আইডি এবং ফোন নাম্বার লিখুন।'}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FieldShell
                              label={isEn ? 'Transaction ID' : 'ট্রানজেকশন আইডি (Transaction ID)'}
                              required
                              icon={Hash}
                            >
                              <input
                                type="text"
                                name="transaction_id"
                                required
                                value={form.transaction_id}
                                onChange={handleChange}
                                placeholder="যেমন: BQR894321"
                                className={`${INPUT_CLS} font-mono uppercase`}
                              />
                            </FieldShell>

                            <FieldShell
                              label={isEn ? 'Phone Number' : 'ফোন নাম্বার (Phone Number)'}
                              required
                              icon={Phone}
                            >
                              <input
                                type="tel"
                                name="payment_sender_number"
                                required
                                inputMode="tel"
                                value={form.payment_sender_number}
                                onChange={handleChange}
                                placeholder="01XXXXXXXXX"
                                className={`${INPUT_CLS} font-mono tabular-nums`}
                              />
                            </FieldShell>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              {isEn
                                ? 'BanglaQR payment is not enabled yet by the school admin. Please select School-Counter Cash to submit now.'
                                : 'বিদ্যালয়ের বাংলা কিউআর (BanglaQR) পেমেন্ট এখনো সক্রিয় করা হয়নি। এখনই আবেদন জমা দিতে "স্কুল কাউন্টারে নগদ পরিশোধ" নির্বাচন করুন।'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                payment_choice: 'pay_at_school',
                                payment_sender_number: '',
                                transaction_id: '',
                              }))
                            }
                            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0F2C59] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isEn ? 'Use School Counter' : 'স্কুল কাউন্টার বেছে নিন'}
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#F4F6FB] border border-slate-200/80 text-xs sm:text-sm text-slate-700 flex items-start gap-3">
                        <Building2 className="w-5 h-5 text-[#0F2C59] shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          {isEn
                            ? 'No online payment is required right now. Submit your application to get an instant Tracking ID and printable receipt, then pay cash at the school office counter.'
                            : 'এখন কোনো অনলাইন পেমেন্টের প্রয়োজন নেই। আবেদন জমা দিয়ে সাথে সাথে ট্র্যাকিং নম্বর ও প্রিন্ট রসিদ সংগ্রহ করুন এবং মূল কাগজপত্র জমার সময় বিদ্যালয় অফিসে নগদ ফি পরিশোধ করুন।'}
                        </p>
                      </div>
                    )}

                    {/* Guardian Instructions */}
                    <div className="rounded-2xl bg-sky-50/60 border border-sky-200/80 p-4 sm:p-5 space-y-2">
                      <div className="text-xs font-bold text-[#0F2C59] flex items-center gap-2">
                        <Info className="w-4 h-4 text-sky-700 shrink-0" />
                        <span>
                          {isEn
                            ? 'Important Payment Note for Guardians'
                            : 'অভিভাবকদের জন্য পেমেন্ট নির্দেশনা'}
                        </span>
                      </div>
                      {paymentConfig?.payment_instructions_bn?.trim() && (
                        <p className="text-xs font-medium text-slate-800 bg-white rounded-xl px-3.5 py-2.5 border border-sky-200/60 leading-relaxed">
                          {paymentConfig.payment_instructions_bn}
                        </p>
                      )}
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {isEn
                          ? 'Once BanglaQR payment is marked "Verified Paid" on your receipt, you will not need to pay again at the school counter. You can also pay later via the Track & Print Receipt tab.'
                          : 'বাংলা কিউআর পেমেন্ট যাচাইয়ের পর রসিদে "Verified Paid" দেখালে স্কুলে কাগজপত্র জমার সময় আর ফি দিতে হবে না। চাইলে পরবর্তীতে "আবেদন যাচাই ও রসিদ" ট্যাব থেকেও পেমেন্ট তথ্য জমা দেওয়া যাবে।'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Bottom Back / Next Navigation Bar (Signature Footer of Wizard) */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    disabled={step === 1}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                      step === 1
                        ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{isEn ? 'Back' : 'পেছনে'}</span>
                  </button>

                  {step < 5 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      disabled={isUploadingPhoto || isUploadingBirthDoc || isUploadingExtraDoc}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-6 sm:px-7 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#163D76] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <span>{isEn ? 'Next' : 'পরবর্তী'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting || isUploadingPhoto}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 sm:px-8 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>
                        {isSubmitting
                          ? isEn
                            ? 'Submitting...'
                            : 'জমা হচ্ছে...'
                          : isEn
                          ? 'Submit Application'
                          : 'ভর্তি আবেদন জমা দিন'}
                      </span>
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Subtle Verification Reminder Bar (Directly Below Card, Matching Reference Image) */}
            <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm px-5 py-3.5 flex items-center justify-center gap-2 text-xs text-slate-600 text-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {isEn
                  ? 'Please double-check all entered details carefully before submitting your application.'
                  : 'সাবমিট করার পূর্বে তথ্যগুলো পুনরায় ভালোভাবে চেক করুন।'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
