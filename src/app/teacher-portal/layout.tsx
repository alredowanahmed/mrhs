'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardCheck,
  FileSpreadsheet,
  History,
  KeyRound,
  LayoutDashboard,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { PORTAL_ROLE_LABELS } from '@/lib/supabase/auth';
import { TeacherPortalProvider, useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import {
  ErpShell,
  type ErpBreadcrumbItem,
  type ErpNavGroup,
  type ErpNotificationItem,
} from '@/components/erp/ui/ErpShell';

function TeacherShellFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    session,
    schoolSettings,
    teacherProfile,
    accessibleExams,
    homeworks,
    notices,
    attendanceCorrections,
    toast,
    handleSignOut,
  } = useTeacherPortal();

  const openExamCount = useMemo(
    () =>
      accessibleExams.filter(
        (ex) => !ex.is_locked && !['approved', 'published', 'archived', 'withdrawn'].includes(ex.status)
      ).length,
    [accessibleExams]
  );

  const activeHwCount = useMemo(
    () => homeworks.filter((h) => h.status === 'published').length,
    [homeworks]
  );

  const navGroups: ErpNavGroup[] = useMemo(
    () => [
      {
        id: 'main',
        label: 'প্রধান',
        items: [
          { label: 'ড্যাশবোর্ড', href: '/teacher-portal', icon: LayoutDashboard, exact: true },
          { label: 'শিক্ষক প্রোফাইল', href: '/teacher-portal/profile', icon: User },
        ],
      },
      {
        id: 'teaching',
        label: 'পাঠদান ও শিক্ষার্থী',
        items: [
          { label: 'আমার শ্রেণি ও শাখা', href: '/teacher-portal/classes', icon: BookOpen },
          { label: 'নির্ধারিত বিষয়', href: '/teacher-portal/subjects', icon: FileSpreadsheet },
          { label: 'শিক্ষার্থী ডিরেক্টরি', href: '/teacher-portal/students', icon: Users },
          { label: 'ক্লাস রুটিন ও সিলেবাস', href: '/teacher-portal/routine', icon: Calendar },
        ],
      },
      {
        id: 'attendance',
        label: 'উপস্থিতি ব্যবস্থাপনা',
        items: [
          { label: 'দৈনিক উপস্থিতি', href: '/teacher-portal/attendance', icon: CalendarCheck },
          { label: 'উপস্থিতি ইতিহাস ও সংশোধন', href: '/teacher-portal/attendance-history', icon: History },
        ],
      },
      {
        id: 'exams',
        label: 'পরীক্ষা ও ফলাফল',
        items: [
          { label: 'নম্বর এন্ট্রি', href: '/teacher-portal/marks', icon: ClipboardCheck, badge: openExamCount },
          { label: 'ফলাফল সারসংক্ষেপ', href: '/teacher-portal/results', icon: Award },
        ],
      },
      {
        id: 'tasks',
        label: 'কার্যক্রম ও রিপোর্ট',
        items: [
          { label: 'বাড়ির কাজ', href: '/teacher-portal/homework', icon: BookMarked, badge: activeHwCount },
          { label: 'শ্রেণি রিপোর্ট', href: '/teacher-portal/reports', icon: BarChart3 },
          { label: 'শিক্ষার্থী পারফরম্যান্স', href: '/teacher-portal/performance', icon: TrendingUp },
        ],
      },
    ],
    [openExamCount, activeHwCount]
  );

  const breadcrumbs: ErpBreadcrumbItem[] = (() => {
    if (pathname === '/teacher-portal') {
      return [{ label: 'টিচার পোর্টাল' }, { label: 'ড্যাশবোর্ড ওভারভিউ' }];
    }
    for (const group of navGroups) {
      const matched = group.items.find(
        (item) => pathname === item.href || (item.href !== '/teacher-portal' && pathname.startsWith(`${item.href}/`))
      );
      if (matched) {
        return [
          { label: 'টিচার পোর্টাল', href: '/teacher-portal' },
          { label: group.label },
          { label: matched.label },
        ];
      }
    }
    return [{ label: 'টিচার পোর্টাল', href: '/teacher-portal' }, { label: 'মডিউল' }];
  })();

  const shellNotifications: ErpNotificationItem[] = useMemo(() => {
    const list: ErpNotificationItem[] = [];
    if (openExamCount > 0) {
      list.push({
        id: 'open-exams',
        title: `${openExamCount}টি পরীক্ষায় নম্বর এন্ট্রি চালু আছে`,
        description: 'নির্ধারিত সময়ের মধ্যে নম্বর সংরক্ষণ ও জমা দিন।',
        href: '/teacher-portal/marks',
        unread: true,
      });
    }
    const pendingCorrections = attendanceCorrections.filter((c) => c.approval_status === 'pending').length;
    if (pendingCorrections > 0) {
      list.push({
        id: 'pending-corr',
        title: `${pendingCorrections}টি উপস্থিতি সংশোধন অনুরোধ অপেক্ষমাণ`,
        description: 'অ্যাডমিন অনুমোদনের অবস্থা উপস্থিতি ইতিহাসে দেখুন।',
        href: '/teacher-portal/attendance-history',
        unread: true,
      });
    }
    notices.slice(0, 4).forEach((n) => {
      list.push({
        id: `notice-${n.id}`,
        title: n.title_bn,
        description: n.content_bn?.slice(0, 80),
        href: '/notices',
        unread: false,
      });
    });
    return list;
  }, [openExamCount, attendanceCorrections, notices]);

  const userName =
    teacherProfile?.name_bn ||
    (session?.user?.user_metadata?.full_name as string | undefined) ||
    session?.user?.email?.split('@')[0] ||
    'শিক্ষক';

  const mobileBottomNav = useMemo(
    () => [
      { label: 'ড্যাশবোর্ড', href: '/teacher-portal', icon: LayoutDashboard, exact: true },
      { label: 'হাজিরা', href: '/teacher-portal/attendance', icon: CalendarCheck },
      { label: 'নম্বর', href: '/teacher-portal/marks', icon: ClipboardCheck, badge: openExamCount },
      { label: 'শিক্ষার্থী', href: '/teacher-portal/students', icon: Users },
    ],
    [openExamCount]
  );

  const sidebarHighlight = useMemo(() => {
    if (openExamCount > 0) {
      return {
        title: `${openExamCount}টি পরীক্ষায় নম্বর বাকি`,
        subtitle: 'সহজে নম্বর এন্ট্রি ও অটো-সেভ চালু করতে ট্যাপ করুন।',
        href: '/teacher-portal/marks',
      };
    }
    return {
      title: 'আজকের হাজিরা ও পাঠদান',
      subtitle: 'দ্রুত দৈনিক উপস্থিতি গ্রহণ ও বাড়ির কাজ পরিচালনা করুন।',
      href: '/teacher-portal/attendance',
    };
  }, [openExamCount]);

  const mustChangePassword = Boolean(session?.user?.user_metadata?.must_change_password);
  const showPasswordBanner = mustChangePassword && pathname !== '/teacher-portal/profile';

  return (
    <ErpShell
      portalName="টিচার পোর্টাল"
      portalSubtitle="Faculty Workspace"
      schoolName={schoolSettings?.school_name_bn || 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}
      schoolLogoUrl={schoolSettings?.logo_url}
      eiin={schoolSettings?.eiin || '112380'}
      storageKey="mrhs_teacher_sidebar_collapsed"
      navGroups={navGroups}
      mobileBottomNav={mobileBottomNav}
      sidebarHighlight={sidebarHighlight}
      breadcrumbs={breadcrumbs}
      user={{
        name: userName,
        email: session?.user?.email,
        roleLabel: session ? PORTAL_ROLE_LABELS[session.role] : 'শিক্ষক',
      }}
      profileHref="/teacher-portal/profile"
      onSignOut={handleSignOut}
      notifications={shellNotifications}
      toastMessage={toast}
    >
      {showPasswordBanner && (
        <div className="mb-5 p-3.5 sm:p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-[#92400E]">
            <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
            <div>
              <div className="font-bold">আপনি অস্থায়ী পাসওয়ার্ড দিয়ে লগইন করেছেন</div>
              <p className="mt-0.5 leading-relaxed">
                নিরাপত্তার জন্য এখনই প্রোফাইলে গিয়ে নিজের পছন্দমতো নতুন পাসওয়ার্ড সেট করুন।
              </p>
            </div>
          </div>
          <Link
            href="/teacher-portal/profile#change-password"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>পাসওয়ার্ড পরিবর্তন করুন</span>
          </Link>
        </div>
      )}
      {children}
    </ErpShell>
  );
}

export default function TeacherPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <TeacherPortalProvider>
      <TeacherShellFrame>{children}</TeacherShellFrame>
    </TeacherPortalProvider>
  );
}
