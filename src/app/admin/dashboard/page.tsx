'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  CalendarCheck2,
  CheckCircle2,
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
  ErpDonutChart,
  ErpTrendChart,
  PageHeader,
  SectionCard,
  SimpleBarChart,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

function getBanglaGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'শুভ সকাল';
  if (hr < 17) return 'শুভ দুপুর';
  return 'শুভ সন্ধ্যা';
}

export default function AdminDashboardOverviewPage() {
  const {
    cmsSession,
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

  const adminName =
    (cmsSession?.user?.user_metadata?.full_name as string | undefined) ||
    cmsSession?.user?.email?.split('@')[0] ||
    'অ্যাডমিন';

  const totalFeesBilled = erpOverview.paidAmountTotal + erpOverview.unpaidAmountTotal;
  const feeCollectionRate =
    totalFeesBilled > 0
      ? Math.round((erpOverview.paidAmountTotal / totalFeesBilled) * 100)
      : 100;

  const greeting = getBanglaGreeting();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${adminName}`}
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
          actionLabel="তালিকা"
        />
        <StatCard
          label="শিক্ষক ও কর্মকর্তা"
          value={teachers.length}
          sublabel={`${activeTeachersCount} জন সক্রিয় কর্মরত`}
          icon={UserCheck}
          tone="default"
          href="/admin/dashboard/teachers"
          actionLabel="ব্যবস্থাপনা"
        />
        <StatCard
          label="বকেয়া ফি"
          value={`৳${erpOverview.unpaidAmountTotal.toLocaleString('en-US')}`}
          sublabel={`${erpOverview.unpaidInvoicesCount}টি বকেয়া · আদায় ${feeCollectionRate}%`}
          icon={CreditCard}
          tone={erpOverview.unpaidAmountTotal > 0 ? 'amber' : 'green'}
          href="/admin/dashboard/invoices"
          actionLabel="চালান"
        />
        <StatCard
          label="প্রকাশিত পরীক্ষা"
          value={erpOverview.publishedExamsCount}
          sublabel={`${erpOverview.pendingCorrectionsCount}টি হাজিরা সংশোধন অপেক্ষমাণ`}
          icon={GraduationCap}
          tone={erpOverview.pendingCorrectionsCount > 0 ? 'amber' : 'green'}
          href="/admin/dashboard/published-results"
          actionLabel="ফলাফল"
        />
      </div>

      {/* Primary Visual Trend + Needs Attention Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ErpTrendChart
            title="মাসিক ফি আদায় প্রবণতা (৳)"
            subtitle="যাচাইকৃত পেমেন্ট ও চালান আদায়ের ধারাবাহিক চিত্র"
            data={erpOverview.feeCollectionChart}
            valuePrefix="৳"
            emptyText="সাম্প্রতিক মাসিক পেমেন্ট রেকর্ড এখনো জমা হয়নি"
            actions={
              <Link href="/admin/dashboard/payments" className={erpBtnSecondary}>
                সব পেমেন্ট
              </Link>
            }
          />
        </div>

        <SectionCard
          title="মনোযোগ প্রয়োজন"
          subtitle="দ্রুত পর্যালোচনা ও অনুমোদনের তালিকা"
        >
          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
            <Link
              href="/admin/dashboard/admissions"
              className="flex items-center justify-between gap-3 px-3.5 py-3.5 bg-white hover:bg-[#F8FAFC] transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#172033] truncate">
                    নতুন ভর্তি আবেদন
                  </div>
                  <div className="text-xs text-[#64748B] truncate">
                    {pendingAdmissions.length > 0
                      ? `${pendingAdmissions.length}টি আবেদন যাচাই বাকি`
                      : 'সব আবেদন যাচাই সম্পন্ন'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
            </Link>

            <Link
              href="/admin/dashboard/attendance"
              className="flex items-center justify-between gap-3 px-3.5 py-3.5 bg-white hover:bg-[#F8FAFC] transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#172033] truncate">
                    উপস্থিতি সংশোধন
                  </div>
                  <div className="text-xs text-[#64748B] truncate">
                    {erpOverview.pendingCorrectionsCount > 0
                      ? `${erpOverview.pendingCorrectionsCount}টি অনুরোধ অপেক্ষমাণ`
                      : 'কোনো সংশোধন বাকি নেই'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
            </Link>

            <Link
              href="/admin/dashboard/cms"
              className="flex items-center justify-between gap-3 px-3.5 py-3.5 bg-white hover:bg-[#F8FAFC] transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#172033] truncate">
                    অভিভাবক ও নাগরিক বার্তা
                  </div>
                  <div className="text-xs text-[#64748B] truncate">
                    {unreadMessages.length > 0
                      ? `${unreadMessages.length}টি অপঠিত বার্তা`
                      : 'সব বার্তা পড়া হয়েছে'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
            </Link>

            <Link
              href="/admin/dashboard/result-approval"
              className="flex items-center justify-between gap-3 px-3.5 py-3.5 bg-white hover:bg-[#F8FAFC] transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#172033] truncate">
                    ফলাফল অনুমোদন ও প্রকাশ
                  </div>
                  <div className="text-xs text-[#64748B] truncate">
                    প্রকাশিত পরীক্ষা {erpOverview.publishedExamsCount}টি · নোটিশ {notices.length}টি
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
            </Link>
          </div>
        </SectionCard>
      </div>

      {/* Distribution & Collection Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SimpleBarChart
          title="শ্রেণিভিত্তিক শিক্ষার্থী বণ্টন"
          subtitle="চলতি শিক্ষাবর্ষের সক্রিয় এনরোলমেন্ট অনুযায়ী"
          data={erpOverview.classDistribution}
          valueSuffix=" জন"
          barColor="#15803D"
          emptyText="চলতি সেশনের এনরোলমেন্ট পাওয়া যায়নি"
        />

        <ErpDonutChart
          title="ফি আদায় ও বকেয়া সারসংক্ষেপ"
          subtitle="মোট বিলকৃত চালানের বিপরীতে আদায়ের অবস্থা"
          centerValue={`${feeCollectionRate}%`}
          centerLabel="আদায় হার"
          segments={[
            {
              label: 'আদায়কৃত অর্থ (৳)',
              value: erpOverview.paidAmountTotal,
              color: '#15803D',
            },
            {
              label: 'বকেয়া অর্থ (৳)',
              value: erpOverview.unpaidAmountTotal,
              color: '#D97706',
            },
          ]}
          actions={
            <Link href="/admin/dashboard/invoices" className={erpBtnSecondary}>
              চালান দেখুন
            </Link>
          }
        />
      </div>

      {/* Recent Audit Logs + Quick Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="সাম্প্রতিক অডিট লগ"
          subtitle="সর্বশেষ প্রশাসনিক পরিবর্তনের রেকর্ড"
          actions={
            <Link
              href="/admin/dashboard/audit-logs"
              className="text-xs sm:text-[13px] font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>সব দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {erpOverview.recentAuditLogs.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#E2E8F0] rounded-lg text-xs sm:text-[13px] text-[#64748B]">
              <History className="w-5 h-5 mx-auto mb-2 text-[#94A3B8]" />
              সাম্প্রতিক কোনো অডিট লগ পাওয়া যায়নি
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {erpOverview.recentAuditLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#172033] truncate">
                      {log.action}
                    </div>
                    <div className="text-xs text-[#64748B] truncate font-mono mt-0.5">
                      {log.entity_type}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge tone={getSemanticTone(log.action)}>লগ</StatusBadge>
                    <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                      {new Date(log.created_at).toLocaleDateString('bn-BD')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="দ্রুত মডিউল প্রবেশ"
          subtitle="প্রতিদিনের সবচেয়ে বেশি ব্যবহৃত প্রশাসনিক কাজ"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                  className="flex items-center gap-2.5 px-3.5 py-3.5 min-h-[52px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] text-[13px] font-semibold text-[#172033] hover:text-[#15803D] transition-colors"
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#15803D]" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
