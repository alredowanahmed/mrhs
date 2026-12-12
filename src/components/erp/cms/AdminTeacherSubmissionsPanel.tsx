'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Link2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { canOptimizeWithNextImage } from '@/lib/data/teacher-profile';
import {
  erpBtnDangerSoft,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpSubCard,
} from '../ui/erp-styles';
import { StatusBadge } from '../ui/ErpPrimitives';

export interface TeacherSubmissionSnapshot {
  name_bn?: string;
  name_en?: string;
  designation_bn?: string;
  designation_en?: string;
  department?: string;
  subject?: string;
  qualification_bn?: string;
  qualification_en?: string;
  phone?: string;
  email?: string;
  experience?: string;
  joining_year?: string;
  bio?: string;
  photo_url?: string;
}

export interface AdminTeacherSubmission {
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
  previous_snapshot?: TeacherSubmissionSnapshot | null;
  current_teacher?: (TeacherSubmissionSnapshot & {
    id: string;
    serial_number?: number | null;
    display_order?: number;
  }) | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
}

const COMPARE_FIELDS: Array<{
  label: string;
  subKey: keyof AdminTeacherSubmission;
  baseKey: keyof TeacherSubmissionSnapshot;
}> = [
  { label: 'নাম (বাংলা)', subKey: 'submitted_name_bn', baseKey: 'name_bn' },
  { label: 'Name (English)', subKey: 'submitted_name_en', baseKey: 'name_en' },
  { label: 'পদবি (বাংলা)', subKey: 'submitted_designation_bn', baseKey: 'designation_bn' },
  { label: 'Designation (EN)', subKey: 'submitted_designation_en', baseKey: 'designation_en' },
  { label: 'বিভাগ (Department)', subKey: 'submitted_department', baseKey: 'department' },
  { label: 'পাঠদানের বিষয়', subKey: 'submitted_subject', baseKey: 'subject' },
  { label: 'যোগ্যতা (বাংলা)', subKey: 'submitted_qualification_bn', baseKey: 'qualification_bn' },
  { label: 'Qualification (EN)', subKey: 'submitted_qualification_en', baseKey: 'qualification_en' },
  { label: 'মোবাইল নম্বর', subKey: 'submitted_phone', baseKey: 'phone' },
  { label: 'অফিসিয়াল ইমেইল', subKey: 'submitted_email', baseKey: 'email' },
  { label: 'অভিজ্ঞতা', subKey: 'submitted_experience', baseKey: 'experience' },
  { label: 'যোগদানের সাল', subKey: 'submitted_joining_year', baseKey: 'joining_year' },
  { label: 'সংক্ষিপ্ত পরিচিতি (Bio)', subKey: 'submitted_bio', baseKey: 'bio' },
];

function AvatarBox({ url, alt }: { url?: string | null; alt: string }) {
  const cleanUrl = (url || '').trim();
  return (
    <div className="w-16 h-20 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden flex items-center justify-center shrink-0 relative">
      {cleanUrl ? (
        canOptimizeWithNextImage(cleanUrl) ? (
          <Image
            src={cleanUrl}
            alt={alt}
            fill
            referrerPolicy="no-referrer"
            className="object-cover object-top"
          />
        ) : (
          <div
            role="img"
            aria-label={alt}
            className="w-full h-full bg-cover bg-top"
            style={{ backgroundImage: `url(${JSON.stringify(cleanUrl)})` }}
          />
        )
      ) : (
        <GraduationCap className="w-6 h-6 text-[#94A3B8]" />
      )}
    </div>
  );
}

