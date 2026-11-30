'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpStudentsTab } from '@/components/erp/AdminErpStudentsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminGuardiansPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="অভিভাবক ডিরেক্টরি ও সংযোগ"
        description="শিক্ষার্থীদের অভিভাবকদের তথ্য, যোগাযোগ নম্বর ও একাধিক সন্তানের সাথে সংযোগ পরিচালনা করুন।"
      />
      <AdminErpStudentsTab onToast={showToast} view="guardians" />
    </div>
  );
}
