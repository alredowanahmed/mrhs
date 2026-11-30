'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminErpAttendanceTab } from '@/components/erp/AdminErpAttendanceTab';
import { PageHeader } from '@/components/erp/ui/ErpPrimitives';

export default function AdminAttendancePage() {
  const { showToast } = useAdminPortal();
  return (
    <div className="space-y-5">
      <PageHeader
        title="দৈনিক উপস্থিতি ও সংশোধন অনুমোদন"
        description="শ্রেণি ও তারিখ অনুযায়ী হাজিরা গ্রহণ, সারসংক্ষেপ এবং শিক্ষকদের পাঠানো সংশোধন অনুরোধ পরিচালনা করুন।"
      />
      <AdminErpAttendanceTab onToast={showToast} />
    </div>
  );
}
