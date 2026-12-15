'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import {
  Award,
  Bell,
  BookMarked,
  Calendar,
  CalendarCheck2,
  CreditCard,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  History,
  LayoutDashboard,
  Printer,
  Receipt,
  ScanLine,
  User,
} from 'lucide-react';
import { PORTAL_ROLE_LABELS } from '@/lib/supabase/auth';
import { StudentPortalProvider, useStudentPortal } from '@/components/erp/StudentPortalContext';
import { ErpShell, type ErpBreadcrumbItem, type ErpNavGroup, type ErpNotificationItem } from '@/components/erp/ui/ErpShell';
import { erpBtnSecondary, erpSelect } from '@/components/erp/ui/erp-styles';

function StudentShellFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    session,
    schoolSettings,
    students,
    activeStudentId,
    setActiveStudentId,
    activeStudent,
    studentInvoices,
    notifications,
    notices,
    setShowQrScanner,
    toast,
    handleSignOut,
  } = useStudentPortal();

  const unpaidInvoicesCount = useMemo(
    () => studentInvoices.filter((i) => i.status !== 'paid' && i.status !== 'cancelled').length,
    [studentInvoices]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const navGroups: ErpNavGroup[] = useMemo(
    () => [
      {
        id: 'main',
        label: 'প্রধান',
        items: [
          { label: 'ড্যাশবোর্ড', href: '/student-portal', icon: LayoutDashboard, exact: true },
          { label: 'প্রোফাইল ও ডিজিটাল আইডি', href: '/student-portal/profile', icon: User },
        ],
      },
      {
        id: 'academic',
        label: 'একাডেমিক ও পরীক্ষা',
        items: [
          { label: 'পরীক্ষার ফলাফল', href: '/student-portal/results', icon: Award },
          { label: 'পরীক্ষার ইতিহাস', href: '/student-portal/exam-history', icon: History },
          { label: 'মার্কশিট ও ট্রান্সক্রিপ্ট', href: '/student-portal/marksheet', icon: FileSpreadsheet },
          { label: 'ক্লাস রুটিন ও সিলেবাস', href: '/student-portal/routine', icon: Calendar },
          { label: 'বাড়ির কাজ', href: '/student-portal/homework', icon: BookMarked },
        ],
      },
      {
        id: 'financial',
        label: 'বেতন ও পেমেন্ট',
        items: [
          { label: 'ফি চালান (Invoices)', href: '/student-portal/invoices', icon: Receipt, badge: unpaidInvoicesCount },
          { label: 'অনলাইন পেমেন্ট', href: '/student-portal/payments', icon: CreditCard },
          { label: 'পেমেন্ট ইতিহাস', href: '/student-portal/payment-history', icon: GraduationCap },
          { label: 'ডিজিটাল রসিদ', href: '/student-portal/receipts', icon: Printer },
        ],
      },
      {
        id: 'activity',
        label: 'কার্যক্রম ও নথি',
        items: [
          { label: 'উপস্থিতি ও হাজিরা', href: '/student-portal/attendance', icon: CalendarCheck2 },
          { label: 'বিজ্ঞপ্তি ও আপডেট', href: '/student-portal/notices', icon: Bell, badge: unreadNotifCount },
          { label: 'ডকুমেন্ট ও সনদ', href: '/student-portal/documents', icon: FolderOpen },
        ],
      },
    ],
    [unpaidInvoicesCount, unreadNotifCount]
  );

  const breadcrumbs: ErpBreadcrumbItem[] = (() => {
    if (pathname === '/student-portal') {
      return [{ label: 'শিক্ষার্থী ও অভিভাবক পোর্টাল' }, { label: 'ড্যাশবোর্ড ওভারভিউ' }];
    }
    for (const group of navGroups) {
      const matched = group.items.find(
        (item) => pathname === item.href || (item.href !== '/student-portal' && pathname.startsWith(`${item.href}/`))
      );
      if (matched) {
        return [
          { label: 'শিক্ষার্থী পোর্টাল', href: '/student-portal' },
          { label: group.label },
          { label: matched.label },
        ];
      }
    }
    return [{ label: 'শিক্ষার্থী পোর্টাল', href: '/student-portal' }, { label: 'মডিউল' }];
  })();

  const shellNotifications: ErpNotificationItem[] = useMemo(() => {
    const list: ErpNotificationItem[] = [];
    if (unpaidInvoicesCount > 0) {
      list.push({
        id: 'unpaid-inv',
        title: `${unpaidInvoicesCount}টি বকেয়া ফি চালান রয়েছে`,
        description: 'ফি চালান পাতায় গিয়ে অনলাইন পেমেন্ট সম্পন্ন করুন।',
        href: '/student-portal/invoices',
        unread: true,
      });
    }
    notifications.slice(0, 4).forEach((n) => {
      list.push({
        id: n.id,
        title: n.title_bn,
        description: n.body,
        href: '/student-portal/notices',
        unread: !n.is_read,
      });
    });
    notices.slice(0, 3).forEach((n) => {
      list.push({
        id: `notice-${n.id}`,
        title: n.title_bn,
        description: n.content_bn?.slice(0, 80),
        href: '/student-portal/notices',
        unread: false,
      });
    });
    return list;
  }, [unpaidInvoicesCount, notifications, notices]);

  const userName =
    activeStudent?.full_name_bn ||
    (session?.user?.user_metadata?.full_name as string | undefined) ||
    session?.user?.email?.split('@')[0] ||
    'শিক্ষার্থী';

  const mobileBottomNav = useMemo(
    () => [
      { label: 'ড্যাশবোর্ড', href: '/student-portal', icon: LayoutDashboard, exact: true },
      { label: 'ফলাফল', href: '/student-portal/results', icon: Award },
      { label: 'বেতন/ফি', href: '/student-portal/invoices', icon: Receipt, badge: unpaidInvoicesCount },
      { label: 'নোটিশ', href: '/student-portal/notices', icon: Bell, badge: unreadNotifCount },
    ],
    [unpaidInvoicesCount, unreadNotifCount]
  );

  const sidebarHighlight = useMemo(() => {
    if (unpaidInvoicesCount > 0) {
      return {
        title: `${unpaidInvoicesCount}টি বকেয়া ফি চালান`,
        subtitle: 'সহজে অনলাইন পেমেন্ট বা রসিদ দেখতে ট্যাপ করুন।',
        href: '/student-portal/invoices',
      };
    }
    return {
      title: 'সকল বেতন পরিশোধিত',
      subtitle: 'ফলাফল, রুটিন এবং ডিজিটাল আইডি কার্ড সবসময় প্রস্তুত।',
      href: '/student-portal/results',
    };
  }, [unpaidInvoicesCount]);

  return (
    <ErpShell
      portalName="শিক্ষার্থী পোর্টাল"
      portalSubtitle="Student & Guardian"
      schoolName={schoolSettings?.school_name_bn || 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}
      schoolLogoUrl={schoolSettings?.logo_url}
      eiin={schoolSettings?.eiin || '112380'}
      storageKey="mrhs_student_sidebar_collapsed"
      navGroups={navGroups}
      mobileBottomNav={mobileBottomNav}
      sidebarHighlight={sidebarHighlight}
      breadcrumbs={breadcrumbs}
      user={{
        name: userName,
        email: session?.user?.email,
        roleLabel: session ? PORTAL_ROLE_LABELS[session.role] : 'শিক্ষার্থী',
      }}
      profileHref="/student-portal/profile"
      onSignOut={handleSignOut}
      notifications={shellNotifications}
      toastMessage={toast}
      headerExtra={
        <div className="flex items-center gap-2">
          {students.length > 1 && (
            <select
              value={activeStudentId}
              onChange={(e) => setActiveStudentId(e.target.value)}
              aria-label="শিক্ষার্থী নির্বাচন করুন"
              className={`${erpSelect} max-w-[140px] sm:max-w-[170px] text-xs py-1.5 min-h-[40px]`}
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name_bn} ({st.student_code})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowQrScanner(true)}
            className={`${erpBtnSecondary} min-h-[40px] px-3 py-1.5`}
          >
            <ScanLine className="w-4 h-4 text-[#15803D]" />
            <span className="hidden sm:inline">QR স্ক্যানার</span>
          </button>
        </div>
      }
    >
      {children}
    </ErpShell>
  );
}

export default function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudentPortalProvider>
      <StudentShellFrame>{children}</StudentShellFrame>
    </StudentPortalProvider>
  );
}
