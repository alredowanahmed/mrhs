'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpExamsTab } from '@/components/erp/AdminErpExamsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminMarksPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="নম্বর এন্ট্রি ও যাচাই (Marks Entry)"
        description="বিষয়ভিত্তিক তত্ত্বীয়, MCQ ও ব্যবহারিক নম্বর এন্ট্রি, CSV আপলোড এবং ড্রাফট/সাবমিট নিয়ন্ত্রণ করুন।"
      />
      <AdminErpExamsTab onToast={showToast} view="marks" />
    </div>
  );
}
