'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck2,
  CheckSquare,
  ClipboardEdit,
  CreditCard,
  FileBadge2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Hash,
  History,
  Image as ImageIcon,
  Landmark,
  Layers,
  LayoutDashboard,
  Link2,
  Newspaper,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
} from 'lucide-react';
import { AdminPortalProvider, useAdminPortal } from '@/components/erp/AdminPortalContext';
import {
  ErpShell,
  type ErpBreadcrumbItem,
  type ErpNavGroup,
  type ErpNotificationItem,
} from '@/components/erp/ui/ErpShell';
import { CMS_ROLE_LABELS } from '@/lib/supabase/auth';
import { resolveStorageUrl } from '@/lib/supabase/storage';

function AdminShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    cmsSession,
    loading,
    toastMessage,
    loadAllDashboardData,
    handleSignOut,
    schoolSettingsForm,
    erpOverview,
    admissions,
    inquiries,
  } = useAdminPortal();

  const pendingAdmissionsCount = useMemo(
    () =>
      admissions.filter((a) => a.status === 'submitted' || a.status === 'under_review').length,
    [admissions]
  );

  const unreadInquiriesCount = useMemo(
    () => inquiries.filter((m) => m.status === 'unread').length,
    [inquiries]
  );

  const navGroups: ErpNavGroup[] = useMemo(
    () => [
      {
        id: 'main',
        label: 'প্রধান',
        items: [
          {
            label: 'ড্যাশবোর্ড',
            href: '/admin/dashboard',
            icon: LayoutDashboard,
            exact: true,
          },
          {
            label: 'অনলাইন ভর্তি আবেদন',
            href: '/admin/dashboard/admissions',
            icon: UserPlus,
            badge: pendingAdmissionsCount,
          },
        ],
      },
      {
        id: 'academic',
        label: 'একাডেমিক ব্যবস্থাপনা',
        items: [
          { label: 'শিক্ষার্থী ডিরেক্টরি', href: '/admin/dashboard/students', icon: Users },
          { label: 'শ্রেণি ও শাখা', href: '/admin/dashboard/classes', icon: Layers },
          { label: 'শিক্ষাবর্ষ (Sessions)', href: '/admin/dashboard/sessions', icon: Calendar },
          { label: 'বিষয়সমূহ (Subjects)', href: '/admin/dashboard/subjects', icon: BookOpen },
          { label: 'রোল ও প্রমোশন', href: '/admin/dashboard/enrollments', icon: Hash },
        ],
      },
      {
        id: 'examination',
        label: 'পরীক্ষা ও ফলাফল',
        items: [
          { label: 'পরীক্ষা ব্যবস্থাপনা', href: '/admin/dashboard/exams', icon: FileSpreadsheet },
          { label: 'নম্বর এন্ট্রি', href: '/admin/dashboard/marks', icon: ClipboardEdit },
          { label: 'ফলাফল অনুমোদন', href: '/admin/dashboard/result-approval', icon: CheckSquare },
          { label: 'প্রকাশিত ফলাফল', href: '/admin/dashboard/published-results', icon: GraduationCap },
          { label: 'মেধাতালিকা (Merit)', href: '/admin/dashboard/merit-lists', icon: Award },
          { label: 'গ্রেডিং নীতিমালা', href: '/admin/dashboard/grading', icon: SlidersHorizontal },
        ],
      },
      {
        id: 'operations',
        label: 'দৈনন্দিন ও অর্থ',
        items: [
          {
            label: 'উপস্থিতি ও সংশোধন',
            href: '/admin/dashboard/attendance',
            icon: CalendarCheck2,
            badge: erpOverview.pendingCorrectionsCount,
          },
          { label: 'ফি কাঠামো', href: '/admin/dashboard/fee-structures', icon: Landmark },
          { label: 'ফি চালান (Invoices)', href: '/admin/dashboard/invoices', icon: Receipt },
          { label: 'পেমেন্ট তালিকা', href: '/admin/dashboard/payments', icon: CreditCard },
          { label: 'রিফান্ড ব্যবস্থাপনা', href: '/admin/dashboard/refunds', icon: RotateCcw },
        ],
      },
      {
        id: 'people',
        label: 'জনবল ও ব্যবহারকারী',
        items: [
          { label: 'শিক্ষক ও দায়িত্ব বণ্টন', href: '/admin/dashboard/teachers', icon: Users },
          { label: 'অভিভাবক ডিরেক্টরি', href: '/admin/dashboard/guardians', icon: Link2 },
          { label: 'ইউজার ও রোল', href: '/admin/dashboard/users', icon: ShieldCheck },
        ],
      },
      {
        id: 'school',
        label: 'বিদ্যালয় কার্যক্রম',
        items: [
          { label: 'হোমওয়ার্ক ও অ্যাসাইনমেন্ট', href: '/admin/dashboard/homework', icon: BookMarked },
          { label: 'বিজ্ঞপ্তি ও সার্কুলার', href: '/admin/dashboard/notices', icon: Bell },
          { label: 'ইভেন্ট ও সংবাদ', href: '/admin/dashboard/events', icon: Newspaper },
          { label: 'সনদ ও প্রত্যয়ন', href: '/admin/dashboard/certificates', icon: FileBadge2 },
          { label: 'ফটো গ্যালারি', href: '/admin/dashboard/gallery', icon: ImageIcon },
        ],
      },
      {
        id: 'system',
        label: 'সিস্টেম ও রিপোর্ট',
        items: [
          { label: 'রিপোর্ট ও বিশ্লেষণ', href: '/admin/dashboard/reports', icon: BarChart3 },
          { label: 'অডিট লগ', href: '/admin/dashboard/audit-logs', icon: History },
          {
            label: 'ওয়েবসাইট সিএমএস ও বার্তা',
            href: '/admin/dashboard/cms',
            icon: Globe,
            badge: unreadInquiriesCount,
          },
          { label: 'বিদ্যালয় সেটিংস', href: '/admin/dashboard/settings', icon: Settings },
        ],
      },
    ],
    [pendingAdmissionsCount, erpOverview.pendingCorrectionsCount, unreadInquiriesCount]
  );

  const breadcrumbs: ErpBreadcrumbItem[] = (() => {
    if (pathname === '/admin/dashboard') {
      return [{ label: 'অ্যাডমিন পোর্টাল' }, { label: 'ড্যাশবোর্ড ওভারভিউ' }];
    }
    for (const group of navGroups) {
      const matched = group.items.find(
        (item) => pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(`${item.href}/`))
      );
      if (matched) {
        return [
          { label: 'ড্যাশবোর্ড', href: '/admin/dashboard' },
          { label: group.label },
          { label: matched.label },
        ];
      }
    }
    return [{ label: 'ড্যাশবোর্ড', href: '/admin/dashboard' }, { label: 'মডিউল' }];
  })();

  const notifications: ErpNotificationItem[] = useMemo(() => {
    const list: ErpNotificationItem[] = [];

    if (pendingAdmissionsCount > 0) {
      list.push({
        id: 'pending-admissions',
        title: `${pendingAdmissionsCount}টি নতুন ভর্তি আবেদন পর্যালোচনার অপেক্ষায়`,
        description: 'অনলাইন ভর্তি আবেদন যাচাই করে অনুমোদন বা মন্তব্য প্রদান করুন।',
        href: '/admin/dashboard/admissions',
        unread: true,
      });
    }

    if (erpOverview.pendingCorrectionsCount > 0) {
      list.push({
        id: 'pending-corrections',
        title: `${erpOverview.pendingCorrectionsCount}টি উপস্থিতি সংশোধন অনুরোধ`,
        description: 'শিক্ষকদের পাঠানো হাজিরা সংশোধনের আবেদন অনুমোদন করুন।',
        href: '/admin/dashboard/attendance',
        unread: true,
      });
    }

    if (unreadInquiriesCount > 0) {
      list.push({
        id: 'unread-inquiries',
        title: `${unreadInquiriesCount}টি অপঠিত যোগাযোগ বার্তা`,
        description: 'পাবলিক ওয়েবসাইট থেকে নতুন অভিভাবক/নাগরিক বার্তা এসেছে।',
        href: '/admin/dashboard/cms',
        unread: true,
      });
    }

    if (erpOverview.unpaidInvoicesCount > 0) {
      list.push({
        id: 'unpaid-invoices',
        title: `${erpOverview.unpaidInvoicesCount}টি বকেয়া ফি চালান`,
        description: `মোট বকেয়া ৳${erpOverview.unpaidAmountTotal.toLocaleString('en-US')}`,
        href: '/admin/dashboard/invoices',
        unread: false,
      });
    }

    return list;
  }, [
    pendingAdmissionsCount,
    erpOverview.pendingCorrectionsCount,
    unreadInquiriesCount,
    erpOverview.unpaidInvoicesCount,
    erpOverview.unpaidAmountTotal,
  ]);

  const userName =
    (cmsSession?.user?.user_metadata?.full_name as string | undefined) ||
    cmsSession?.user?.email?.split('@')[0] ||
    'অ্যাডমিন';
  const roleLabel = cmsSession ? CMS_ROLE_LABELS[cmsSession.role] : 'Admin';
  const resolvedLogo =
    resolveStorageUrl(schoolSettingsForm.logo_url) || schoolSettingsForm.logo_url || '/assets/logo.png';

  const mobileBottomNav = useMemo(
    () => [
      { label: 'ওভারভিউ', href: '/admin/dashboard', icon: LayoutDashboard, exact: true },
      { label: 'ভর্তি', href: '/admin/dashboard/admissions', icon: UserPlus, badge: pendingAdmissionsCount },
      { label: 'শিক্ষার্থী', href: '/admin/dashboard/students', icon: Users },
      { label: 'ফি চালান', href: '/admin/dashboard/invoices', icon: Receipt },
    ],
    [pendingAdmissionsCount]
  );

  const sidebarHighlight = useMemo(() => {
    const totalPending = pendingAdmissionsCount + erpOverview.pendingCorrectionsCount;
    if (totalPending > 0) {
      return {
        title: `${totalPending}টি অনুমোদন অপেক্ষমাণ`,
        subtitle: `ভর্তি ${pendingAdmissionsCount}টি · হাজিরা সংশোধন ${erpOverview.pendingCorrectionsCount}টি`,
        href: pendingAdmissionsCount > 0 ? '/admin/dashboard/admissions' : '/admin/dashboard/attendance',
      };
    }
    return {
      title: 'সকল কার্যক্রম হালনাগাদ',
      subtitle: `${erpOverview.activeStudents} জন সক্রিয় শিক্ষার্থী · ${erpOverview.publishedExamsCount}টি প্রকাশিত পরীক্ষা`,
      href: '/admin/dashboard/reports',
    };
  }, [pendingAdmissionsCount, erpOverview.pendingCorrectionsCount, erpOverview.activeStudents, erpOverview.publishedExamsCount]);

  return (
    <ErpShell
      portalName="অ্যাডমিন ও ERP কন্ট্রোল"
      portalSubtitle="প্রাতিষ্ঠানিক ব্যবস্থাপনা"
      schoolName={schoolSettingsForm.school_name_bn || 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}
      schoolLogoUrl={resolvedLogo}
      eiin={schoolSettingsForm.eiin || '112380'}
      storageKey="mrhs-admin-sidebar-collapsed"
      navGroups={navGroups}
      mobileBottomNav={mobileBottomNav}
      sidebarHighlight={sidebarHighlight}
      breadcrumbs={breadcrumbs}
      user={{
        name: userName,
        email: cmsSession?.user?.email,
        roleLabel,
      }}
      profileHref="/admin/dashboard/settings"
      onSignOut={handleSignOut}
      notifications={notifications}
      toastMessage={toastMessage}
      headerExtra={
        <button
          type="button"
          onClick={() => loadAllDashboardData(true)}
          disabled={loading}
          title="ডাটাবেজ রিফ্রেশ করুন"
          className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#15803D]' : ''}`} />
        </button>
      }
    >
      {children}
    </ErpShell>
  );
}

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminPortalProvider>
      <AdminShellWrapper>{children}</AdminShellWrapper>
    </AdminPortalProvider>
  );
}
