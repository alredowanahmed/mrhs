'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Award,
  BookMarked,
  CalendarCheck2,
  CreditCard,
  Printer,
  QrCode,
  Receipt,
  ScanLine,
} from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpCard, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentPortalOverviewPage() {
  const {
    activeStudent,
    classes,
    sections,
    sessions,
    studentEnrollments,
    studentAttendance,
    attendancePct,
    studentSummaries,
    studentInvoices,
    studentHomeworks,
    exams,
    notices,
    setShowIdCard,
    setShowQrScanner,
    setMarksheetSummary,
  } = useStudentPortal();

  const currentClass = classes.find((c) => c.id === activeStudent?.current_class_id);
  const currentSection = sections.find((s) => s.id === activeStudent?.current_section_id);
  const currentSession = sessions.find((s) => s.id === activeStudent?.current_session_id);
  const currentRoll =
    studentEnrollments.find((e) => e.session_id === activeStudent?.current_session_id)?.roll_number ||
    studentEnrollments[0]?.roll_number;

  const unpaidInvoices = studentInvoices.filter((i) => i.status !== 'paid' && i.status !== 'cancelled');
  const totalDue = unpaidInvoices.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.amount) - Number(inv.paid_amount)),
    0
  );

  if (!activeStudent) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="শিক্ষার্থী ও অভিভাবক ড্যাশবোর্ড"
          description="আপনার ব্যক্তিগত প্রোফাইল, ফলাফল, উপস্থিতি এবং ফি তথ্য এখানে প্রদর্শিত হবে।"
        />
        <EmptyState
          icon={QrCode}
          title="কোনো শিক্ষার্থী প্রোফাইল সংযুক্ত নেই"
          description="এই অ্যাকাউন্টের সাথে এখনো কোনো শিক্ষার্থী প্রোফাইল সংযুক্ত করা হয়নি। বিদ্যালয়ের অ্যাডমিনের সাথে যোগাযোগ করুন অথবা QR আইডি কার্ড স্ক্যান করুন।"
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => setShowQrScanner(true)} className={erpBtnPrimary}>
                <ScanLine className="w-4 h-4" />
                <span>QR আইডি স্ক্যান করুন</span>
              </button>
              <Link href="/admission-portal" className={erpBtnSecondary}>
                ভর্তি আবেদন ট্র্যাক করুন
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`স্বাগতম, ${activeStudent.full_name_bn}`}
        description={`${currentClass?.name_bn || '—'}${currentSection ? ` (${currentSection.name_bn})` : ''} · শিক্ষাবর্ষ ${currentSession?.name || '—'}${currentRoll ? ` · রোল #${currentRoll}` : ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowQrScanner(true)} className={erpBtnSecondary}>
              <ScanLine className="w-4 h-4 text-[#15803D]" />
              <span>QR স্ক্যান ও যাচাই</span>
            </button>
            <button type="button" onClick={() => setShowIdCard(true)} className={erpBtnPrimary}>
              <QrCode className="w-4 h-4" />
              <span>ডিজিটাল আইডি কার্ড</span>
            </button>
          </div>
        }
      />

      {/* Profile Identity Card */}
      <div className={`${erpCard} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative w-14 h-16 rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0">
            {resolveStorageUrl(activeStudent.photo_url) ? (
              <Image
                src={resolveStorageUrl(activeStudent.photo_url)!}
                alt={activeStudent.full_name_en}
                fill
                sizes="56px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#15803D] tabular-nums">
                {activeStudent.student_code}
              </span>
              <StatusBadge tone={getSemanticTone(activeStudent.status)}>{activeStudent.status}</StatusBadge>
            </div>
            <div className="text-sm sm:text-base font-bold text-[#172033] truncate">
              {activeStudent.full_name_bn} ({activeStudent.full_name_en})
            </div>
            <div className="text-xs text-[#64748B] truncate">
              মোবাইল: <span className="font-mono tabular-nums">{activeStudent.phone || '—'}</span> · রক্তের গ্রুপ:{' '}
              <span className="font-mono">{activeStudent.blood_group || '—'}</span>
            </div>
          </div>
        </div>
        <Link href="/student-portal/profile" className={erpBtnSecondary}>
          সম্পূর্ণ প্রোফাইল →
        </Link>
      </div>

      {/* 4 Key KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="উপস্থিতির হার"
          value={`${attendancePct}%`}
          sublabel={`মোট ${studentAttendance.length} দিনের রেকর্ড`}
          icon={CalendarCheck2}
          tone="green"
        />
        <StatCard
          label="প্রকাশিত ফলাফল"
          value={`${studentSummaries.length} টি`}
          sublabel="মার্কশিট ও ট্রান্সক্রিপ্ট প্রস্তুত"
          icon={Award}
        />
        <StatCard
          label="বকেয়া ফি"
          value={`৳${totalDue.toLocaleString('en-US')}`}
          sublabel={`${unpaidInvoices.length} টি অপরিশোধিত চালান`}
          icon={Receipt}
          tone={unpaidInvoices.length > 0 ? 'warning' : 'green'}
        />
        <StatCard
          label="চলমান বাড়ির কাজ"
          value={`${studentHomeworks.length} টি`}
          sublabel="নির্ধারিত অ্যাসাইনমেন্ট"
          icon={BookMarked}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Exam Results */}
        <SectionCard
          title="সাম্প্রতিক পরীক্ষার ফলাফল"
          subtitle="প্রকাশিত পরীক্ষাসমূহের GPA ও মার্কশিট"
          actions={
            <Link href="/student-portal/results" className="text-xs font-semibold text-[#15803D] hover:underline">
              সকল ফলাফল →
            </Link>
          }
        >
          {studentSummaries.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">এখনো কোনো ফলাফল প্রকাশিত হয়নি।</p>
          ) : (
            <div className="space-y-2.5">
              {studentSummaries.slice(0, 4).map((sum) => {
                const ex = exams.find((e) => e.id === sum.exam_id);
                return (
                  <div
                    key={sum.id}
                    className={`${erpSubCard} p-3 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#172033] truncate">{ex?.name_bn || 'পরীক্ষা'}</div>
                      <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                        GPA {Number(sum.gpa).toFixed(2)} · Grade {sum.grade_letter}
                        {sum.merit_position ? ` · মেধাক্রম #${sum.merit_position}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMarksheetSummary(sum)}
                      className={`${erpBtnSecondary} min-h-[34px] px-2.5 py-1`}
                    >
                      <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>মার্কশিট</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        {/* Unpaid Invoices & Notices */}
        <SectionCard
          title="বকেয়া ফি ও বিজ্ঞপ্তি"
          subtitle="অপরিশোধিত চালান এবং বিদ্যালয়ের সাম্প্রতিক বিজ্ঞপ্তি"
          actions={
            <Link href="/student-portal/invoices" className="text-xs font-semibold text-[#15803D] hover:underline">
              সকল চালান →
            </Link>
          }
        >
          {unpaidInvoices.length > 0 ? (
            <div className="space-y-2.5">
              {unpaidInvoices.slice(0, 3).map((inv) => {
                const due = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
                return (
                  <div
                    key={inv.id}
                    className={`${erpSubCard} p-3 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#172033] truncate">{inv.title_bn}</div>
                      <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                        {inv.invoice_no} · বকেয়া ৳{due.toLocaleString('en-US')}
                      </div>
                    </div>
                    <Link href="/student-portal/payments" className={`${erpBtnPrimary} min-h-[34px] px-3 py-1`}>
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>পরিশোধ</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`${erpSubCard} p-3 text-xs text-[#16A34A] font-medium`}>
              কোনো বকেয়া ফি চালান নেই। সকল বেতন পরিশোধিত।
            </div>
          )}

          {notices.length > 0 && (
            <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                সাম্প্রতিক বিজ্ঞপ্তি
              </div>
              {notices.slice(0, 2).map((n) => (
                <Link
                  key={n.id}
                  href="/student-portal/notices"
                  className="block p-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="text-xs font-semibold text-[#172033] truncate">{n.title_bn}</div>
                  <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                    {n.published_at?.split('T')[0]}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
