'use client';

import React from 'react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { AdminErpStudentsTab } from '@/components/erp/AdminErpStudentsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function TeacherStudentsPage() {
  const { showToast, isAdminUser, reloadTeacherData } = useTeacherPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="শিক্ষার্থী ডিরেক্টরি ও প্রোফাইল"
        description="স্থায়ী Student ID অনুযায়ী শিক্ষার্থী নিবন্ধন, প্রোফাইল আপডেট, ডকুমেন্ট সংরক্ষণ ও স্ট্যাটাস পরিচালনা করুন।"
      />
      <AdminErpStudentsTab
        onToast={showToast}
        view="directory"
        mode={isAdminUser ? 'admin' : 'teacher'}
        onDataChanged={reloadTeacherData}
      />
    </div>
  );
}
