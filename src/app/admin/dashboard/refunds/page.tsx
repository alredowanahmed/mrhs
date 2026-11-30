'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpFeesTab } from '@/components/erp/AdminErpFeesTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminRefundsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="রিফান্ড ও পেমেন্ট বাতিল ব্যবস্থাপনা"
        description="অনুমোদিত লেনদেনের রিফান্ড প্রক্রিয়াকরণ এবং রিফান্ডকৃত চালানের অডিট রেকর্ড দেখুন।"
      />
      <AdminErpFeesTab onToast={showToast} view="refunds" />
    </div>
  );
}
