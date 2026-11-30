'use client';

import React from 'react';
import Image from 'next/image';
import { Building2, CheckCircle2, GraduationCap, RefreshCw, Upload } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useAdminPortal } from '../AdminPortalContext';
import { erpBtnPrimary, erpBtnSecondary, erpCard, erpInput, erpLabel, erpSubCard } from '../ui/erp-styles';
import { PageHeader } from '../ui/ErpPrimitives';

export function AdminCmsSettingsView() {
  const {
    schoolSettingsForm,
    setSchoolSettingsForm,
    isSavingSettings,
    isUploadingLogo,
    handleLogoFileUpload,
    handleSaveSchoolSettings,
  } = useAdminPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="প্রতিষ্ঠানের তথ্য, হেডার ও লোগো সেটিংস"
        description="এখানে সংরক্ষিত বিদ্যালয়ের নাম, EIIN, পরীক্ষা কেন্দ্র, প্রতিষ্ঠাকাল, যোগাযোগ ও লোগো তাৎক্ষণিকভাবে পোর্টাল ও পাবলিক ওয়েবসাইটে প্রদর্শিত হয়।"
      />

      <div className={`${erpCard} p-5 sm:p-6`}>
        <form onSubmit={handleSaveSchoolSettings} className="space-y-5 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#172033] border-b border-[#E2E8F0] pb-3">
            <Building2 className="w-4 h-4 text-[#15803D]" />
            <span>প্রাতিষ্ঠানিক পরিচিতি</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={erpLabel}>বিদ্যালয়ের নাম (বাংলায়) *</label>
              <input
                type="text"
                required
                value={schoolSettingsForm.school_name_bn || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, school_name_bn: e.target.value })}
                placeholder="মদনপুর রহমানিয়া উচ্চ বিদ্যালয়"
                className={erpInput}
              />
            </div>
            <div>
              <label className={erpLabel}>School Name (English) *</label>
              <input
                type="text"
                required
                value={schoolSettingsForm.school_name_en || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, school_name_en: e.target.value })}
                placeholder="Madanpur Rahmania High School"
                className={erpInput}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={erpLabel}>EIIN নম্বর</label>
              <input
                type="text"
                value={schoolSettingsForm.eiin || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, eiin: e.target.value })}
                placeholder="112380"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={erpLabel}>পরীক্ষা কেন্দ্র কোড</label>
              <input
                type="text"
                value={schoolSettingsForm.exam_center_code || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, exam_center_code: e.target.value })}
                placeholder="848"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={erpLabel}>কেন্দ্রের নাম</label>
              <input
                type="text"
                value={schoolSettingsForm.exam_center_name_en || ''}
                onChange={(e) =>
                  setSchoolSettingsForm({
                    ...schoolSettingsForm,
                    exam_center_name_en: e.target.value,
                    exam_center_name_bn: schoolSettingsForm.exam_center_name_bn || e.target.value,
                  })
                }
                placeholder="Bandar"
                className={erpInput}
              />
            </div>
            <div>
              <label className={erpLabel}>প্রতিষ্ঠাকাল (Est. Year)</label>
              <input
                type="text"
                value={schoolSettingsForm.established_year || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, established_year: e.target.value })}
                placeholder="1937"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={erpLabel}>অফিসিয়াল ফোন নম্বর</label>
              <input
                type="text"
                value={schoolSettingsForm.contact_phone || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, contact_phone: e.target.value })}
                placeholder="01855-908201"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={erpLabel}>অফিসিয়াল ইমেইল</label>
              <input
                type="email"
                value={schoolSettingsForm.contact_email || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, contact_email: e.target.value })}
                placeholder="mrhs1123800@gmail.com"
                className={`${erpInput} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={erpLabel}>ঠিকানা (বাংলায়)</label>
              <input
                type="text"
                value={schoolSettingsForm.address_bn || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, address_bn: e.target.value })}
                className={erpInput}
              />
            </div>
            <div>
              <label className={erpLabel}>Address (English)</label>
              <input
                type="text"
                value={schoolSettingsForm.address_en || ''}
                onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, address_en: e.target.value })}
                className={erpInput}
              />
            </div>
          </div>

          <div className={`${erpSubCard} p-4 space-y-3`}>
            <label className={erpLabel}>বিদ্যালয়ের লোগো / মনোগ্রাম (Header Crest Logo)</label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                {schoolSettingsForm.logo_url ? (
                  <Image
                    src={resolveStorageUrl(schoolSettingsForm.logo_url) || schoolSettingsForm.logo_url}
                    alt="School Logo Preview"
                    width={56}
                    height={56}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <GraduationCap className="w-7 h-7 text-[#64748B]" />
                )}
              </div>
              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={schoolSettingsForm.logo_url || ''}
                  onChange={(e) => setSchoolSettingsForm({ ...schoolSettingsForm, logo_url: e.target.value })}
                  placeholder="Supabase Storage লোগো URL..."
                  className={`${erpInput} font-mono text-[11px]`}
                />
                <input
                  type="file"
                  id="schoolLogoUploadInput"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleLogoFileUpload}
                  className="hidden"
                />
                <label htmlFor="schoolLogoUploadInput" className={`${erpBtnSecondary} cursor-pointer inline-flex`}>
                  {isUploadingLogo ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isUploadingLogo ? 'আপলোড হচ্ছে...' : 'নতুন লোগো আপলোড'}</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#E2E8F0]">
            <button type="submit" disabled={isSavingSettings} className={erpBtnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
