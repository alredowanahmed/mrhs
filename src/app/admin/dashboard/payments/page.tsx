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
        title="বাংলা কিউআর পেমেন্ট ও রসিদ"
        description="BanglaQR সেটিংস, পেন্ডিং ট্রানজেকশন যাচাই, ব্যাংক/কাউন্টার রসিদ এবং ডিজিটাল মানি রসিদ পরিচালনা করুন।"
      />
      <AdminErpFeesTab onToast={showToast} view="payments" />
    </div>
  );
}
