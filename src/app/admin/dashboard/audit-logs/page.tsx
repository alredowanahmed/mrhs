'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpOperationsTab } from '@/components/erp/AdminErpOperationsTab';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminAuditLogsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-6">
      <PageHeader
        title="সিস্টেম অডিট লগ ও নোটিফিকেশন"
        description="ERP ও পরীক্ষা ফলাফলের সকল গুরুত্বপূর্ণ পরিবর্তনের স্থায়ী ইতিহাস ও পোর্টাল বার্তা প্রেরণ।"
      />
      <AdminErpOperationsTab onToast={showToast} view="notifications" />
      <AdminErpOperationsTab onToast={showToast} view="audit" />
      <div className="border-t border-[#E2E8F0] pt-6">
        <h2 className="text-sm font-bold text-[#172033] mb-3">পরীক্ষা ও ফলাফল অডিট লগ</h2>
        <AdminErpExamsTab onToast={showToast} view="audit" />
      </div>
    </div>
  );
}
