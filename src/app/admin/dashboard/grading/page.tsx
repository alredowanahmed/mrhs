'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminGradingPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="গ্রেডিং নীতিমালা ও স্কেল কনফিগারেশন"
        description="BISE ঢাকা অনুযায়ী GPA স্কেল, লেটার গ্রেড, ঐচ্ছিক বিষয়ের বোনাস পয়েন্ট ও পাস নীতি নির্ধারণ করুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="grading" />
    </div>
  );
}
