'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminMeritListsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="মেধাতালিকা ও ট্যাবুলেশন শীট"
        description="শ্রেণি ও শাখাভিত্তিক মেধাক্রম, পাসের হার এবং বিষয়ভিত্তিক পরিসংখ্যান বিশ্লেষণ করুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="merit" />
    </div>
  );
}
