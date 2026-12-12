'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n/context';
import {
  GraduationCap,
  Send,
  User,
  Phone,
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
  Copy,
  Check,
  Building2,
  Smartphone,
  Info,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getSchoolData, type SchoolSettingsRecord } from '@/lib/data/school-store';
import { broadcastTableUpdate, subscribeToTable } from '@/lib/supabase/realtime';
import { uploadImageToStorage, resolveStorageUrl } from '@/lib/supabase/storage';
import { compressImageFile, formatFileBytes } from '@/lib/media/compress';
import { AdmissionReceipt, type AdmissionReceiptData } from './AdmissionReceipt';

type MfsMethod = 'bkash' | 'nagad' | 'upay' | 'rocket';

const INITIAL_FORM = {
  session_id: '',
  academic_year: 2026,
  student_name_bn: '',
  student_name_en: '',
  applying_for_class: 'Class 6',
  desired_stream: 'General',
  gender: 'male' as 'male' | 'female',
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
  payment_method: 'bkash' as MfsMethod,
  payment_sender_number: '',
  transaction_id: '',
};

export function AdmissionPortalView() {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [sessions, setSessions] = useState<Array<{ id: string; name: string; is_current: boolean }>>([]);
  const [paymentConfig, setPaymentConfig] = useState<Partial<SchoolSettingsRecord> | null>(null);
  const [copiedWallet, setCopiedWallet] = useState<MfsMethod | null>(null);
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

  // Status Lookup State
  const [searchAppNo, setSearchAppNo] = useState('');
  const [searchVerify, setSearchVerify] = useState('');
  const [searchResult, setSearchResult] = useState<(AdmissionReceiptData & { review_notes?: string; enrolled_student_code?: string }) | 'not_found' | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchReceipt, setShowSearchReceipt] = useState(false);
  const [latePayMethod, setLatePayMethod] = useState<MfsMethod>('bkash');
  const [latePaySender, setLatePaySender] = useState('');
  const [latePayTrx, setLatePayTrx] = useState('');
  const [isSubmittingLatePay, setIsSubmittingLatePay] = useState(false);
  const [latePayError, setLatePayError] = useState('');
  const [latePaySuccess, setLatePaySuccess] = useState('');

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
        const cfg = rows[0];
        setPaymentConfig(cfg);
        const firstAvailable: MfsMethod = cfg.bkash_number?.trim()
          ? 'bkash'
          : cfg.nagad_number?.trim()
          ? 'nagad'
          : cfg.upay_number?.trim()
          ? 'upay'
          : cfg.rocket_number?.trim()
          ? 'rocket'
          : 'bkash';
        setForm((prev) => {
          const currentHasNumber = Boolean(
            (prev.payment_method === 'bkash' && cfg.bkash_number?.trim()) ||
              (prev.payment_method === 'nagad' && cfg.nagad_number?.trim()) ||
              (prev.payment_method === 'upay' && cfg.upay_number?.trim()) ||
              (prev.payment_method === 'rocket' && cfg.rocket_number?.trim())
          );
          return currentHasNumber ? prev : { ...prev, payment_method: firstAvailable };
        });
        setLatePayMethod((prev) => {
          const currentHasNumber = Boolean(
            (prev === 'bkash' && cfg.bkash_number?.trim()) ||
              (prev === 'nagad' && cfg.nagad_number?.trim()) ||
              (prev === 'upay' && cfg.upay_number?.trim()) ||
              (prev === 'rocket' && cfg.rocket_number?.trim())
          );
          return currentHasNumber ? prev : firstAvailable;
        });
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

  const hasMfsOption = Boolean(
    paymentConfig?.admission_fee_enabled &&
      (paymentConfig?.bkash_number?.trim() ||
        paymentConfig?.nagad_number?.trim() ||
        paymentConfig?.upay_number?.trim() ||
        paymentConfig?.rocket_number?.trim())
  );
  const configuredFeeAmount = Number(paymentConfig?.admission_fee_amount || 0);

  const pickPreferredWallet = (current?: MfsMethod): MfsMethod => {
    if (current === 'bkash' && paymentConfig?.bkash_number?.trim()) return 'bkash';
    if (current === 'nagad' && paymentConfig?.nagad_number?.trim()) return 'nagad';
    if (current === 'upay' && paymentConfig?.upay_number?.trim()) return 'upay';
    if (current === 'rocket' && paymentConfig?.rocket_number?.trim()) return 'rocket';
    if (paymentConfig?.bkash_number?.trim()) return 'bkash';
    if (paymentConfig?.nagad_number?.trim()) return 'nagad';
    if (paymentConfig?.upay_number?.trim()) return 'upay';
    if (paymentConfig?.rocket_number?.trim()) return 'rocket';
    return 'bkash';
  };

  const handleCopyWallet = async (kind: MfsMethod, value: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
        setCopiedWallet(kind);
        setTimeout(() => setCopiedWallet(null), 2000);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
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
            ? `Auto-optimized: ${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}`
            : `অটো-কম্প্রেস সম্পন্ন: ${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}`
        );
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

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseConfigured) {
      setErrorMsg(isEn ? 'Database connection is not configured.' : 'ডাটাবেজ সংযোগ কনফিগার করা হয়নি।');
      return;
    }

    const cleanBirthReg = form.birth_registration_no.replace(/\s+/g, '');
    if (!/^\d{10,17}$/.test(cleanBirthReg)) {
      setErrorMsg(
        isEn
          ? 'Please enter a valid 10 to 17 digit digital Birth Registration number.'
          : 'অনুগ্রহ করে ১০ থেকে ১৭ ডিজিটের সঠিক ডিজিটাল জন্ম নিবন্ধন নম্বর দিন।'
      );
      return;
    }

    const cleanPhone = form.guardian_phone.replace(/[\s-]/g, '');
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setErrorMsg(
        isEn
          ? 'Please enter a valid 11-digit Bangladeshi mobile number (e.g., 017XXXXXXXX).'
          : 'অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
      );
      return;
    }

    if (!hasMfsOption && form.payment_choice === 'online_mfs') {
      setErrorMsg(
        isEn
          ? 'Online MFS payment numbers are not configured yet. Please select "School-Counter Cash Payment" to submit your application.'
          : 'অনলাইন বিকাশ/নগদ/উপায়/রকেট নম্বর এখনো চালু করা হয়নি। আবেদন জমা দিতে "স্কুল কাউন্টারে নগদ পরিশোধ" নির্বাচন করুন।'
      );
      return;
    }

    const isPayingOnline = hasMfsOption && form.payment_choice === 'online_mfs';
    const cleanSender = form.payment_sender_number.replace(/[\s-]+/g, '');
    const cleanTrxId = form.transaction_id.trim().toUpperCase();

    if (isPayingOnline) {
      if (form.payment_method === 'bkash' && !paymentConfig?.bkash_number?.trim()) {
        setErrorMsg(isEn ? 'bKash payment is not configured; choose another enabled wallet or School Office.' : 'বিকাশ নম্বর চালু নেই; অন্য চালু থাকা মাধ্যম অথবা স্কুল অফিস বেছে নিন।');
        return;
      }
      if (form.payment_method === 'nagad' && !paymentConfig?.nagad_number?.trim()) {
        setErrorMsg(isEn ? 'Nagad payment is not configured; choose another enabled wallet or School Office.' : 'নগদ নম্বর চালু নেই; অন্য চালু থাকা মাধ্যম অথবা স্কুল অফিস বেছে নিন।');
        return;
      }
      if (form.payment_method === 'upay' && !paymentConfig?.upay_number?.trim()) {
        setErrorMsg(isEn ? 'Upay payment is not configured; choose another enabled wallet or School Office.' : 'উপায় নম্বর চালু নেই; অন্য চালু থাকা মাধ্যম অথবা স্কুল অফিস বেছে নিন।');
        return;
      }
      if (form.payment_method === 'rocket' && !paymentConfig?.rocket_number?.trim()) {
        setErrorMsg(isEn ? 'Rocket payment is not configured; choose another enabled wallet or School Office.' : 'রকেট নম্বর চালু নেই; অন্য চালু থাকা মাধ্যম অথবা স্কুল অফিস বেছে নিন।');
        return;
      }
      const isRocketMethod = form.payment_method === 'rocket';
      const senderRegex = isRocketMethod ? /^01[3-9]\d{8,9}$/ : /^01[3-9]\d{8}$/;
      if (!senderRegex.test(cleanSender)) {
        setErrorMsg(
          isEn
            ? isRocketMethod
              ? 'Please enter the valid 11 or 12-digit Rocket sender account number.'
              : 'Please enter the valid 11-digit mobile wallet sender number.'
            : isRocketMethod
            ? 'যে রকেট অ্যাকাউন্ট থেকে টাকা পাঠিয়েছেন, তার সঠিক ১১ বা ১২ ডিজিটের নম্বর দিন।'
            : 'যে মোবাইল ওয়ালেট (বিকাশ/নগদ/উপায়) নম্বর থেকে টাকা পাঠিয়েছেন, তার সঠিক ১১ ডিজিটের নম্বর দিন।'
        );
        return;
      }
      if (!/^[A-Z0-9]{6,25}$/.test(cleanTrxId)) {
        setErrorMsg(
          isEn
            ? 'Please enter a valid Transaction ID (TrxID, 6–25 alphanumeric characters).'
            : 'অনুগ্রহ করে সঠিক Transaction ID (TrxID) লিখুন (কমপক্ষে ৬ অক্ষর/সংখ্যা)।'
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Duplicate check for same active/non-rejected birth registration
      const { data: existingApp } = await (supabase.from('student_admissions') as any)
        .select('application_no, status')
        .eq('birth_registration_no', cleanBirthReg)
        .neq('status', 'rejected')
        .limit(1)
        .maybeSingle();

      if (existingApp?.application_no) {
        setErrorMsg(
          isEn
            ? `An active application already exists for this Birth Registration No. (Tracking ID: ${existingApp.application_no}). Use Status Search above to view or print it.`
            : `এই জন্ম নিবন্ধন নম্বরে ইতিমধ্যে সক্রিয় আবেদন জমা রয়েছে (ট্র্যাকিং নম্বর: ${existingApp.application_no})। উপরের অনুসন্ধান বক্স থেকে রসিদ দেখতে পারবেন।`
        );
        setSearchAppNo(existingApp.application_no);
        setIsSubmitting(false);
        return;
      }

      const { data: authData } = await supabase.auth.getUser();
      const applicantUserId = authData?.user?.id || null;

      const selectedSession = sessions.find((s) => s.id === form.session_id);
      const academicYear =
        Number(selectedSession?.name?.match(/\d{4}/)?.[0]) || form.academic_year || 2026;
      const appNo = `MRHS-${academicYear}-${Math.floor(1000 + Math.random() * 9000)}`;
      const cleanFather = form.father_name.trim();
      const cleanMother = form.mother_name.trim();
      const cleanAddress = form.present_address.trim();
      const cleanPrevSchool = form.previous_school_name.trim() || null;
      const cleanPrevGpa = form.previous_exam_gpa.trim() || null;
      const streamValue = form.applying_for_class === 'Class 9' ? form.desired_stream : 'General';
      const extraDocuments = form.extra_doc_ref
        ? [{ title: 'Academic Marksheet / Supporting Certificate', ref: form.extra_doc_ref, fileName: form.extra_doc_name }]
        : [];

      const upgradedPayload = {
        application_no: appNo,
        academic_year: academicYear,
        session_id: form.session_id || null,
        student_name_bn: form.student_name_bn.trim(),
        student_name_en: form.student_name_en.trim(),
        gender: form.gender,
        date_of_birth: form.date_of_birth,
        birth_registration_no: cleanBirthReg,
        applying_for_class: form.applying_for_class,
        desired_stream: streamValue,
        guardian_name: cleanFather,
        father_name: cleanFather,
        mother_name: cleanMother,
        guardian_phone: cleanPhone,
        guardian_email: form.guardian_email.trim() || null,
        present_address: cleanAddress,
        previous_school_name: cleanPrevSchool,
        previous_exam_gpa: cleanPrevGpa,
        student_photo_url: form.student_photo_url || null,
        birth_certificate_url: form.birth_certificate_url || null,
        extra_documents: extraDocuments,
        applicant_user_id: applicantUserId,
        status: 'submitted',
        payment_status: isPayingOnline ? 'pending' : 'unpaid',
        payment_amount: configuredFeeAmount > 0 ? configuredFeeAmount : 0,
        payment_method: isPayingOnline ? form.payment_method : 'school_office',
        transaction_id: isPayingOnline ? cleanTrxId : null,
        payment_sender_number: isPayingOnline ? cleanSender : null,
      };

      let { error } = await (supabase.from('student_admissions') as any).insert(upgradedPayload);

      // Compatibility fallback if remote DB hasn't run migration 012 / 016 yet
      if (error && (error.code === 'PGRST204' || error.code === '42703')) {
        const legacyCompatPayload = {
          application_no: appNo,
          academic_year: academicYear,
          student_name_bn: form.student_name_bn.trim(),
          student_name_en: form.student_name_en.trim(),
          gender: form.gender,
          date_of_birth: form.date_of_birth,
          birth_registration_no: cleanBirthReg,
          applying_for_class: form.applying_for_class,
          desired_stream: streamValue,
          guardian_name: cleanFather,
          father_name: cleanFather,
          mother_name: cleanMother,
          guardian_phone: cleanPhone,
          present_address: cleanAddress,
          previous_school_name: cleanPrevSchool,
          previous_exam_gpa: cleanPrevGpa,
          student_photo_url: form.student_photo_url || null,
          status: 'submitted',
          payment_status: isPayingOnline ? 'pending' : 'unpaid',
          payment_amount: configuredFeeAmount > 0 ? configuredFeeAmount : 0,
          payment_method: isPayingOnline ? form.payment_method : 'school_office',
          transaction_id: isPayingOnline ? cleanTrxId : null,
        };
        const retry = await (supabase.from('student_admissions') as any).insert(legacyCompatPayload);
        error = retry.error;
      }

      if (error) {
        const errMsgStr = String(error.message || '');
        if (error.code === '23505' && errMsgStr.includes('trx_id')) {
          setErrorMsg(
            isEn
              ? 'This Transaction ID (TrxID) has already been used on another admission application.'
              : 'এই Transaction ID (TrxID) ইতিমধ্যে অন্য একটি আবেদনে ব্যবহৃত হয়েছে।'
          );
        } else {
          setErrorMsg(
            error.message ||
              (isEn
                ? 'Failed to submit admission application. Please try again.'
                : 'ভর্তি আবেদন দাখিলে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।')
          );
        }
        return;
      }

      broadcastTableUpdate('student_admissions');
      setSubmittedRecord({
        application_no: appNo,
        academic_year: academicYear,
        student_name_bn: form.student_name_bn.trim(),
        student_name_en: form.student_name_en.trim(),
        applying_for_class: form.applying_for_class,
        desired_stream: streamValue,
        gender: form.gender,
        date_of_birth: form.date_of_birth,
        birth_registration_no: cleanBirthReg,
        guardian_name: cleanFather,
        father_name: cleanFather,
        mother_name: cleanMother,
        guardian_phone: cleanPhone,
        present_address: cleanAddress,
        previous_school_name: cleanPrevSchool,
        previous_exam_gpa: cleanPrevGpa,
        student_photo_url: resolveStorageUrl(form.student_photo_url) || null,
        status: 'submitted',
        payment_status: isPayingOnline ? 'pending' : 'unpaid',
        payment_amount: configuredFeeAmount > 0 ? configuredFeeAmount : 0,
        payment_method: isPayingOnline ? form.payment_method : 'school_office',
        transaction_id: isPayingOnline ? cleanTrxId : null,
        payment_sender_number: isPayingOnline ? cleanSender : null,
        submission_date: new Date().toISOString(),
      });
      setForm(INITIAL_FORM);
    } catch (err: unknown) {
      console.error('Admission submit error:', err);
      setErrorMsg(
        isEn ? 'Server connection error. Please try again.' : 'সার্ভার সংযোগে ত্রুটি হয়েছে।'
      );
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
          paymentMethod: latePayMethod,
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
          ? 'Payment TrxID submitted! Admin will verify it shortly.'
          : 'বিকাশ/নগদ/উপায়/রকেট TrxID জমা হয়েছে। অ্যাডমিন যাচাই করলে স্ট্যাটাস Paid হয়ে যাবে।'
      );
    } catch (err: unknown) {
      setLatePayError(err instanceof Error ? err.message : 'পেমেন্ট জমা ব্যর্থ হয়েছে।');
    } finally {
      setIsSubmittingLatePay(false);
    }
  };

  return (
    <div className="py-10 md:py-14 bg-slate-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Institutional Portal Header */}
        <div className="bg-[#0F2C59] text-white rounded-2xl p-6 sm:p-8 shadow-sm mb-8 no-print">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="School Crest"
                  fill
                  sizes="64px"
                  referrerPolicy="no-referrer"
                  className="object-contain drop-shadow"
                />
              </div>
              <div>
                <div className="text-xs font-semibold text-amber-300 tracking-wide mb-1">
                  {isEn
                    ? 'Direct Online Admission Gateway · Session 2026'
                    : 'বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টাল · শিক্ষাবর্ষ ২০২৬'}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {isEn ? 'Madanpur Rahmania High School' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-200 mt-1">
                  {isEn
                    ? 'Direct online application for Classes 6, 7, 8 & 9 with instant tracking ID and printable receipt.'
                    : '৬ষ্ঠ, ৭ম, ৮ম ও ৯ম শ্রেণিতে সরাসরি অনলাইন আবেদন, ট্র্যাকিং ও তাৎক্ষণিক প্রিন্ট রসিদ সুবিধা।'}
                </p>
              </div>
            </div>

            <a
              href="#admission-form"
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition-colors whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{isEn ? 'Fill Admission Form' : 'আবেদন ফরম পূরণ করুন'}</span>
            </a>
          </div>
        </div>

        {/* Application Status Lookup Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 mb-8 no-print">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#0F2C59]" />
                <span>
                  {isEn ? 'Track Application & Print Receipt' : 'আবেদনের অবস্থা যাচাই ও রসিদ প্রিন্ট'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEn
                  ? 'Enter your Tracking ID (e.g., MRHS-2026-1024) to check review status.'
                  : 'আপনার ট্র্যাকিং নম্বর (যেমন: MRHS-2026-1024) দিয়ে আবেদনের অবস্থা ও রসিদ দেখুন।'}
              </p>
            </div>

            <form onSubmit={handleSearchStatus} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <input
                type="text"
                required
                value={searchAppNo}
                onChange={(e) => setSearchAppNo(e.target.value)}
                placeholder="MRHS-2026-XXXX"
                className="flex-1 sm:w-40 px-3.5 py-2.5 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <input
                type="text"
                required
                value={searchVerify}
                onChange={(e) => setSearchVerify(e.target.value)}
                placeholder={isEn ? 'Guardian Phone / Birth Reg.' : 'মোবাইল / জন্ম নিবন্ধন নম্বর'}
                className="flex-1 sm:w-48 px-3.5 py-2.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={isSearching}
                className="bg-[#0F2C59] hover:bg-[#153e7e] text-white px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSearching
                  ? isEn
                    ? 'Searching...'
                    : 'অনুসন্ধান...'
                  : isEn
                  ? 'Check Status'
                  : 'যাচাই করুন'}
              </button>
            </form>
          </div>

          {searchResult && searchResult !== 'not_found' && (
            <div className="mt-5 pt-5 border-t border-slate-200">
              {!showSearchReceipt ? (
                <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-4">
                    {searchResult.student_photo_url && (
                      <div className="relative w-14 h-16 rounded-lg overflow-hidden border border-slate-300 bg-white flex-shrink-0">
                        <Image
                          src={searchResult.student_photo_url}
                          alt={searchResult.student_name_en}
                          fill
                          sizes="56px"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="space-y-1 text-xs">
                      <div className="font-mono font-bold text-[#0F2C59]">
                        {searchResult.application_no}
                        <span className="text-slate-400 font-sans mx-1.5">·</span>
                        <span className="text-emerald-700 font-sans uppercase">
                          {searchResult.status || 'submitted'}
                        </span>
                        {searchResult.enrolled_student_code && (
                          <span className="ml-2 text-amber-700 font-mono font-bold">
                            (ID: {searchResult.enrolled_student_code})
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-slate-900 text-sm">
                        {searchResult.student_name_bn} ({searchResult.student_name_en})
                      </div>
                      <div className="text-slate-600">
                        {searchResult.applying_for_class} · {searchResult.father_name || searchResult.guardian_name}
                      </div>
                      {searchResult.review_notes && (
                        <div className="text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 mt-1">
                          <strong>{isEn ? 'Remarks:' : 'অফিসিয়াল মন্তব্য:'}</strong> {searchResult.review_notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSearchReceipt(true)}
                    className="inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isEn ? 'View / Print Receipt' : 'রসিদ দেখুন / প্রিন্ট করুন'}</span>
                  </button>
                </div>

                {hasMfsOption &&
                  (searchResult.payment_status === 'unpaid' || searchResult.payment_status === 'failed') && (
                    <form
                      onSubmit={handleSubmitLateMfsPayment}
                      className="mt-4 bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0F2C59]">
                        <span className="inline-flex items-center gap-1.5">
                          <Wallet className="w-4 h-4 text-emerald-700" />
                          <span>
                            {isEn
                              ? 'Pay Admission Fee Online via bKash / Nagad / Upay / Rocket (Optional)'
                              : 'চাইলে এখনই বিকাশ / নগদ / উপায় / রকেটে আবেদন ফি জমা দিন (ঐচ্ছিক)'}
                          </span>
                        </span>
                        {configuredFeeAmount > 0 && (
                          <span className="font-mono text-emerald-800">৳{configuredFeeAmount}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                        {paymentConfig?.bkash_number && (
                          <span className="bg-white border border-pink-200 text-pink-800 px-2.5 py-1 rounded-lg">
                            bKash ({paymentConfig.bkash_account_type || 'merchant'}): {paymentConfig.bkash_number}
                          </span>
                        )}
                        {paymentConfig?.nagad_number && (
                          <span className="bg-white border border-orange-200 text-orange-800 px-2.5 py-1 rounded-lg">
                            Nagad ({paymentConfig.nagad_account_type || 'merchant'}): {paymentConfig.nagad_number}
                          </span>
                        )}
                        {paymentConfig?.upay_number && (
                          <span className="bg-white border border-blue-200 text-blue-800 px-2.5 py-1 rounded-lg">
                            Upay ({paymentConfig.upay_account_type || 'merchant'}): {paymentConfig.upay_number}
                          </span>
                        )}
                        {paymentConfig?.rocket_number && (
                          <span className="bg-white border border-purple-200 text-purple-800 px-2.5 py-1 rounded-lg">
                            Rocket ({paymentConfig.rocket_account_type || 'merchant'}): {paymentConfig.rocket_number}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          value={latePayMethod}
                          onChange={(e) => setLatePayMethod(e.target.value as MfsMethod)}
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                        >
                          {paymentConfig?.bkash_number && <option value="bkash">বিকাশ (bKash)</option>}
                          {paymentConfig?.nagad_number && <option value="nagad">নগদ (Nagad)</option>}
                          {paymentConfig?.upay_number && <option value="upay">উপায় (Upay)</option>}
                          {paymentConfig?.rocket_number && <option value="rocket">রকেট (Rocket)</option>}
                        </select>
                        <input
                          type="tel"
                          required
                          value={latePaySender}
                          onChange={(e) => setLatePaySender(e.target.value)}
                          placeholder={isEn ? 'Sender 01XXXXXXXXX' : 'প্রেরক মোবাইল 01XXXXXXXXX'}
                          className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="text"
                          required
                          value={latePayTrx}
                          onChange={(e) => setLatePayTrx(e.target.value)}
                          placeholder="Transaction ID (TrxID)"
                          className="px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-300 bg-white"
                        />
                        <button
                          type="submit"
                          disabled={isSubmittingLatePay}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isSubmittingLatePay ? 'জমা হচ্ছে...' : 'TrxID জমা দিন'}
                        </button>
                      </div>
                      {latePayError && <div className="text-xs text-rose-700">{latePayError}</div>}
                      {latePaySuccess && <div className="text-xs text-emerald-700 font-semibold">{latePaySuccess}</div>}
                    </form>
                  )}
              </>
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
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>
                {isEn
                  ? 'No record found for this Tracking ID. Please verify the number.'
                  : 'প্রদত্ত ট্র্যাকিং নম্বরে কোনো আবেদন পাওয়া যায়নি। অনুগ্রহ করে সঠিক নম্বর দিন।'}
              </span>
            </div>
          )}
        </div>

        {/* Receipt or Main Application Form */}
        {submittedRecord ? (
          <AdmissionReceipt
            data={submittedRecord}
            isEn={isEn}
            onNewApplication={() => setSubmittedRecord(null)}
            newActionLabel={isEn ? 'Submit Another Application' : 'আরেকটি আবেদন করুন'}
          />
        ) : (
          <div
            id="admission-form"
            className="scroll-mt-24 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 no-print"
          >
            <div className="border-b border-slate-200 pb-5 mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {isEn
                  ? 'Online Admission Application Form (Session 2026)'
                  : 'অনলাইন ভর্তি আবেদন ফরম (শিক্ষাবর্ষ ২০২৬)'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isEn
                  ? 'Fill in the required fields marked with (*) and upload a clear passport photo.'
                  : 'তারকা চিহ্নিত (*) তথ্যগুলো সঠিকভাবে পূরণ করে আবেদন জমা দিন।'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleApply} className="space-y-8">
              {/* Block 1: Student Photo & Identity */}
              <div className="space-y-5">
                <h3 className="text-sm font-bold text-[#0F2C59] flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-700" />
                  <span>
                    {isEn ? '1. Student Personal Information & Photo' : '১. শিক্ষার্থীর ব্যক্তিগত তথ্য ও ছবি'}
                  </span>
                </h3>

                {/* Photo Upload Row */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-28 rounded-xl overflow-hidden bg-white border border-dashed border-slate-300 flex items-center justify-center flex-shrink-0">
                    {form.student_photo_url ? (
                      <Image
                        src={form.student_photo_url}
                        alt="Student Preview"
                        fill
                        sizes="96px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    ) : (
                      <Camera className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 text-center sm:text-left space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">
                      {isEn
                        ? 'Student Passport Photo (Max 5MB)'
                        : 'শিক্ষার্থীর পাসপোর্ট সাইজের ছবি (সর্বোচ্চ ৫ মেগাবাইট)'}
                    </div>
                    <p className="text-xs text-slate-500">
                      {isEn
                        ? 'Clear front-facing JPG, PNG, or WEBP photo.'
                        : 'স্পষ্ট রঙিন ছবি আপলোড করলে আবেদন রসিদে স্বয়ংক্রিয়ভাবে যুক্ত হবে।'}
                    </p>
                    <label className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors">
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
                          ? 'Upload Photo'
                          : 'ছবি আপলোড করুন'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleStudentPhotoUpload}
                        disabled={isUploadingPhoto}
                        className="hidden"
                      />
                    </label>
                    {photoSavedInfo && (
                      <div className="text-[11px] font-semibold text-emerald-700">{photoSavedInfo}</div>
                    )}
                    {photoError && <div className="text-xs text-rose-600">{photoError}</div>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Student Name (Bangla) *' : 'শিক্ষার্থীর নাম (বাংলা) *'}
                    </label>
                    <input
                      type="text"
                      name="student_name_bn"
                      required
                      value={form.student_name_bn}
                      onChange={handleChange}
                      placeholder="যেমন: মো: রাকিবুল ইসলাম"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Student Name (English) *' : 'শিক্ষার্থীর নাম (ইংরেজি) *'}
                    </label>
                    <input
                      type="text"
                      name="student_name_en"
                      required
                      value={form.student_name_en}
                      onChange={handleChange}
                      placeholder="e.g., Md. Rakibul Islam"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {sessions.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {isEn ? 'Admission Session *' : 'ভর্তির শিক্ষাবর্ষ *'}
                      </label>
                      <select
                        name="session_id"
                        value={form.session_id}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        {sessions.map((ses) => (
                          <option key={ses.id} value={ses.id}>
                            {ses.name} {ses.is_current ? (isEn ? '(Current)' : '(চলমান)') : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Applying for Class *' : 'ভর্তিচ্ছু শ্রেণি *'}
                    </label>
                    <select
                      name="applying_for_class"
                      value={form.applying_for_class}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="Class 6">ষষ্ঠ শ্রেণি (Class 6)</option>
                      <option value="Class 7">সপ্তম শ্রেণি (Class 7)</option>
                      <option value="Class 8">অষ্টম শ্রেণি (Class 8)</option>
                      <option value="Class 9">নবম শ্রেণি (Class 9)</option>
                    </select>
                  </div>

                  {form.applying_for_class === 'Class 9' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {isEn ? 'Preferred Group (Class 9) *' : 'পছন্দের বিভাগ (নবম শ্রেণি) *'}
                      </label>
                      <select
                        name="desired_stream"
                        value={form.desired_stream}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="Science">বিজ্ঞান (Science)</option>
                        <option value="Business Studies">ব্যবসায় শিক্ষা (Business Studies)</option>
                        <option value="Humanities">মানবিক (Humanities)</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Gender *' : 'লিঙ্গ *'}
                    </label>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="male">{isEn ? 'Male' : 'ছাত্র (Male)'}</option>
                      <option value="female">{isEn ? 'Female' : 'ছাত্রী (Female)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Date of Birth *' : 'জন্ম তারিখ *'}
                    </label>
                    <input
                      type="date"
                      name="date_of_birth"
                      required
                      value={form.date_of_birth}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
              </div>

              {/* Block 2: Birth Registration & Previous Academic Info */}
              <div className="pt-6 border-t border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-[#0F2C59] flex items-center gap-2">
                  <FileBadge className="w-4 h-4 text-sky-700" />
                  <span>
                    {isEn
                      ? '2. Birth Registration & Previous School'
                      : '২. জন্ম নিবন্ধন ও পূর্ববর্তী শিক্ষা তথ্য'}
                  </span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? '17-Digit Birth Reg. No. *' : '১৭ ডিজিটের জন্ম নিবন্ধন নম্বর *'}
                    </label>
                    <input
                      type="text"
                      name="birth_registration_no"
                      required
                      inputMode="numeric"
                      value={form.birth_registration_no}
                      onChange={handleChange}
                      placeholder="2014XXXXXXXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Previous School Name' : 'পূর্ববর্তী বিদ্যালয়ের নাম'}
                    </label>
                    <input
                      type="text"
                      name="previous_school_name"
                      value={form.previous_school_name}
                      onChange={handleChange}
                      placeholder={isEn ? 'Optional (e.g., Govt. Primary School)' : 'যেমন: মদনপুর সরকারি প্রাথমিক বিদ্যালয়'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Previous GPA / Result' : 'পূর্ববর্তী পরীক্ষার ফলাফল / GPA'}
                    </label>
                    <input
                      type="text"
                      name="previous_exam_gpa"
                      value={form.previous_exam_gpa}
                      onChange={handleChange}
                      placeholder={isEn ? 'Optional (e.g., 5.00 / Passed)' : 'যেমন: ৫.০০ বা উত্তীর্ণ'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                {/* Private Admission Document Uploads */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F2C59]">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>
                      {isEn
                        ? 'Private Document Upload (Birth Certificate & Academic Transcript — Protected Storage)'
                        : 'প্রাইভেট ডকুমেন্ট আপলোড (জন্ম নিবন্ধন সনদ ও পূর্ববর্তী নম্বরপত্র — সুরক্ষিত স্টোরেজ)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F2C59] cursor-pointer text-xs">
                      <span className="truncate text-slate-700 font-medium">
                        {isUploadingBirthDoc
                          ? isEn ? 'Uploading...' : 'আপলোড হচ্ছে...'
                          : form.birth_certificate_name
                          ? `✓ ${form.birth_certificate_name}`
                          : isEn ? 'Birth Certificate Copy (PDF/JPG/PNG)' : 'জন্ম নিবন্ধন সনদের কপি (PDF/ছবি)'}
                      </span>
                      {form.birth_certificate_url ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePrivateDocUpload(e, 'birth_certificate')}
                        disabled={isUploadingBirthDoc}
                        className="hidden"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F2C59] cursor-pointer text-xs">
                      <span className="truncate text-slate-700 font-medium">
                        {isUploadingExtraDoc
                          ? isEn ? 'Uploading...' : 'আপলোড হচ্ছে...'
                          : form.extra_doc_name
                          ? `✓ ${form.extra_doc_name}`
                          : isEn ? 'Previous Marksheet / TC (Optional)' : 'পূর্ববর্তী নম্বরপত্র / ছাড়পত্র (ঐচ্ছিক)'}
                      </span>
                      {form.extra_doc_ref ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePrivateDocUpload(e, 'supporting_doc')}
                        disabled={isUploadingExtraDoc}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {docError && <div className="text-xs text-rose-600">{docError}</div>}
                </div>
              </div>

              {/* Block 3: Parents & Present Address / Location */}
              <div className="pt-6 border-t border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-[#0F2C59] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-sky-700" />
                  <span>
                    {isEn ? '3. Parents & Contact Information' : '৩. পিতা-মাতা ও যোগাযোগের তথ্য'}
                  </span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? "Father's Name *" : 'পিতার নাম *'}
                    </label>
                    <input
                      type="text"
                      name="father_name"
                      required
                      value={form.father_name}
                      onChange={handleChange}
                      placeholder={isEn ? "Father's full name" : 'পিতার পূর্ণ নাম'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? "Mother's Name *" : 'মাতার নাম *'}
                    </label>
                    <input
                      type="text"
                      name="mother_name"
                      required
                      value={form.mother_name}
                      onChange={handleChange}
                      placeholder={isEn ? "Mother's full name" : 'মাতার পূর্ণ নাম'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Guardian Mobile Number *' : 'অভিভাবকের মোবাইল নম্বর *'}
                    </label>
                    <input
                      type="tel"
                      name="guardian_phone"
                      required
                      inputMode="tel"
                      value={form.guardian_phone}
                      onChange={handleChange}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isEn ? 'Guardian Email (Optional)' : 'অভিভাবকের ইমেইল (ঐচ্ছিক)'}
                    </label>
                    <input
                      type="email"
                      name="guardian_email"
                      value={form.guardian_email}
                      onChange={handleChange}
                      placeholder="guardian@example.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      {isEn
                        ? 'Current Address / Location (Village/Area, Post Office, Upazila, District) *'
                        : 'বর্তমান অবস্থান / ঠিকানা (গ্রাম/মহল্লা, ডাকঘর, থানা, জেলা) *'}
                    </span>
                  </label>
                  <textarea
                    name="present_address"
                    required
                    rows={2}
                    value={form.present_address}
                    onChange={handleChange}
                    placeholder={
                      isEn
                        ? 'e.g., Madanpur, Bandar, Narayanganj - 1411'
                        : 'যেমন: মদনপুর, বন্দর, নারায়ণগঞ্জ - ১৪১১'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Block 4: Payment Preference Toggle (Online MFS vs School-Counter Cash) & Guardian Instructions */}
              <div className="pt-6 border-t border-slate-200 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2C59] flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-emerald-700" />
                      <span>
                        {isEn
                          ? '4. Payment Preference (Online or School Counter)'
                          : '৪. আবেদন ফি পেমেন্ট পদ্ধতি নির্বাচন'}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isEn
                        ? 'Choose whether to pay online now or pay cash at the school counter when submitting papers.'
                        : 'অনলাইনে বিকাশ / নগদ / উপায় / রকেটে পরিশোধ করবেন নাকি স্কুল কাউন্টারে নগদ টাকা জমা দেবেন তা বেছে নিন।'}
                    </p>
                  </div>
                  {configuredFeeAmount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 font-mono tabular-nums self-start sm:self-auto">
                      {isEn ? 'Application Fee:' : 'আবেদন ফি:'} ৳{configuredFeeAmount}
                    </span>
                  )}
                </div>

                {/* Segmented Payment Preference Toggle */}
                <div
                  role="radiogroup"
                  aria-label={isEn ? 'Payment preference toggle' : 'পেমেন্ট পদ্ধতি টগল'}
                  className="space-y-3"
                >
                  <div className="inline-flex w-full sm:w-auto rounded-xl bg-slate-100 p-1 border border-slate-200">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.payment_choice === 'online_mfs'}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          payment_choice: 'online_mfs',
                          payment_method: pickPreferredWallet(prev.payment_method),
                        }))
                      }
                      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        form.payment_choice === 'online_mfs'
                          ? 'bg-emerald-700 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Online Payment' : 'অনলাইনে পেমেন্ট (বিকাশ/নগদ/উপায়/রকেট)'}</span>
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.payment_choice === 'pay_at_school'}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          payment_choice: 'pay_at_school',
                          payment_sender_number: '',
                          transaction_id: '',
                        }))
                      }
                      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        form.payment_choice === 'pay_at_school'
                          ? 'bg-[#0F2C59] text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'School-Counter Cash' : 'স্কুল কাউন্টারে নগদ পরিশোধ'}</span>
                    </button>
                  </div>

                  {/* Detailed Option Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        form.payment_choice === 'online_mfs'
                          ? 'border-emerald-600 bg-emerald-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_choice"
                        checked={form.payment_choice === 'online_mfs'}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            payment_choice: 'online_mfs',
                            payment_method: pickPreferredWallet(prev.payment_method),
                          }))
                        }
                        className="mt-1 text-emerald-700 focus:ring-emerald-600"
                      />
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
                          <span>
                            {isEn
                              ? 'Pay Online Now (bKash / Nagad / Upay / Rocket)'
                              : 'এখনই বিকাশ / নগদ / উপায় / রকেটে পেমেন্ট করুন'}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          {isEn
                            ? 'Send the application fee and enter your Transaction ID (TrxID).'
                            : 'নিচের নম্বরে ফি পাঠিয়ে Transaction ID (TrxID) দিলে স্কুলে এসে আলাদা করে আবেদন ফি দিতে হবে না।'}
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        form.payment_choice === 'pay_at_school'
                          ? 'border-[#0F2C59] bg-slate-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_choice"
                        checked={form.payment_choice === 'pay_at_school'}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            payment_choice: 'pay_at_school',
                            payment_sender_number: '',
                            transaction_id: '',
                          }))
                        }
                        className="mt-1 text-[#0F2C59] focus:ring-[#0F2C59]"
                      />
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#0F2C59]" />
                          <span>
                            {isEn
                              ? 'Pay Cash at School Counter'
                              : 'স্কুল কাউন্টারে নগদ পরিশোধ করব'}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          {isEn
                            ? 'Submit the online application without paying now; pay cash at the school counter with hardcopy papers.'
                            : 'এখন টাকা ছাড়াই আবেদন জমা দিন; মূল কাগজপত্র জমা দেওয়ার সময় বিদ্যালয়ের ক্যাশ কাউন্টারে নগদ ফি পরিশোধ করবেন।'}
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Selected Panel: Online MFS vs School-Counter Cash */}
                {form.payment_choice === 'online_mfs' ? (
                  hasMfsOption ? (
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {paymentConfig?.bkash_number && (
                          <div className="bg-white border border-pink-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-[11px] font-bold text-pink-700 uppercase">
                                bKash ({paymentConfig.bkash_account_type || 'merchant'})
                              </div>
                              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                {paymentConfig.bkash_number}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {paymentConfig.bkash_account_type === 'personal'
                                  ? 'bKash অ্যাপ থেকে Send Money করুন'
                                  : 'bKash অ্যাপ থেকে Make Payment করুন'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyWallet('bkash', paymentConfig.bkash_number || '')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-800 text-xs font-semibold cursor-pointer"
                            >
                              {copiedWallet === 'bkash' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedWallet === 'bkash' ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                        )}

                        {paymentConfig?.nagad_number && (
                          <div className="bg-white border border-orange-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-[11px] font-bold text-orange-700 uppercase">
                                Nagad ({paymentConfig.nagad_account_type || 'merchant'})
                              </div>
                              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                {paymentConfig.nagad_number}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {paymentConfig.nagad_account_type === 'personal'
                                  ? 'Nagad অ্যাপ থেকে Send Money করুন'
                                  : 'Nagad অ্যাপ থেকে Merchant Pay করুন'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyWallet('nagad', paymentConfig.nagad_number || '')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-semibold cursor-pointer"
                            >
                              {copiedWallet === 'nagad' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedWallet === 'nagad' ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                        )}

                        {paymentConfig?.upay_number && (
                          <div className="bg-white border border-blue-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-[11px] font-bold text-blue-700 uppercase">
                                Upay ({paymentConfig.upay_account_type || 'merchant'})
                              </div>
                              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                {paymentConfig.upay_number}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {paymentConfig.upay_account_type === 'personal'
                                  ? 'Upay অ্যাপ থেকে Send Money করুন'
                                  : 'Upay অ্যাপ থেকে Payment করুন'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyWallet('upay', paymentConfig.upay_number || '')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
                            >
                              {copiedWallet === 'upay' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedWallet === 'upay' ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                        )}

                        {paymentConfig?.rocket_number && (
                          <div className="bg-white border border-purple-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-[11px] font-bold text-purple-700 uppercase">
                                Rocket ({paymentConfig.rocket_account_type || 'merchant'})
                              </div>
                              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                {paymentConfig.rocket_number}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {paymentConfig.rocket_account_type === 'personal'
                                  ? 'Rocket অ্যাপ থেকে Send Money করুন'
                                  : 'Rocket অ্যাপ থেকে Merchant Pay করুন'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyWallet('rocket', paymentConfig.rocket_number || '')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold cursor-pointer"
                            >
                              {copiedWallet === 'rocket' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedWallet === 'rocket' ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {isEn ? 'Payment Method *' : 'পেমেন্ট মাধ্যম *'}
                          </label>
                          <select
                            name="payment_method"
                            value={form.payment_method}
                            onChange={handleChange}
                            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                          >
                            {paymentConfig?.bkash_number && (
                              <option value="bkash">বিকাশ (bKash)</option>
                            )}
                            {paymentConfig?.nagad_number && (
                              <option value="nagad">নগদ (Nagad)</option>
                            )}
                            {paymentConfig?.upay_number && (
                              <option value="upay">উপায় (Upay)</option>
                            )}
                            {paymentConfig?.rocket_number && (
                              <option value="rocket">রকেট (Rocket)</option>
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {isEn
                              ? 'Sender Mobile Number *'
                              : 'যে নম্বর থেকে টাকা পাঠিয়েছেন *'}
                          </label>
                          <input
                            type="tel"
                            name="payment_sender_number"
                            required={form.payment_choice === 'online_mfs'}
                            inputMode="tel"
                            value={form.payment_sender_number}
                            onChange={handleChange}
                            placeholder={form.payment_method === 'rocket' ? '01XXXXXXXXX / 12-digit' : '01XXXXXXXXX'}
                            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {isEn ? 'Transaction ID (TrxID) *' : 'ট্রানজেকশন আইডি (TrxID) *'}
                          </label>
                          <input
                            type="text"
                            name="transaction_id"
                            required={form.payment_choice === 'online_mfs'}
                            value={form.transaction_id}
                            onChange={handleChange}
                            placeholder="যেমন: BGD7X9K2M1"
                            className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          {isEn
                            ? 'Online MFS wallet numbers are not enabled yet by the school admin. Please select "School-Counter Cash Payment" to submit your application now.'
                            : 'বিদ্যালয়ের অনলাইন বিকাশ/নগদ/উপায়/রকেট নম্বর এখনো সক্রিয় করা হয়নি। এখনই আবেদন জমা দিতে "স্কুল কাউন্টারে নগদ পরিশোধ" নির্বাচন করুন।'}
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
                        className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-[#0F2C59] text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isEn ? 'Use School-Counter Cash' : 'স্কুল কাউন্টার ক্যাশ বেছে নিন'}
                      </button>
                    </div>
                  )
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 text-[#0F2C59] shrink-0 mt-0.5" />
                    <span>
                      {isEn
                        ? 'Selected: School-Counter Cash Payment. No online payment is required right now—submit your form to print the tracking receipt and pay cash at the school office counter.'
                        : 'নির্বাচিত পদ্ধতি: স্কুল কাউন্টারে নগদ পরিশোধ। এখন কোনো অনলাইন পেমেন্ট ছাড়াই আবেদন জমা দিয়ে ট্র্যাকিং রসিদ প্রিন্ট করুন এবং মূল কাগজপত্র জমার সময় বিদ্যালয় ক্যাশ কাউন্টারে ফি পরিশোধ করুন।'}
                    </span>
                  </div>
                )}

                {/* Always-visible Guardian Payment Instructions Box */}
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
                  <div className="text-xs font-bold text-[#0F2C59] flex items-center gap-2">
                    <Info className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>
                      {isEn
                        ? 'Payment Instructions for Guardians'
                        : 'অভিভাবকদের জন্য পেমেন্ট নির্দেশনা'}
                    </span>
                  </div>
                  {paymentConfig?.payment_instructions_bn?.trim() && (
                    <p className="text-xs font-medium text-slate-800 bg-white/90 border border-sky-200 rounded-lg px-3 py-2 leading-relaxed">
                      {paymentConfig.payment_instructions_bn}
                    </p>
                  )}
                  <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside leading-relaxed">
                    <li>
                      {isEn
                        ? 'Online Payment: Send the exact application fee to the school bKash/Nagad/Upay/Rocket number and enter the TrxID. Once marked "Verified Paid" on your receipt, you will NOT need to pay the application fee again at the school counter.'
                        : 'অনলাইন পেমেন্ট: বিকাশ, নগদ, উপায় বা রকেটে নির্ধারিত আবেদন ফি পাঠিয়ে সঠিক TrxID ও প্রেরক নম্বর দিন। রসিদে "Verified Paid" দেখালে স্কুলে কাগজপত্র জমার সময় আর আবেদন ফি দিতে হবে না।'}
                    </li>
                    <li>
                      {isEn
                        ? 'School-Counter Cash: Submit the form without paying today and pay cash at the school office counter when submitting your hardcopy documents (or pay online later via Status Check).'
                        : 'স্কুল কাউন্টারে নগদ: অনলাইনে টাকা না পাঠিয়ে আবেদন জমা দিন এবং প্রিন্ট রসিদসহ মূল কাগজপত্র বিদ্যালয় অফিসে জমার সময় ক্যাশ কাউন্টারে নগদ ফি পরিশোধ করুন।'}
                    </li>
                  </ul>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500">
                  {isEn
                    ? 'After submitting, you will immediately receive a Tracking ID and printable receipt.'
                    : 'আবেদন জমা দেওয়ার সাথে সাথে ট্র্যাকিং নম্বর ও প্রিন্ট রসিদ পাবেন।'}
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingPhoto}
                  className="inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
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
                      ? 'Submit Admission Application'
                      : 'ভর্তি আবেদন জমা দিন'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
