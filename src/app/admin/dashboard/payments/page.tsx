'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpFeesTab } from '@/components/erp/AdminErpFeesTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminPaymentsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="পেমেন্ট ও রসিদ লেনদেন"
        description="নগদ এবং অনলাইন SSLCommerz পেমেন্ট লেনদেনের ইতিহাস ও ডিজিটাল মানি রসিদ দেখুন।"
      />
      <AdminErpFeesTab onToast={showToast} view="payments" />
    </div>
  );
}
