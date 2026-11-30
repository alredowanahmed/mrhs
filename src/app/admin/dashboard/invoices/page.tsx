'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpFeesTab } from '@/components/erp/AdminErpFeesTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminInvoicesPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="ফি চালান ব্যবস্থাপনা (Invoices)"
        description="শিক্ষার্থীদের একক বা শ্রেণিভিত্তিক বাল্ক ফি চালান তৈরি, বকেয়া ট্র্যাকিং ও নগদ পেমেন্ট গ্রহণ করুন।"
      />
      <AdminErpFeesTab onToast={showToast} view="invoices" />
    </div>
  );
}
