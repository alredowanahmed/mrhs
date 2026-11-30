'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpAcademicsTab } from '@/components/erp/AdminErpAcademicsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminSubjectsPage() {
  const { teachers, showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="পাঠ্যবিষয় ব্যবস্থাপনা (Subjects)"
        description="আবশ্যিক ও ঐচ্ছিক বিষয়সমূহ কোড ও বিভাগ অনুযায়ী পরিচালনা করুন।"
      />
      <AdminErpAcademicsTab teachers={teachers} onToast={showToast} view="subjects" />
    </div>
  );
}
