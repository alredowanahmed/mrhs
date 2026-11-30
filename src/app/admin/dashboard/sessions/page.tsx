'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpAcademicsTab } from '@/components/erp/AdminErpAcademicsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminSessionsPage() {
  const { teachers, showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="শিক্ষাবর্ষ ব্যবস্থাপনা (Academic Sessions)"
        description="নতুন শিক্ষাবর্ষ তৈরি ও চলতি সেশন নির্ধারণ করুন।"
      />
      <AdminErpAcademicsTab teachers={teachers} onToast={showToast} view="sessions" />
    </div>
  );
}
