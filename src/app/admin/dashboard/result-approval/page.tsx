'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminResultApprovalPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="ফলাফল হিসাবায়ন ও অনুমোদন"
        description="জমাকৃত নম্বর পর্যালোচনা, GPA ও মেধাক্রম গণনা, অনুমোদন, প্রকাশ এবং প্রয়োজনে রি-ওপেন করুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="approval" />
    </div>
  );
}
