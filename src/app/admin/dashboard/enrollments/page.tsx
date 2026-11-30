'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpStudentsTab } from '@/components/erp/AdminErpStudentsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminEnrollmentsPage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="রোল নম্বর, এনরোলমেন্ট ও শ্রেণি প্রমোশন"
        description="সেশন-ভিত্তিক স্বয়ংক্রিয় রোল নম্বর নির্ধারণ, সম্পাদনা এবং পরবর্তী শ্রেণিতে প্রমোশন পরিচালনা করুন।"
      />
      <AdminErpStudentsTab onToast={showToast} view="promotion" />
    </div>
  );
}
