'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpFeesTab } from '@/components/erp/AdminErpFeesTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminFeeStructuresPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="শ্রেণিভিত্তিক ফি কাঠামো"
        description="সেশন ও শ্রেণি অনুযায়ী মাসিক বেতন, সেশন ফি, পরীক্ষার ফি ও অন্যান্য ফি নির্ধারণ করুন।"
      />
      <AdminErpFeesTab onToast={showToast} view="structures" />
    </div>
  );
}
