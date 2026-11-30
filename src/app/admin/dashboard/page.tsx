'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  CalendarCheck2,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  History,
  Mail,
  Plus,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import {
  PageHeader,
  SimpleBarChart,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function AdminDashboardOverviewPage() {
  const {
    loading,
    loadAllDashboardData,
    erpOverview,
    teachers,
    admissions,
    inquiries,
    notices,
  } = useAdminPortal();

  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'submitted' || a.status === 'under_review'),
    [admissions]
  );

  const unreadMessages = useMemo(
    () => inquiries.filter((m) => m.status === 'unread'),
    [inquiries]
  );

  const activeTeachersCount = useMemo(
    () => teachers.filter((t) => t.is_active !== false).length,
    [teachers]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="প্রাতিষ্ঠানিক ওভারভিউ ও অপারেশন"
        description="মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের রিয়েল-টাইম শিক্ষার্থী, ফি আদায়, ভর্তি আবেদন ও পরীক্ষার সারসংক্ষেপ।"
        actions={
          <>
            <button
              type="button"
              onClick={() => loadAllDashboardData(true)}
              disabled={loading}
              className={erpBtnSecondary}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#15803D]' : ''}`} />
              <span>রিফ্রেশ</span>
            </button>
            <Link href="/admin/dashboard/admissions" className={erpBtnSecondary}>
              <UserPlus className="w-4 h-4 text-[#15803D]" />
              <span>ভর্তি আবেদন ({pendingAdmissions.length})</span>
            </Link>
            <Link href="/admin/dashboard/notices" className={erpBtnPrimary}>
              <Plus className="w-4 h-4" />
              <span>নতুন বিজ্ঞপ্তি</span>
            </Link>
          </>
        }
      />

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="মোট শিক্ষার্থী"
          value={erpOverview.totalStudents}
          sublabel={`${erpOverview.activeStudents} জন সক্রিয় শিক্ষার্থী`}
          icon={Users}
          tone="green"
          href="/admin/dashboard/students"
        />
        <StatCard
          label="শিক্ষক ও কর্মকর্তা"
          value={teachers.length}
          sublabel={`${activeTeachersCount} জন সক্রিয় কর্মরত`}
          icon={UserCheck}
          tone="default"
          href="/admin/dashboard/teachers"
        />
        <StatCard
          label="বকেয়া ও আদায়কৃত ফি"
          value={`৳${erpOverview.unpaidAmountTotal.toLocaleString('en-US')}`}
          sublabel={`${erpOverview.unpaidInvoicesCount}টি বকেয়া · আদায় ৳${erpOverview.paidAmountTotal.toLocaleString('en-US')}`}
          icon={CreditCard}
          tone={erpOverview.unpaidAmountTotal > 0 ? 'amber' : 'green'}
          href="/admin/dashboard/invoices"
        />
        <StatCard
          label="প্রকাশিত পরীক্ষা ও সংশোধন"
          value={erpOverview.publishedExamsCount}
          sublabel={`${erpOverview.pendingCorrectionsCount}টি হাজিরা সংশোধন অপেক্ষমাণ`}
          icon={GraduationCap}
          tone={erpOverview.pendingCorrectionsCount > 0 ? 'amber' : 'green'}
          href="/admin/dashboard/published-results"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SimpleBarChart
          title="শ্রেণিভিত্তিক শিক্ষার্থী বণ্টন"
          subtitle="চলতি শিক্ষাবর্ষের সক্রিয় এনরোলমেন্ট অনুযায়ী"
          data={erpOverview.classDistribution}
          valueSuffix=" জন"
          barColor="#15803D"
          emptyText="চলতি সেশনের এনরোলমেন্ট পাওয়া যায়নি"
        />
        <SimpleBarChart
          title="মাসিক ফি আদায় চিত্র (৳)"
          subtitle="যাচাইকৃত পেমেন্ট ও চালান আদায়ের ভিত্তিক"
          data={erpOverview.feeCollectionChart}
          valueSuffix=" ৳"
          barColor="#172033"
          emptyText="সাম্প্রতিক মাসিক পেমেন্ট রেকর্ড নেই"
        />
      </div>

      {/* Bottom Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Actions Queue */}
        <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#172033]">জরুরি করণীয় ও অনুমোদন</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                তাৎক্ষণিক পর্যালোচনা ও অনুমোদনের প্রয়োজন এমন কার্যক্রম
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
            <Link
              href="/admin/dashboard/admissions"
              className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172033] truncate">
                    নতুন ভর্তি আবেদন পর্যালোচনা
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">
                    জমাকৃত ও পর্যালোচনাধীন আবেদনসমূহ অনুমোদন করুন
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge tone={pendingAdmissions.length > 0 ? 'warning' : 'success'}>
                  {pendingAdmissions.length} টি
                </StatusBadge>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </div>
            </Link>

            <Link
              href="/admin/dashboard/attendance"
              className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172033] truncate">
                    উপস্থিতি সংশোধনের অনুরোধ
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">
                    শিক্ষকদের পাঠানো হাজিরা পরিবর্তনের অনুরোধ যাচাই
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge tone={erpOverview.pendingCorrectionsCount > 0 ? 'warning' : 'success'}>
                  {erpOverview.pendingCorrectionsCount} টি
                </StatusBadge>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </div>
            </Link>

            <Link
              href="/admin/dashboard/cms"
              className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172033] truncate">
                    ওয়েবসাইট যোগাযোগ বার্তা
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">
                    অভিভাবক ও দর্শনার্থীদের পাঠানো অপঠিত বার্তা
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge tone={unreadMessages.length > 0 ? 'warning' : 'neutral'}>
                  {unreadMessages.length} টি অপঠিত
                </StatusBadge>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </div>
            </Link>

            <Link
              href="/admin/dashboard/result-approval"
              className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172033] truncate">
                    পরীক্ষা ও ফলাফল প্রকাশ workflow
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">
                    মোট প্রকাশিত পরীক্ষা: {erpOverview.publishedExamsCount}টি · নোটিশ: {notices.length}টি
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge tone="brand">পরীক্ষা</StatusBadge>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Audit Logs */}
        <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#172033]">সাম্প্রতিক অডিট লগ ও সিস্টেম কার্যক্রম</h2>
              <p className="text-xs text-[#64748B] mt-0.5">সর্বশেষ রেকর্ডকৃত প্রশাসনিক পরিবর্তনসমূহ</p>
            </div>
            <Link
              href="/admin/dashboard/audit-logs"
              className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>সব দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {erpOverview.recentAuditLogs.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#E2E8F0] rounded-lg text-xs text-[#64748B]">
              <History className="w-5 h-5 mx-auto mb-2 text-[#94A3B8]" />
              সাম্প্রতিক কোনো অডিট লগ পাওয়া যায়নি
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
              {erpOverview.recentAuditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#172033] truncate">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate font-mono">
                      {log.entity_type}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge tone={getSemanticTone(log.action)}>লগ</StatusBadge>
                    <div className="text-[10px] text-[#64748B] font-mono tabular-nums">
                      {new Date(log.created_at).toLocaleDateString('bn-BD')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Shortcuts Strip */}
      <div className={`${erpCard} p-4 sm:p-5`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
          দ্রুত মডিউল প্রবেশ
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'শিক্ষার্থী যুক্ত', href: '/admin/dashboard/students', icon: Users },
            { label: 'ফি চালান তৈরি', href: '/admin/dashboard/invoices', icon: CreditCard },
            { label: 'পরীক্ষা তৈরি', href: '/admin/dashboard/exams', icon: FileSpreadsheet },
            { label: 'মেধাতালিকা', href: '/admin/dashboard/merit-lists', icon: Award },
            { label: 'বিজ্ঞপ্তি প্রকাশ', href: '/admin/dashboard/notices', icon: Bell },
            { label: 'ইউজার ও রোল', href: '/admin/dashboard/users', icon: UserCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] text-xs font-semibold text-[#172033] hover:text-[#15803D] transition-colors"
              >
                <Icon className="w-4 h-4 shrink-0 text-[#15803D]" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
