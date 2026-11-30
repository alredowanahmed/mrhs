'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Award,
  Bell,
  BookMarked,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import {
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function TeacherOverviewPage() {
  const {
    teacherProfile,
    assignments,
    sessions,
    classes,
    sections,
    subjects,
    enrollments,
    accessibleExams,
    attendanceRecords,
    homeworks,
    notices,
    reloadTeacherData,
  } = useTeacherPortal();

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

  const todayStr = new Date().toISOString().split('T')[0];
  const todayMarkedCount = useMemo(
    () => attendanceRecords.filter((r) => r.attendance_date === todayStr).length,
    [attendanceRecords, todayStr]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`স্বাগতম, ${teacherProfile?.name_bn || 'সম্মানিত শিক্ষক'}`}
        description={`${teacherProfile?.designation_bn || 'শিক্ষক'} · সেশন ${currentSession?.name || 'চলমান'} · দৈনিক পাঠদান, উপস্থিতি ও নম্বর এন্ট্রির সারসংক্ষেপ`}
        actions={
          <>
            <button
              type="button"
              onClick={reloadTeacherData}
              className={erpBtnSecondary}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>রিফ্রেশ</span>
            </button>
            <Link href="/teacher-portal/attendance" className={erpBtnSecondary}>
              <CalendarCheck className="w-3.5 h-3.5 text-[#15803D]" />
              <span>হাজিরা নিন</span>
            </Link>
            <Link href="/teacher-portal/marks" className={erpBtnPrimary}>
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>নম্বর এন্ট্রি</span>
            </Link>
          </>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="নির্ধারিত শ্রেণি ও বিষয়"
          value={assignments.length}
          sublabel={`${uniqueClassesCount}টি শ্রেণিতে পাঠদান`}
          icon={BookOpen}
          tone="green"
        />
        <StatCard
          label="মোট শিক্ষার্থী"
          value={assignedStudentCount}
          sublabel={currentSession ? `সেশন ${currentSession.name}` : 'চলমান সেশন'}
          icon={Users}
        />
        <StatCard
          label="চলমান পরীক্ষা (নম্বর এন্ট্রি)"
          value={openExams.length}
          sublabel={`মোট নির্ধারিত ${accessibleExams.length}টি পরীক্ষা`}
          icon={Award}
          tone={openExams.length > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          label="আজকের উপস্থিতি রেকর্ড"
          value={todayMarkedCount}
          sublabel={`সক্রিয় বাড়ির কাজ ${homeworks.filter((h) => h.status === 'published').length}টি`}
          icon={CalendarCheck}
          tone={todayMarkedCount > 0 ? 'green' : 'neutral'}
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <SectionCard
            title="আমার নির্ধারিত শ্রেণি ও পাঠ্যবিষয়"
            subtitle="অ্যাডমিন কর্তৃক নির্ধারিত শ্রেণি-বিষয় তালিকা"
            actions={
              <Link href="/teacher-portal/classes" className={erpBtnSecondary}>
                সব শ্রেণি দেখুন
              </Link>
            }
          >
            {assignments.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B]">
                আপনার জন্য এখনো কোনো শ্রেণি-বিষয় অ্যাসাইনমেন্ট যুক্ত হয়নি।
              </div>
            ) : (
              <div className={erpTableWrap}>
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
                            <span className="font-medium text-[#172033]">{sub?.name_bn || 'বিষয়'}</span>{' '}
                            <span className="text-[11px] font-mono text-[#64748B]">({sub?.code})</span>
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
            )}
          </SectionCard>

          <SectionCard
            title="পরীক্ষার নম্বর এন্ট্রি তালিকা"
            subtitle="আপনার নির্ধারিত চলমান ও সম্পন্ন পরীক্ষাসমূহ"
            actions={
              <Link href="/teacher-portal/marks" className={erpBtnSecondary}>
                নম্বর এন্ট্রিতে যান
              </Link>
            }
          >
            {accessibleExams.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                এই মুহূর্তে কোনো পরীক্ষার নম্বর এন্ট্রির দায়িত্ব নির্ধারিত নেই।
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {accessibleExams.slice(0, 5).map((ex) => {
                  const cls = classes.find((c) => c.id === ex.class_id);
                  const ses = sessions.find((s) => s.id === ex.session_id);
                  return (
                    <div
                      key={ex.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#172033]">{ex.name_bn}</div>
                        <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                          {cls?.name_bn || '—'} · সেশন {ses?.name || '—'}
                          {ex.marks_deadline ? ` · শেষ তারিখ: ${ex.marks_deadline.split('T')[0]}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge tone={getSemanticTone(ex.status)}>{ex.status}</StatusBadge>
                        <Link href="/teacher-portal/marks" className={erpBtnSecondary}>
                          খুলুন
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Right Column: Quick Tasks + Notices */}
        <div className="space-y-5">
          <SectionCard title="দ্রুত কার্যক্রম" subtitle="এক ক্লিকে প্রয়োজনীয় মডিউল">
            <div className="grid grid-cols-1 gap-2">
              <Link
                href="/teacher-portal/attendance"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <CalendarCheck className="w-4 h-4 text-[#15803D]" />
                  <span>দৈনিক উপস্থিতি গ্রহণ</span>
                </span>
                <span className="text-[11px] text-[#64748B]">→</span>
              </Link>
              <Link
                href="/teacher-portal/marks"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <ClipboardCheck className="w-4 h-4 text-[#15803D]" />
                  <span>পরীক্ষার নম্বর এন্ট্রি ও CSV</span>
                </span>
                <span className="text-[11px] text-[#64748B]">→</span>
              </Link>
              <Link
                href="/teacher-portal/homework"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <BookMarked className="w-4 h-4 text-[#15803D]" />
                  <span>নতুন বাড়ির কাজ প্রকাশ</span>
                </span>
                <span className="text-[11px] text-[#64748B]">→</span>
              </Link>
              <Link
                href="/teacher-portal/performance"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                  <Clock className="w-4 h-4 text-[#15803D]" />
                  <span>শিক্ষার্থী পারফরম্যান্স</span>
                </span>
                <span className="text-[11px] text-[#64748B]">→</span>
              </Link>
            </div>
          </SectionCard>

          <SectionCard title="সাম্প্রতিক নোটিশ" subtitle="প্রাতিষ্ঠানিক বিজ্ঞপ্তি">
            {notices.length === 0 ? (
              <p className="text-xs text-[#64748B]">কোনো প্রকাশিত নোটিশ নেই।</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {notices.slice(0, 4).map((n) => (
                  <div key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-2">
                      <Bell className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#172033] line-clamp-2">
                          {n.title_bn}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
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
    </div>
  );
}
