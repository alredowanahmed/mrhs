'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  MessageSquarePlus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { TeacherGuardianNoteModal } from '@/components/erp/TeacherGuardianNoteModal';
import {
  ErpDonutChart,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

function getBanglaGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'শুভ সকাল';
  if (hr < 17) return 'শুভ দুপুর';
  return 'শুভ সন্ধ্যা';
}

const EXAM_STATUS_BN: Record<string, string> = {
  draft: 'খসড়া (Draft)',
  scheduled: 'নির্ধারিত',
  marks_entry: 'নম্বর এন্ট্রি চলছে',
  submitted_for_approval: 'জমা সম্পন্ন',
  approved: 'অনুমোদিত',
  published: 'প্রকাশিত',
  reopened: 'পুনরায় খোলা',
};

export default function TeacherOverviewPage() {
  const {
    teacherProfile,
    assignments,
    sessions,
    classes,
    sections,
    subjects,
    enrollments,
    students,
    accessibleExams,
    attendanceRecords,
    homeworks,
    notices,
    reloadTeacherData,
    showToast,
  } = useTeacherPortal();

  const [showNoteModal, setShowNoteModal] = useState(false);

  const currentSession = useMemo(
    () => sessions.find((s) => s.is_current) || sessions[0] || null,
    [sessions]
  );

  const uniqueClassesCount = useMemo(
    () => new Set(assignments.map((a) => a.class_id)).size,
    [assignments]
  );

  const assignedStudentCount = useMemo(() => {
    const classIds = new Set(assignments.map((a) => a.class_id));
    if (classIds.size === 0) return 0;
    const studentIds = new Set(
      enrollments
        .filter((e) => (!currentSession || e.session_id === currentSession.id) && classIds.has(e.class_id))
        .map((e) => e.student_id)
    );
    return studentIds.size;
  }, [assignments, enrollments, currentSession]);

  const openExams = useMemo(
    () =>
      accessibleExams.filter(
        (ex) => !ex.is_locked && !['approved', 'published', 'archived', 'withdrawn'].includes(ex.status)
      ),
    [accessibleExams]
  );

  const completedExamsCount = Math.max(0, accessibleExams.length - openExams.length);
  const examProgressPct =
    accessibleExams.length > 0
      ? Math.round((completedExamsCount / accessibleExams.length) * 100)
      : 100;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayMarkedCount = useMemo(
    () => attendanceRecords.filter((r) => r.attendance_date === todayStr).length,
    [attendanceRecords, todayStr]
  );

  const greeting = getBanglaGreeting();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${teacherProfile?.name_bn || 'সম্মানিত শিক্ষক'}`}
        description={`${teacherProfile?.designation_bn || 'শিক্ষক'} · সেশন ${currentSession?.name || 'চলমান'} · দৈনিক পাঠদান, উপস্থিতি ও নম্বর এন্ট্রির সহজ প্যানেল`}
        actions={
          <>
            <button
              type="button"
              onClick={reloadTeacherData}
              className={erpBtnSecondary}
            >
              <RefreshCw className="w-4 h-4" />
              <span>রিফ্রেশ</span>
            </button>
            <Link href="/teacher-portal/attendance" className={erpBtnSecondary}>
              <CalendarCheck className="w-4 h-4 text-[#15803D]" />
              <span>আজকের হাজিরা নিন</span>
            </Link>
            <Link href="/teacher-portal/marks" className={erpBtnPrimary}>
              <ClipboardCheck className="w-4 h-4" />
              <span>নম্বর এন্ট্রি করুন</span>
            </Link>
          </>
        }
      />

      {/* Mobile-First Quick Action Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/teacher-portal/attendance"
          className="group bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[84px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">আজকের হাজিরা</div>
            <div className="text-[11px] text-[#64748B]">অনুপস্থিত হলে অটো অ্যালার্ট</div>
          </div>
        </Link>

        <Link
          href="/teacher-portal/marks"
          className="group bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[84px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">নম্বর এন্ট্রি</div>
            <div className="text-[11px] text-[#64748B]">{openExams.length}টি পরীক্ষা বাকি</div>
          </div>
        </Link>

        <Link
          href="/teacher-portal/homework"
          className="group bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[84px] flex flex-col justify-between gap-2 transition-all shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">বাড়ির কাজ দিন</div>
            <div className="text-[11px] text-[#64748B]">শিক্ষার্থীদের তাৎক্ষণিক নোটিশ</div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setShowNoteModal(true)}
          className="group text-left bg-white border border-[#E2E8F0] hover:border-[#15803D] hover:bg-[#F0FDF4] rounded-2xl p-4 min-h-[84px] flex flex-col justify-between gap-2 transition-all shadow-xs cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <MessageSquarePlus className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13px] sm:text-sm font-bold text-[#172033]">অভিভাবক নোট</div>
            <div className="text-[11px] text-[#64748B]">মন্তব্য ও SMS অ্যালার্ট</div>
          </div>
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="নির্ধারিত শ্রেণি ও বিষয়"
          value={assignments.length}
          sublabel={`${uniqueClassesCount}টি শ্রেণিতে পাঠদান`}
          icon={BookOpen}
          tone="green"
          href="/teacher-portal/classes"
          actionLabel="দেখুন"
        />
        <StatCard
          label="মোট শিক্ষার্থী"
          value={assignedStudentCount}
          sublabel={currentSession ? `সেশন ${currentSession.name}` : 'চলমান সেশন'}
          icon={Users}
          href="/teacher-portal/students"
          actionLabel="তালিকা"
        />
        <StatCard
          label="চলমান নম্বর এন্ট্রি"
          value={openExams.length}
          sublabel={`মোট নির্ধারিত ${accessibleExams.length}টি পরীক্ষা`}
          icon={Award}
          tone={openExams.length > 0 ? 'warning' : 'green'}
          href="/teacher-portal/marks"
          actionLabel="এন্ট্রি"
        />
        <StatCard
          label="আজকের উপস্থিতি রেকর্ড"
          value={todayMarkedCount}
          sublabel={`সক্রিয় বাড়ির কাজ ${homeworks.filter((h) => h.status === 'published').length}টি`}
          icon={CalendarCheck}
          tone={todayMarkedCount > 0 ? 'green' : 'neutral'}
          href="/teacher-portal/attendance"
          actionLabel="হাজিরা"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Exam Marks Queue */}
          <SectionCard
            title="পরীক্ষার নম্বর এন্ট্রি তালিকা"
            subtitle="কোন পরীক্ষায় নম্বর এন্ট্রি করতে হবে নিচে থেকে সরাসরি খুলুন"
            actions={
              <Link href="/teacher-portal/marks" className={erpBtnPrimary}>
                নম্বর এন্ট্রি পেজ
              </Link>
            }
          >
            {accessibleExams.length === 0 ? (
              <div className="py-8 text-center text-xs sm:text-[13px] text-[#64748B]">
                এই মুহূর্তে কোনো পরীক্ষার নম্বর এন্ট্রির দায়িত্ব নির্ধারিত নেই।
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
                {accessibleExams.slice(0, 6).map((ex) => {
                  const cls = classes.find((c) => c.id === ex.class_id);
                  const ses = sessions.find((s) => s.id === ex.session_id);
                  const isOpen =
                    !ex.is_locked &&
                    !['approved', 'published', 'archived', 'withdrawn'].includes(ex.status);
                  return (
                    <div
                      key={ex.id}
                      className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#172033]">
                            {ex.name_bn}
                          </span>
                          <StatusBadge tone={getSemanticTone(ex.status)}>
                            {EXAM_STATUS_BN[ex.status] || ex.status}
                          </StatusBadge>
                        </div>
                        <div className="text-xs sm:text-[13px] text-[#64748B] tabular-nums">
                          {cls?.name_bn || '—'} · সেশন {ses?.name || '—'}
                          {ex.marks_deadline
                            ? ` · শেষ তারিখ: ${ex.marks_deadline.split('T')[0]}`
                            : ''}
                        </div>
                      </div>
                      <Link
                        href="/teacher-portal/marks"
                        className={isOpen ? erpBtnPrimary : erpBtnSecondary}
                      >
                        <span>{isOpen ? 'নম্বর লিখুন' : 'বিস্তারিত দেখুন'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* Assigned Classes & Subjects — Mobile Cards + Desktop Table */}
          <SectionCard
            title="আমার নির্ধারিত শ্রেণি ও পাঠ্যবিষয়"
            subtitle="আপনাকে যে সকল শ্রেণি ও বিষয়ে পাঠদানের দায়িত্ব দেওয়া হয়েছে"
            actions={
              <Link href="/teacher-portal/classes" className={erpBtnSecondary}>
                সব শ্রেণি দেখুন
              </Link>
            }
          >
            {assignments.length === 0 ? (
              <div className="py-8 text-center text-xs sm:text-[13px] text-[#64748B]">
                আপনার জন্য এখনো কোনো শ্রেণি-বিষয় অ্যাসাইনমেন্ট যুক্ত হয়নি।
              </div>
            ) : (
              <>
                {/* Mobile Friendly Card List */}
                <div className="md:hidden space-y-2.5">
                  {assignments.slice(0, 6).map((a) => {
                    const cls = classes.find((c) => c.id === a.class_id);
                    const sec = sections.find((s) => s.id === a.section_id);
                    const sub = subjects.find((s) => s.id === a.subject_id);
                    const ses = sessions.find((s) => s.id === a.session_id);
                    return (
                      <div key={a.id} className={`${erpSubCard} p-3.5 space-y-1.5`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#172033]">
                            {cls?.name_bn || 'শ্রেণি'}
                            {sec ? ` (${sec.name_bn})` : ''}
                          </span>
                          <StatusBadge tone={a.is_class_teacher ? 'success' : 'neutral'}>
                            {a.is_class_teacher ? 'শ্রেণি শিক্ষক' : 'বিষয় শিক্ষক'}
                          </StatusBadge>
                        </div>
                        <div className="text-xs sm:text-[13px] text-[#475569]">
                          বিষয়: <strong className="text-[#172033]">{sub?.name_bn || '—'}</strong>{' '}
                          <span className="font-mono text-[#64748B]">({sub?.code})</span> · সেশন{' '}
                          <span className="font-mono">{ses?.name || '—'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className={`hidden md:block ${erpTableWrap}`}>
                  <table className={erpTable}>
                    <thead className={erpThead}>
                      <tr>
                        <th className={erpTh}>শ্রেণি ও শাখা</th>
                        <th className={erpTh}>পাঠ্যবিষয়</th>
                        <th className={erpTh}>সেশন</th>
                        <th className={erpTh}>দায়িত্ব</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.slice(0, 6).map((a) => {
                        const cls = classes.find((c) => c.id === a.class_id);
                        const sec = sections.find((s) => s.id === a.section_id);
                        const sub = subjects.find((s) => s.id === a.subject_id);
                        const ses = sessions.find((s) => s.id === a.session_id);
                        return (
                          <tr key={a.id} className={erpTr}>
                            <td className={`${erpTd} font-semibold`}>
                              {cls?.name_bn || 'শ্রেণি'}
                              {sec ? ` (${sec.name_bn})` : ''}
                            </td>
                            <td className={erpTd}>
                              <span className="font-medium text-[#172033]">
                                {sub?.name_bn || 'বিষয়'}
                              </span>{' '}
                              <span className="text-xs font-mono text-[#64748B]">
                                ({sub?.code})
                              </span>
                            </td>
                            <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                              {ses?.name || '—'}
                            </td>
                            <td className={erpTd}>
                              <StatusBadge tone={a.is_class_teacher ? 'success' : 'neutral'}>
                                {a.is_class_teacher ? 'শ্রেণি শিক্ষক' : 'বিষয় শিক্ষক'}
                              </StatusBadge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </SectionCard>
        </div>

        {/* Right Column: Progress Ring + Senior-Friendly Steps + Quick Links + Notices */}
        <div className="space-y-5">
          {accessibleExams.length > 0 && (
            <ErpDonutChart
              title="নম্বর জমার অগ্রগতি"
              subtitle="নির্ধারিত পরীক্ষার অবস্থা"
              centerValue={`${examProgressPct}%`}
              centerLabel="সম্পন্ন"
              segments={[
                { label: 'সম্পন্ন / লক', value: completedExamsCount, color: '#15803D' },
                { label: 'নম্বর এন্ট্রি বাকি', value: openExams.length, color: '#D97706' },
              ]}
            />
          )}

          <SectionCard
            title="সহজ ৩ ধাপে দৈনিক কাজ"
            subtitle="শিক্ষকদের দ্রুত ব্যবহারের জন্য নির্দেশিকা"
          >
            <div className="space-y-2.5 text-xs sm:text-[13px] text-[#475569]">
              <div className={`${erpSubCard} p-3 flex items-start gap-2.5`}>
                <span className="w-6 h-6 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  ১
                </span>
                <div>
                  <div className="font-semibold text-[#172033]">ক্লাসে গিয়ে হাজিরা নিন</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    সবার নাম স্বয়ংক্রিয়ভাবে উপস্থিত থাকে—শুধু অনুপস্থিত ছাত্রের বাটনে ট্যাপ করুন।
                  </div>
                </div>
              </div>
              <div className={`${erpSubCard} p-3 flex items-start gap-2.5`}>
                <span className="w-6 h-6 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  ২
                </span>
                <div>
                  <div className="font-semibold text-[#172033]">মোবাইলেই নম্বর এন্ট্রি</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    নম্বর লিখলেই মোট নম্বর নিজে থেকে যোগ হবে এবং খসড়া নিজেই সেভ হয়ে যাবে।
                  </div>
                </div>
              </div>
              <div className={`${erpSubCard} p-3 flex items-start gap-2.5`}>
                <span className="w-6 h-6 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  ৩
                </span>
                <div>
                  <div className="font-semibold text-[#172033]">সব ঠিক থাকলে চূড়ান্ত জমা দিন</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    চূড়ান্ত জমা দিলে প্রধান শিক্ষক ফলাফল অনুমোদন করে প্রকাশ করতে পারবেন।
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="দ্রুত কার্যক্রম" subtitle="এক ট্যাপেই প্রয়োজনীয় পাতা">
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/teacher-portal/attendance"
                className="flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#172033]">
                  <CalendarCheck className="w-4 h-4 text-[#15803D]" />
                  <span>দৈনিক উপস্থিতি গ্রহণ</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64748B]" />
              </Link>
              <Link
                href="/teacher-portal/marks"
                className="flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#172033]">
                  <ClipboardCheck className="w-4 h-4 text-[#15803D]" />
                  <span>পরীক্ষার নম্বর এন্ট্রি ও CSV</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64748B]" />
              </Link>
              <Link
                href="/teacher-portal/homework"
                className="flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#172033]">
                  <BookMarked className="w-4 h-4 text-[#15803D]" />
                  <span>নতুন বাড়ির কাজ প্রকাশ</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64748B]" />
              </Link>
              <Link
                href="/teacher-portal/performance"
                className="flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#172033]">
                  <Clock className="w-4 h-4 text-[#15803D]" />
                  <span>শিক্ষার্থী পারফরম্যান্স</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64748B]" />
              </Link>
            </div>
          </SectionCard>

          <SectionCard title="সাম্প্রতিক নোটিশ" subtitle="বিদ্যালয়ের বিজ্ঞপ্তি">
            {notices.length === 0 ? (
              <p className="text-xs sm:text-[13px] text-[#64748B]">কোনো প্রকাশিত নোটিশ নেই।</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {notices.slice(0, 4).map((n) => (
                  <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-2.5">
                      <Bell className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#172033] line-clamp-2">
                          {n.title_bn}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
                          {n.published_at ? n.published_at.split('T')[0] : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {showNoteModal && (
        <TeacherGuardianNoteModal
          students={students}
          onClose={() => setShowNoteModal(false)}
          onSuccess={(msg) => showToast(msg)}
        />
      )}
    </div>
  );
}
