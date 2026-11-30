'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminExamsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="পরীক্ষা ব্যবস্থাপনা ও বিষয়বণ্টন"
        description="সাময়িক, অর্ধবার্ষিক, বার্ষিক ও নির্বাচনী পরীক্ষা তৈরি, তারিখ নির্ধারণ এবং বিষয় ও নম্বর বিভাজন কনফিগার করুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="exams" />
    </div>
  );
}
