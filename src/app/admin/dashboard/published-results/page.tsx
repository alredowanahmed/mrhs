'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminPublishedResultsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="প্রকাশিত ফলাফল ও মার্কশিট"
        description="প্রকাশিত পরীক্ষার ফলাফল, শিক্ষার্থীর ডিজিটাল মার্কশিট এবং প্রিন্ট কপি দেখুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="published" />
    </div>
  );
}
