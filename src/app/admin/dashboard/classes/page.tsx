'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpAcademicsTab } from '@/components/erp/AdminErpAcademicsTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminClassesPage() {
  const { teachers, showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="শ্রেণি ও শাখা (Classes & Sections)"
        description="ষষ্ঠ থেকে দশম শ্রেণি এবং শাখা ও বিভাগভিত্তিক আসন ক্ষমতা পরিচালনা করুন।"
      />
      <AdminErpAcademicsTab teachers={teachers} onToast={showToast} view="classes" />
    </div>
  );
}