export function AdminTeacherSubmissionsPanel({
  onToast,
  onProfileApplied,
}: {
  onToast: (msg: string) => void;
  onProfileApplied?: () => Promise<void> | void;
}) {
  const [loading, setLoading] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [submissions, setSubmissions] = useState<AdminTeacherSubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  const [pinStatus, setPinStatus] = useState<{
    configured: boolean;
    envManaged: boolean;
    updatedAt: string | null;
  }>({ configured: false, envManaged: false, updatedAt: null });

  const [newPin, setNewPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [actionId, setActionId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [expandedAllFields, setExpandedAllFields] = useState<Record<string, boolean>>({});
  const [isQueueExpanded, setIsQueueExpanded] = useState(true);

  const shareUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/faculty-update`;
    }
    return '/faculty-update';
  }, []);

  const fetchSubmissions = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/teachers/submissions?status=all', {
        headers,
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (showSpinner) onToast(json?.error || 'শিক্ষক প্রোফাইল অনুরোধগুলো আনা যায়নি।');
        return;
      }
      setSubmissions(Array.isArray(json.submissions) ? json.submissions : []);
      setMigrationRequired(Boolean(json.migrationRequired));
      if (json.pinStatus) {
        setPinStatus(json.pinStatus);
      }
    } catch {
      if (showSpinner) onToast('নেটওয়ার্ক ত্রুটির কারণে অনুরোধ তালিকা আনা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/teachers/submissions?status=all', {
          headers,
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!active || !res.ok) return;
        setSubmissions(Array.isArray(json.submissions) ? json.submissions : []);
        setMigrationRequired(Boolean(json.migrationRequired));
        if (json.pinStatus) {
          setPinStatus(json.pinStatus);
        }
      } catch {
        // non-blocking initial load fallback
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitial();

    const unsub = subscribeToTable(
      'teacher_profile_submissions' as any,
      () => {
        if (active) void loadInitial();
      },
      { remote: true }
    );
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const pendingCount = useMemo(
    () => submissions.filter((s) => s.status === 'pending').length,
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    if (statusFilter === 'all') return submissions;
    return submissions.filter((s) => s.status === statusFilter);
  }, [submissions, statusFilter]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onToast('টিচার্স প্রোফাইল ফর্মের লিংক কপি হয়েছে');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      onToast(`ফর্ম লিংক: ${shareUrl}`);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPin.trim();
    if (trimmed.length < 4) {
      onToast('গ্রুপ পিন কমপক্ষে ৪ অক্ষরের হতে হবে।');
      return;
    }
    setSavingPin(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/teachers/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ action: 'set_pin', pin: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json?.error || 'পিন সংরক্ষণ করা যায়নি।');
        return;
      }
      setPinStatus((prev) => ({
        ...prev,
        configured: true,
        updatedAt: json.updatedAt || new Date().toISOString(),
      }));
      setNewPin('');
      onToast(json?.message || 'টিচার্স গ্রুপ পিন সংরক্ষিত হয়েছে');
    } catch {
      onToast('পিন সংরক্ষণের সময় নেটওয়ার্ক ত্রুটি হয়েছে।');
    } finally {
      setSavingPin(false);
    }
  };

  const handleReviewAction = async (
    submissionId: string,
    action: 'approve' | 'reject'
  ) => {
    setActionId(submissionId);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/teachers/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          action,
          submissionId,
          adminNote: adminNotes[submissionId] || '',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json?.error || 'কার্যক্রমটি সম্পন্ন করা যায়নি।');
        return;
      }

      onToast(
        action === 'approve'
          ? 'শিক্ষকের প্রোফাইল অনুমোদিত ও লাইভ ওয়েবসাইটে আপডেট হয়েছে'
          : 'অনুরোধটি প্রত্যাখ্যান করা হয়েছে'
      );
      await fetchSubmissions(false);
      if (action === 'approve' && onProfileApplied) {
        await onProfileApplied();
      }
    } catch {
      onToast('সার্ভারের সাথে সংযোগে সমস্যা হয়েছে।');
    } finally {
      setActionId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#172033] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <span>টিচার্স গ্রুপ ফর্ম ও অনুমোদন কিউ</span>
              </h2>
              {pinStatus.configured ? (
                <StatusBadge tone="success">গ্রুপ পিন সক্রিয়</StatusBadge>
              ) : (
                <StatusBadge tone="warning">পিন সেট করা নেই</StatusBadge>
              )}
              {pendingCount > 0 && (
                <StatusBadge tone="warning">{pendingCount}টি অনুরোধ অপেক্ষমাণ</StatusBadge>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              এই আনলিস্টেড লিংক ও গ্রুপ পিন প্রধান শিক্ষককে দিন যাতে শিক্ষকদের গ্রুপে পাঠাতে পারেন। শিক্ষকরা তথ্য
              জমা দিলে তা সরাসরি পাবলিক না হয়ে নিচের অনুমোদন কিউ-তে আসবে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-[#172033] max-w-full overflow-hidden">
              <Link2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              <span className="truncate">{shareUrl}</span>
            </div>
            <button type="button" onClick={handleCopyShareLink} className={erpBtnSecondary}>
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'কপি হয়েছে' : 'লিংক কপি করুন'}</span>
            </button>
          </div>
        </div>

        {migrationRequired && (
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-xs text-[#92400E] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">ডাটাবেজ মাইগ্রেশন প্রয়োজন (Migration 015)</p>
              <p className="mt-0.5">
                ফর্ম ও অনুমোদন কিউ চালু করতে Supabase SQL Editor-এ{' '}
                <code className="font-mono bg-white/80 px-1 py-0.5 rounded">
                  supabase/migrations/015_teacher_profile_submissions.sql
                </code>{' '}
                রান করুন।
              </p>
            </div>
          </div>
        )}

        <div className={`${erpSubCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-[#172033] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#15803D]" />
              <span>টিচার্স গ্রুপ অ্যাক্সেস পিন (Passcode)</span>
            </div>
            <p className="text-[11px] text-[#64748B]">
              {pinStatus.envManaged
                ? 'সার্ভারের FACULTY_UPDATE_PIN এনভায়রনমেন্ট ভেরিয়েবল দ্বারা পিন নির্ধারিত আছে।'
                : pinStatus.configured
                ? `সক্রিয় পিন এনক্রিপ্টেড অবস্থায় সংরক্ষিত আছে${
                    pinStatus.updatedAt
                      ? ` · সর্বশেষ আপডেট: ${new Date(pinStatus.updatedAt).toLocaleDateString('bn-BD')}`
                      : ''
                  }। প্রয়োজন হলে নিচ থেকে নতুন পিন সেট করুন।`
                : 'ফর্ম আনলক করার জন্য ৪–৩২ অক্ষরের একটি পিন সেট করুন (যেমন: MRHS2026)।'}
            </p>
          </div>

          {!pinStatus.envManaged && (
            <form onSubmit={handleSavePin} className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="নতুন পিন (কমপক্ষে ৪ অক্ষর)"
                  autoComplete="new-password"
                  className={`${erpInput} pr-9 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'পিন লুকান' : 'পিন দেখান'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#172033] cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <button type="submit" disabled={savingPin || migrationRequired} className={erpBtnPrimary}>
                {savingPin ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{pinStatus.configured ? 'পিন পরিবর্তন' : 'পিন সেট করুন'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <div className={`${erpCard} overflow-hidden`}>
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-[#172033]">
              শিক্ষকদের প্রেরিত প্রোফাইল আপডেট অনুরোধ
            </h3>
            <button
              type="button"
              onClick={() => fetchSubmissions(true)}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'pending', label: `অপেক্ষমাণ (${pendingCount})` },
                { id: 'approved', label: 'অনুমোদিত' },
                { id: 'rejected', label: 'প্রত্যাখ্যাত' },
                { id: 'all', label: `সকল (${submissions.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setIsQueueExpanded(true);
                }}
                className={statusFilter === tab.id ? erpBtnPrimary : erpBtnSecondary}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setIsQueueExpanded((v) => !v)}
              className={erpBtnSecondary}
            >
              {isQueueExpanded ? 'সংকুচিত করুন' : 'বিস্তারিত দেখুন'}
            </button>
          </div>
        </div>

        {isQueueExpanded && (
          <div className="p-4 sm:p-5 space-y-4">
            {loading && submissions.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                অনুরোধ তালিকা লোড হচ্ছে...
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                {statusFilter === 'pending'
                  ? 'এই মুহূর্তে কোনো অপেক্ষমাণ প্রোফাইল আপডেট অনুরোধ নেই।'
                  : 'এই ফিল্টারে কোনো আবেদন পাওয়া যায়নি।'}
              </div>
            ) : (
              filteredSubmissions.map((sub) => {
                const baseline: TeacherSubmissionSnapshot =
                  sub.current_teacher || sub.previous_snapshot || {};
                const showAll = Boolean(expandedAllFields[sub.id]);

                const changedRows = COMPARE_FIELDS.filter((f) => {
                  const nextVal = String(sub[f.subKey] || '').trim();
                  const prevVal = String(baseline[f.baseKey] || '').trim();
                  return nextVal !== prevVal;
                });

                const displayRows = showAll ? COMPARE_FIELDS : changedRows;
                const prevPhoto = String(baseline.photo_url || '').trim();
                const nextPhoto = String(sub.submitted_photo_url || '').trim();
                const photoChanged = prevPhoto !== nextPhoto;

                return (
                  <div
                    key={sub.id}
                    className="border border-[#E2E8F0] rounded-xl bg-white p-4 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#172033]">
                            {sub.submitted_name_bn}
                          </span>
                          <span className="text-xs text-[#64748B]">({sub.submitted_name_en})</span>
                          {sub.status === 'pending' && (
                            <StatusBadge tone="warning">অনুমোদনের অপেক্ষায়</StatusBadge>
                          )}
                          {sub.status === 'approved' && (
                            <StatusBadge tone="success">অনুমোদিত</StatusBadge>
                          )}
                          {sub.status === 'rejected' && (
                            <StatusBadge tone="error">প্রত্যাখ্যাত</StatusBadge>
                          )}
                        </div>
                        <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            জমা: {new Date(sub.updated_at || sub.created_at).toLocaleString('bn-BD')}
                          </span>
                          {sub.current_teacher?.serial_number ? (
                            <span className="font-mono">
                              · ক্রমিক #{sub.current_teacher.serial_number}
                            </span>
                          ) : null}
                          <span>· {changedRows.length + (photoChanged ? 1 : 0)}টি পরিবর্তন</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAllFields((prev) => ({
                            ...prev,
                            [sub.id]: !prev[sub.id],
                          }))
                        }
                        className="text-xs font-medium text-[#15803D] hover:underline self-start sm:self-center cursor-pointer"
                      >
                        {showAll ? 'শুধু পরিবর্তিত তথ্য দেখুন' : 'সকল তথ্য দেখুন'}
                      </button>
                    </div>

                    {sub.teacher_note && (
                      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs text-[#172033]">
                        <span className="font-semibold text-[#64748B]">শিক্ষকের মন্তব্য: </span>
                        {sub.teacher_note}
                      </div>
                    )}

                    {(photoChanged || showAll || nextPhoto) && (
                      <div className="flex flex-wrap items-center gap-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                        <div className="flex items-center gap-2.5">
                          <AvatarBox url={prevPhoto} alt="বর্তমান ছবি" />
                          <div className="text-[11px]">
                            <div className="font-semibold text-[#64748B]">বর্তমান ছবি</div>
                            <div className="text-[#94A3B8]">
                              {prevPhoto ? 'সংরক্ষিত আছে' : 'ছবি নেই'}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#64748B]">→</span>
                        <div className="flex items-center gap-2.5">
                          <AvatarBox url={nextPhoto} alt="প্রস্তাবিত ছবি" />
                          <div className="text-[11px]">
                            <div className="font-semibold text-[#15803D]">নতুন প্রস্তাবিত ছবি</div>
                            <div className="text-[#64748B]">
                              {nextPhoto
                                ? photoChanged
                                  ? 'নতুন আপলোডকৃত'
                                  : 'অপরিবর্তিত'
                                : 'ছবি সরানো হয়েছে'}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {displayRows.length > 0 ? (
                      <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                            <tr>
                              <th className="px-3 py-2 font-semibold w-1/4">তথ্যের ধরন</th>
                              <th className="px-3 py-2 font-semibold w-[37.5%]">বর্তমান তথ্য</th>
                              <th className="px-3 py-2 font-semibold w-[37.5%]">নতুন প্রস্তাবিত তথ্য</th>
                            </tr>
                          </thead>
                          <tbody>
                            {displayRows.map((row) => {
                              const prevVal = String(baseline[row.baseKey] || '').trim();
                              const nextVal = String(sub[row.subKey] || '').trim();
                              const isDiff = prevVal !== nextVal;
                              return (
                                <tr
                                  key={row.label}
                                  className="border-b border-[#E2E8F0] last:border-b-0"
                                >
                                  <td className="px-3 py-2 font-semibold text-[#475569] align-top">
                                    {row.label}
                                  </td>
                                  <td className="px-3 py-2 text-[#64748B] align-top break-words">
                                    {prevVal || <span className="italic text-[#94A3B8]">— (খালি)</span>}
                                  </td>
                                  <td
                                    className={`px-3 py-2 align-top break-words ${
                                      isDiff
                                        ? 'bg-emerald-50/70 font-semibold text-[#172033]'
                                        : 'text-[#64748B]'
                                    }`}
                                  >
                                    {nextVal || <span className="italic text-[#94A3B8]">— (খালি)</span>}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-xs text-[#64748B] italic">
                        টেক্সট তথ্যে কোনো পরিবর্তন নেই (শিক্ষক প্রোফাইল যাচাই করে নিশ্চিত করেছেন)।
                      </div>
                    )}

                    {sub.status === 'pending' ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                        <input
                          type="text"
                          value={adminNotes[sub.id] || ''}
                          onChange={(e) =>
                            setAdminNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="অ্যাডমিন নোট / প্রত্যাখ্যানের কারণ (ঐচ্ছিক)..."
                          className={`${erpInput} sm:max-w-xs`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={actionId === sub.id}
                            onClick={() => handleReviewAction(sub.id, 'reject')}
                            className={erpBtnDangerSoft}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>প্রত্যাখ্যান</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionId === sub.id}
                            onClick={() => handleReviewAction(sub.id, 'approve')}
                            className={erpBtnPrimary}
                          >
                            {actionId === sub.id ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>অনুমোদন ও আপডেট করুন</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      sub.admin_note && (
                        <div className="text-[11px] text-[#64748B] pt-1 border-t border-[#E2E8F0]">
                          অ্যাডমিন নোট: {sub.admin_note}
                        </div>
                      )
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
