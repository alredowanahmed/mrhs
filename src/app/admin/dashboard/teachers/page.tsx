'use client';

import React from 'react';
import { useAdminPortal } from '@/components/erp/AdminPortalContext';
import { AdminCmsTeachersView } from '@/components/erp/cms/AdminCmsTeachersView';
import { AdminErpAcademicsTab } from '@/components/erp/AdminErpAcademicsTab';

export default function AdminTeachersPage() {
  const { teachers, showToast } = useAdminPortal();
  return (
    <div className="space-y-8">
      <AdminCmsTeachersView />
      <div className="border-t border-[#E2E8F0] pt-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-[#172033]">শ্রেণি ও বিষয়ভিত্তিক শিক্ষক দায়িত্ব বণ্টন</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            প্রতিটি শিক্ষাবর্ষে শিক্ষকদের নির্ধারিত শ্রেণি, শাখা ও বিষয় বরাদ্দ করুন।
          </p>
        </div>
        <AdminErpAcademicsTab teachers={teachers} onToast={showToast} view="assignments" />
      </div>
      <div className="border-t border-[#E2E8F0] pt-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-[#172033]">শিক্ষক পোর্টাল লগইন অ্যাকাউন্ট সংযোগ</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            শিক্ষক পোর্টালে লগইন অ্যাক্সেস দিতে প্রোফাইলের সাথে Auth অ্যাকাউন্ট তৈরি ও সংযুক্ত করুন।
          </p>
        </div>
        <AdminErpAcademicsTab teachers={teachers} onToast={showToast} view="teacher_accounts" />
      </div>
    </div>
  );
}
