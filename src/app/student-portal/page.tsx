'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Award,
  Bell,
  BookMarked,
  CalendarCheck2,
  CheckCircle2,
  CreditCard,
  MessageSquare,
  Printer,
  QrCode,
  Receipt,
  ScanLine,
  Users,
} from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  ErpDonutChart,
  PageHeader,
  SectionCard,
  SimpleBarChart,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpCard, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentPortalOverviewPage() {
  const {
    students,
    activeStudentId,
    setActiveStudentId,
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
    notifications,
    handleMarkNotificationRead,
    setShowIdCard,
    setShowQrScanner,
    setMarksheetSummary,
  } = useStudentPortal();

  const [notesState, setNotesState] = useState<{
    studentId: string;
    notes: Array<{
      id: string;
      category: string;
      note_bn: string;
      created_at: string;
      teacher?: { name_bn?: string; designation_bn?: string } | null;
    }>;
  }>({ studentId: '', notes: [] });

  useEffect(() => {
    const studentId = activeStudent?.id;
    if (!studentId) return;
    let active = true;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(
          `/api/erp/guardian-notes?studentId=${encodeURIComponent(studentId)}`,
          { headers, cache: 'no-store' }
        );
        if (!res.ok || !active) return;
        const json = await res.json();
        if (active && Array.isArray(json.notes)) {
          setNotesState({ studentId, notes: json.notes });
        }
      } catch {
        // Non-blocking notes load
      }
    })();
    return () => {
      active = false;
    };
  }, [activeStudent?.id]);

  const teacherNotes = notesState.studentId === activeStudent?.id ? notesState.notes : [];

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

  const attendanceBreakdown = useMemo(() => {
    let present = 0;
    let lateOrExcused = 0;
    let absent = 0;
    for (const r of studentAttendance) {
      if (r.status === 'present') present++;
      else if (r.status === 'absent') absent++;
      else lateOrExcused++;
    }
    return { present, lateOrExcused, absent };
  }, [studentAttendance]);

  const gpaChartData = useMemo(
    () =>
      studentSummaries.slice(0, 6).map((sum) => {
        const ex = exams.find((e) => e.id === sum.exam_id);
        return {
          label: ex?.name_bn || 'পরীক্ষা',
          value: Number(Number(sum.gpa).toFixed(2)),
          hint: `Grade ${sum.grade_letter}`,
        };
      }),
    [studentSummaries, exams]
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
    <div className="space-y-6">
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

      {/* Guardian Multi-Child Quick Switcher */}
      {students.length > 1 && (
        <div className={`${erpCard} p-4 space-y-3`}>
          <div className="flex items-center gap-2 text-xs sm:text-[13px] font-bold text-[#172033]">
            <Users className="w-4 h-4 text-[#15803D]" />
            <span>আপনার যুক্তকৃত শিক্ষার্থীরা ({students.length} জন) — দেখার জন্য নির্বাচন করুন</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {students.map((st) => {
              const cls = classes.find((c) => c.id === st.current_class_id);
              const isActive = st.id === activeStudentId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStudentId(st.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all min-h-[56px] cursor-pointer ${
                    isActive
                      ? 'bg-[#F0FDF4] border-[#15803D] shadow-xs'
                      : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#172033] truncate">
                      {st.full_name_bn}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#15803D] shrink-0">
                      {st.student_code}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5 truncate">
                    {cls?.name_bn || 'শিক্ষার্থী'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Profile Identity Card */}
      <div className={`${erpCard} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative w-16 h-[72px] rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0">
            {resolveStorageUrl(activeStudent.photo_url) ? (
              <Image
                src={resolveStorageUrl(activeStudent.photo_url)!}
                alt={activeStudent.full_name_en}
                fill
                sizes="64px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs sm:text-[13px] font-bold text-[#15803D] tabular-nums">
                {activeStudent.student_code}
              </span>
              <StatusBadge tone={getSemanticTone(activeStudent.status)}>
                {activeStudent.status}
              </StatusBadge>
            </div>
            <div className="text-base sm:text-lg font-bold text-[#172033] truncate">
              {activeStudent.full_name_bn} ({activeStudent.full_name_en})
            </div>
            <div className="text-xs sm:text-[13px] text-[#64748B] truncate">
              মোবাইল: <span className="font-mono tabular-nums">{activeStudent.phone || '—'}</span> · রক্তের গ্রুপ:{' '}
              <span className="font-mono">{activeStudent.blood_group || '—'}</span>
            </div>
          </div>
        </div>
        <Link href="/student-portal/profile" className={erpBtnSecondary}>
          সম্পূর্ণ প্রোফাইল →
        </Link>
      </div>

      {/* Mobile-First Quick Action Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/student-portal/results"
          className="bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[82px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">ফলাফল ও মার্কশিট</div>
            <div className="text-[11px] text-[#64748B]">{studentSummaries.length}টি প্রকাশিত</div>
          </div>
        </Link>

        <Link
          href="/student-portal/attendance"
          className="bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[82px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">হাজিরা রেকর্ড</div>
            <div className="text-[11px] text-[#64748B]">{attendancePct}% উপস্থিতি</div>
          </div>
        </Link>

        <Link
          href="/student-portal/payments"
          className="bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[82px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">ফি ও পরিশোধ</div>
            <div className="text-[11px] text-[#64748B]">
              {unpaidInvoices.length > 0 ? `৳${totalDue.toLocaleString('en-US')} বকেয়া` : 'সব পরিশোধিত'}
            </div>
          </div>
        </Link>

        <Link
          href="/student-portal/notices"
          className="bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[82px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">বিজ্ঞপ্তি ও অ্যালার্ট</div>
            <div className="text-[11px] text-[#64748B]">
              {notifications.filter((n) => !n.is_read).length}টি নতুন বার্তা
            </div>
          </div>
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
          href="/student-portal/attendance"
          actionLabel="বিস্তারিত"
        />
        <StatCard
          label="প্রকাশিত ফলাফল"
          value={`${studentSummaries.length} টি`}
          sublabel="মার্কশিট ও ট্রান্সক্রিপ্ট প্রস্তুত"
          icon={Award}
          href="/student-portal/results"
          actionLabel="ফলাফল"
        />
        <StatCard
          label="বকেয়া ফি"
          value={`৳${totalDue.toLocaleString('en-US')}`}
          sublabel={`${unpaidInvoices.length} টি অপরিশোধিত চালান`}
          icon={Receipt}
          tone={unpaidInvoices.length > 0 ? 'warning' : 'green'}
          href="/student-portal/invoices"
          actionLabel="চালান"
        />
        <StatCard
          label="চলমান বাড়ির কাজ"
          value={`${studentHomeworks.length} টি`}
          sublabel="নির্ধারিত অ্যাসাইনমেন্ট"
          icon={BookMarked}
          href="/student-portal/homework"
          actionLabel="দেখুন"
        />
      </div>

      {/* Visual Attendance + GPA Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ErpDonutChart
          title="উপস্থিতি সারসংক্ষেপ"
          subtitle={`মোট ${studentAttendance.length} দিনের শ্রেণিকক্ষ উপস্থিতি`}
          centerValue={`${attendancePct}%`}
          centerLabel="উপস্থিত"
          segments={[
            { label: 'উপস্থিত', value: attendanceBreakdown.present, color: '#15803D' },
            { label: 'বিলম্ব / ছুটি', value: attendanceBreakdown.lateOrExcused, color: '#D97706' },
            { label: 'অনুপস্থিত', value: attendanceBreakdown.absent, color: '#DC2626' },
          ]}
          actions={
            <Link href="/student-portal/attendance" className={erpBtnSecondary}>
              হাজিরা দেখুন
            </Link>
          }
        />

        <SimpleBarChart
          title="পরীক্ষাভিত্তিক GPA প্রগতি"
          subtitle="প্রকাশিত পরীক্ষার অর্জিত GPA তুলনা (৫.০০ স্কেলে)"
          data={gpaChartData}
          barColor="#15803D"
          emptyText="এখনো কোনো প্রকাশিত পরীক্ষার ফলাফল যুক্ত হয়নি।"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Exam Results */}
        <SectionCard
          title="সাম্প্রতিক পরীক্ষার ফলাফল"
          subtitle="প্রকাশিত পরীক্ষাসমূহের GPA ও প্রিন্টযোগ্য মার্কশিট"
          actions={
            <Link href="/student-portal/results" className="text-xs sm:text-[13px] font-semibold text-[#15803D] hover:underline">
              সকল ফলাফল →
            </Link>
          }
        >
          {studentSummaries.length === 0 ? (
            <p className="text-xs sm:text-[13px] text-[#64748B] py-4 text-center">
              এখনো কোনো ফলাফল প্রকাশিত হয়নি।
            </p>
          ) : (
            <div className="space-y-2.5">
              {studentSummaries.slice(0, 4).map((sum) => {
                const ex = exams.find((e) => e.id === sum.exam_id);
                return (
                  <div
                    key={sum.id}
                    className={`${erpSubCard} p-3.5 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#172033] truncate">
                        {ex?.name_bn || 'পরীক্ষা'}
                      </div>
                      <div className="text-xs font-mono text-[#64748B] tabular-nums mt-0.5">
                        GPA {Number(sum.gpa).toFixed(2)} · Grade {sum.grade_letter}
                        {sum.merit_position ? ` · মেধাক্রম #${sum.merit_position}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMarksheetSummary(sum)}
                      className={erpBtnSecondary}
                    >
                      <Printer className="w-4 h-4 text-[#15803D]" />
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
            <Link href="/student-portal/invoices" className="text-xs sm:text-[13px] font-semibold text-[#15803D] hover:underline">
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
                    className={`${erpSubCard} p-3.5 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#172033] truncate">
                        {inv.title_bn}
                      </div>
                      <div className="text-xs font-mono text-[#64748B] tabular-nums mt-0.5">
                        {inv.invoice_no} · বকেয়া ৳{due.toLocaleString('en-US')}
                      </div>
                    </div>
                    <Link href="/student-portal/payments" className={erpBtnPrimary}>
                      <CreditCard className="w-4 h-4" />
                      <span>পরিশোধ</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`${erpSubCard} p-3.5 text-xs sm:text-[13px] text-[#15803D] font-medium`}>
              কোনো বকেয়া ফি চালান নেই। সকল বেতন পরিশোধিত।
            </div>
          )}

          {notices.length > 0 && (
            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div className="text-xs font-bold text-[#64748B]">সাম্প্রতিক বিজ্ঞপ্তি</div>
              {notices.slice(0, 2).map((n) => (
                <Link
                  key={n.id}
                  href="/student-portal/notices"
                  className="block p-3 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="text-[13px] font-semibold text-[#172033] truncate">
                    {n.title_bn}
                  </div>
                  <div className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                    {n.published_at?.split('T')[0]}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Teacher Feedback Notes & Unread Alerts for Guardians */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="শিক্ষকদের মন্তব্য (অভিভাবকদের জন্য)"
          subtitle="আপনার সন্তান সম্পর্কে শিক্ষকদের সরাসরি পরামর্শ ও আপডেট"
          actions={<MessageSquare className="w-4 h-4 text-[#15803D]" />}
        >
          {teacherNotes.length === 0 ? (
            <p className="text-xs sm:text-[13px] text-[#64748B] py-4 text-center">
              এই শিক্ষার্থীর জন্য এখনো কোনো শিক্ষক মন্তব্য নেই।
            </p>
          ) : (
            <div className="space-y-2.5">
              {teacherNotes.slice(0, 5).map((note) => (
                <div key={note.id} className={`${erpSubCard} p-3.5 space-y-1.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#15803D]">
                      {note.teacher?.name_bn || 'শিক্ষক'}
                    </span>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {note.created_at?.slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#172033] leading-relaxed">
                    {note.note_bn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="সাম্প্রতিক অ্যালার্ট ও নোটিফিকেশন"
          subtitle="অনুপস্থিতি, ফলাফল প্রকাশ, বাড়ির কাজ ও ফি রিমাইন্ডার"
          actions={
            <Link
              href="/student-portal/notices"
              className="text-xs sm:text-[13px] font-semibold text-[#15803D] hover:underline"
            >
              সব দেখুন →
            </Link>
          }
        >
          {notifications.length === 0 ? (
            <p className="text-xs sm:text-[13px] text-[#64748B] py-4 text-center">
              কোনো নতুন অ্যালার্ট নেই।
            </p>
          ) : (
            <div className="space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className={`${erpSubCard} p-3.5 flex items-start justify-between gap-3 ${
                    !n.is_read ? 'border-[#86EFAC] bg-[#F0FDF4]/60' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[13px] font-bold text-[#172033]">{n.title_bn}</div>
                    <p className="text-xs text-[#475569] line-clamp-2">{n.body}</p>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {n.created_at?.slice(0, 10)}
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => void handleMarkNotificationRead(n.id)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F0FDF4] text-[11px] font-semibold text-[#15803D] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>পঠিত</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
