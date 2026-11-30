'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpOperationsTab } from '@/components/erp/AdminErpOperationsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminHomeworkPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="হোমওয়ার্ক ও অ্যাসাইনমেন্ট"
        description="শ্রেণি ও বিষয়ভিত্তিক বাড়ির কাজ তৈরি ও তদারকি করুন।"
      />
      <AdminErpOperationsTab onToast={showToast} view="homework" />
    </div>
  );
}
