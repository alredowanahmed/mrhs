'use client';

import React from 'react';
import { CreditCard, GraduationCap, Users } from 'lucide-react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader, SimpleBarChart, StatCard } from '@/components/erp/ui/ErpPrimitives';

export default function AdminReportsPage() {
  const { erpOverview, showToast } = useAdminPortal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="প্রাতিষ্ঠানিক রিপোর্ট ও বিশ্লেষণ"
        description="শিক্ষার্থী সংখ্যা, ফি আদায়, ফলাফল বিশ্লেষণ এবং ট্যাবুলেশন রিপোর্ট।"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="সক্রিয় শিক্ষার্থী"
          value={erpOverview.activeStudents}
          sublabel={`মোট নিবন্ধিত ${erpOverview.totalStudents} জন`}
          icon={Users}
          tone="green"
        />
        <StatCard
          label="মোট আদায়কৃত ফি"
          value={`৳${erpOverview.paidAmountTotal.toLocaleString('en-US')}`}
          sublabel={`বকেয়া ৳${erpOverview.unpaidAmountTotal.toLocaleString('en-US')}`}
          icon={CreditCard}
          tone="default"
        />
        <StatCard
          label="প্রকাশিত পরীক্ষা"
          value={erpOverview.publishedExamsCount}
          sublabel="বার্ষিক ও সাময়িক ফলাফল"
          icon={GraduationCap}
          tone="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SimpleBarChart
          title="শ্রেণিভিত্তিক শিক্ষার্থী সংখ্যা"
          data={erpOverview.classDistribution}
          valueSuffix=" জন"
          barColor="#15803D"
        />
        <SimpleBarChart
          title="মাসিক ফি আদায় প্রবণতা"
          data={erpOverview.feeCollectionChart}
          valueSuffix=" ৳"
          barColor="#172033"
        />
      </div>

      <div className="pt-2">
        <AdminErpExamsTab onToast={showToast} view="merit" />
      </div>
    </div>
  );
}
