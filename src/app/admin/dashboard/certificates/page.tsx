'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpOperationsTab } from '@/components/erp/AdminErpOperationsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminCertificatesPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="ডিজিটাল সনদ ও প্রত্যয়নপত্র"
        description="QR ভেরিফিকেশন কোডসহ প্রশংসাপত্র, বোনাফাইড ও টিসি সনদ ইস্যু ও পরিচালনা করুন।"
      />
      <AdminErpOperationsTab onToast={showToast} view="certificates" />
    </div>
  );
}
