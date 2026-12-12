'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Bell,
  Building2,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Receipt,
  RefreshCw,
  Smartphone,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { downloadRecordsAsCsv } from '@/lib/erp/backup-export';
import { useAdminPortal } from '../AdminPortalContext';
import { erpBtnPrimary, erpBtnSecondary, erpCard, erpInput, erpLabel, erpSelect, erpSubCard, erpTextarea } from '../ui/erp-styles';
import { PageHeader } from '../ui/ErpPrimitives';

export function AdminCmsSettingsView() {
  const {
    schoolSettingsForm,
    setSchoolSettingsForm,
    isSavingSettings,
    isUploadingLogo,
    handleLogoFileUpload,
    handleSaveSchoolSettings,
    teachers,
    admissions,
    notices,
    showToast,
  } = useAdminPortal();

  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const handleExportCsv = async (
    key: 'students' | 'admissions' | 'teachers' | 'fee_invoices' | 'notices'
  ) => {
    setExportingKey(key);
    try {
      let rows: Array<Record<string, unknown>> = [];
      let filename = `mrhs_${key}`;
      let label: string = key;

      if (key === 'teachers') {
        rows = teachers as unknown as Array<Record<string, unknown>>;
        filename = 'mrhs_teachers';
        label = 'শিক্ষক তালিকা';
      } else if (key === 'admissions') {
        rows = admissions as unknown as Array<Record<string, unknown>>;
        filename = 'mrhs_admissions';
        label = 'ভর্তি আবেদন';
      } else if (key === 'notices') {
        rows = notices as unknown as Array<Record<string, unknown>>;
        filename = 'mrhs_notices';
        label = 'নোটিশ আর্কাইভ';
      } else if (key === 'students') {
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        rows = (data || []) as Array<Record<string, unknown>>;
        filename = 'mrhs_students';
        label = 'শিক্ষার্থী তালিকা';
      } else if (key === 'fee_invoices') {
        const { data, error } = await supabase
          .from('fee_invoices')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        rows = (data || []) as Array<Record<string, unknown>>;
        filename = 'mrhs_fee_invoices';
        label = 'বেতন ও ফি ইনভয়েস';
      }

      if (rows.length === 0) {
        showToast(`${label}-এ রপ্তানি করার মতো কোনো রেকর্ড নেই।`);
        return;
      }

      const count = downloadRecordsAsCsv(filename, rows);
      showToast(`✓ ${label} (${count}টি রেকর্ড) CSV ফাইলে ডাউনলোড হয়েছে।`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'অজানা ত্রুটি';
      showToast(`ব্যাকআপ ডাউনলোড করা যায়নি: ${msg}`);
    } finally {
      setExportingKey(null);
    }
  };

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

          <div className={`${erpSubCard} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#172033]">
                <Wallet className="w-4 h-4 text-[#15803D]" />
                <span>ভর্তি আবেদন ফি ও অনলাইন পেমেন্ট (বিকাশ / নগদ / উপায় / রকেট) সেটিংস</span>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#172033] select-none">
                <input
                  type="checkbox"
                  checked={Boolean(schoolSettingsForm.admission_fee_enabled)}
                  onChange={(e) =>
                    setSchoolSettingsForm({
                      ...schoolSettingsForm,
                      admission_fee_enabled: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-[#CBD5E1] text-[#15803D] focus:ring-[#15803D]"
                />
                <span>অনলাইন ফর্মে বিকাশ / নগদ / উপায় / রকেট পেমেন্ট অপশন চালু রাখুন</span>
              </label>
            </div>

            <p className="text-[11px] text-[#64748B] leading-relaxed">
              এখানে দেওয়া বিকাশ, নগদ, উপায় এবং রকেট নম্বর পাবলিক অনলাইন ভর্তি ফর্মে প্রদর্শিত হবে। যেসব মাধ্যমের নম্বর খালি থাকবে, সেগুলো ফর্মে দেখাবে না। আবেদনকারীরা চাইলে অনলাইনে পেমেন্ট করে TrxID দিতে পারবেন, অথবা &ldquo;স্কুল অফিসে পরিশোধ&rdquo; অপশন বেছে নিতে পারবেন।
            </p>

            <div className="max-w-xs">
              <label className={erpLabel}>আবেদন ফি-র পরিমাণ (টাকা / BDT)</label>
              <input
                type="number"
                min={0}
                max={50000}
                value={schoolSettingsForm.admission_fee_amount ?? 0}
                onChange={(e) =>
                  setSchoolSettingsForm({
                    ...schoolSettingsForm,
                    admission_fee_amount: Number(e.target.value) || 0,
                  })
                }
                placeholder="যেমন: 200"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className={erpLabel}>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-pink-600" />
                    <span>বিকাশ (bKash) নম্বর</span>
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={schoolSettingsForm.bkash_number || ''}
                    onChange={(e) =>
                      setSchoolSettingsForm({ ...schoolSettingsForm, bkash_number: e.target.value })
                    }
                    placeholder="01XXXXXXXXX"
                    className={`flex-1 ${erpInput} font-mono tabular-nums`}
                  />
                  <select
                    value={schoolSettingsForm.bkash_account_type || 'merchant'}
                    onChange={(e) =>
                      setSchoolSettingsForm({
                        ...schoolSettingsForm,
                        bkash_account_type: e.target.value as 'merchant' | 'personal' | 'agent',
                      })
                    }
                    className={`${erpSelect} w-28`}
                  >
                    <option value="merchant">Merchant</option>
                    <option value="personal">Personal</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={erpLabel}>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-orange-600" />
                    <span>নগদ (Nagad) নম্বর</span>
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={schoolSettingsForm.nagad_number || ''}
                    onChange={(e) =>
                      setSchoolSettingsForm({ ...schoolSettingsForm, nagad_number: e.target.value })
                    }
                    placeholder="01XXXXXXXXX"
                    className={`flex-1 ${erpInput} font-mono tabular-nums`}
                  />
                  <select
                    value={schoolSettingsForm.nagad_account_type || 'merchant'}
                    onChange={(e) =>
                      setSchoolSettingsForm({
                        ...schoolSettingsForm,
                        nagad_account_type: e.target.value as 'merchant' | 'personal' | 'agent',
                      })
                    }
                    className={`${erpSelect} w-28`}
                  >
                    <option value="merchant">Merchant</option>
                    <option value="personal">Personal</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={erpLabel}>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                    <span>উপায় (Upay) নম্বর</span>
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={schoolSettingsForm.upay_number || ''}
                    onChange={(e) =>
                      setSchoolSettingsForm({ ...schoolSettingsForm, upay_number: e.target.value })
                    }
                    placeholder="01XXXXXXXXX"
                    className={`flex-1 ${erpInput} font-mono tabular-nums`}
                  />
                  <select
                    value={schoolSettingsForm.upay_account_type || 'merchant'}
                    onChange={(e) =>
                      setSchoolSettingsForm({
                        ...schoolSettingsForm,
                        upay_account_type: e.target.value as 'merchant' | 'personal' | 'agent',
                      })
                    }
                    className={`${erpSelect} w-28`}
                  >
                    <option value="merchant">Merchant</option>
                    <option value="personal">Personal</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={erpLabel}>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                    <span>রকেট (Rocket) নম্বর</span>
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={schoolSettingsForm.rocket_number || ''}
                    onChange={(e) =>
                      setSchoolSettingsForm({ ...schoolSettingsForm, rocket_number: e.target.value })
                    }
                    placeholder="01XXXXXXXXX / 12-digit"
                    className={`flex-1 ${erpInput} font-mono tabular-nums`}
                  />
                  <select
                    value={schoolSettingsForm.rocket_account_type || 'merchant'}
                    onChange={(e) =>
                      setSchoolSettingsForm({
                        ...schoolSettingsForm,
                        rocket_account_type: e.target.value as 'merchant' | 'personal' | 'agent',
                      })
                    }
                    className={`${erpSelect} w-28`}
                  >
                    <option value="merchant">Merchant</option>
                    <option value="personal">Personal</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className={erpLabel}>অভিভাবকদের জন্য পেমেন্ট নির্দেশনা (ঐচ্ছিক)</label>
              <textarea
                rows={2}
                value={schoolSettingsForm.payment_instructions_bn || ''}
                onChange={(e) =>
                  setSchoolSettingsForm({
                    ...schoolSettingsForm,
                    payment_instructions_bn: e.target.value,
                  })
                }
                placeholder="যেমন: পেমেন্ট করার সময় রেফারেন্সে শিক্ষার্থীর নাম লিখুন। অনলাইনে ফি পরিশোধ করলে স্কুলে মূল কাগজপত্র জমার সময় আর আবেদন ফি দিতে হবে না।"
                className={erpTextarea}
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                এখানে লেখা নির্দেশনা ভর্তি ফরমের &ldquo;অভিভাবকদের জন্য পেমেন্ট নির্দেশনা&rdquo; অংশে সকল অভিভাবকের জন্য সবসময় প্রদর্শিত হবে।
              </p>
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
                  placeholder="লোগো URL (যেমন: top4top.io বা Supabase Storage লিংক)..."
                  className={`${erpInput} font-mono text-[11px]`}
                />
                <input
                  type="file"
                  id="schoolLogoUploadInput"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleLogoFileUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="schoolLogoUploadInput" className={`${erpBtnSecondary} cursor-pointer inline-flex`}>
                    {isUploadingLogo ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isUploadingLogo ? 'আপলোড হচ্ছে...' : 'নতুন লোগো আপলোড'}</span>
                  </label>
                  <span className="text-[11px] text-[#64748B]">
                    সরাসরি আপলোডে ছবি অটো-কম্প্রেস হবে, অথবা top4top.io URL পেস্ট করতে পারেন।
                  </span>
                </div>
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

      {/* 1-Click Database Backup & Excel CSV Export */}
      <div className={`${erpCard} p-5 sm:p-6 space-y-4 text-xs`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#172033]">
            <Database className="w-4 h-4 text-[#15803D]" />
            <span>ডেটাবেজ ব্যাকআপ ও এক্সপোর্ট (১-ক্লিক CSV ডাউনলোড)</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Excel ও Google Sheets-এ বাংলা টেক্সটসহ খোলে (UTF-8)</span>
          </span>
        </div>

        <p className="text-[11px] text-[#64748B] leading-relaxed">
          ফ্রি ডেটাবেজ প্ল্যানে স্বয়ংক্রিয় ব্যাকআপ থাকে না। নিরাপত্তার জন্য প্রতি মাসে বা পরীক্ষার পর এখান থেকে মাত্র এক ক্লিকে শিক্ষার্থী, ভর্তি আবেদন, শিক্ষক ও ফি-এর সম্পূর্ণ রেকর্ড নিজের কম্পিউটার বা Google Drive-এ সংরক্ষণ করে রাখতে পারবেন।
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              key: 'students' as const,
              title: 'শিক্ষার্থী তালিকা',
              subtitle: 'সকল ভর্তিপ্রাপ্ত শিক্ষার্থীর মূল তথ্য',
              icon: GraduationCap,
            },
            {
              key: 'admissions' as const,
              title: `ভর্তি আবেদন (${admissions.length})`,
              subtitle: 'সকল অনলাইন ভর্তি আবেদন ও পেমেন্ট তথ্য',
              icon: FileSpreadsheet,
            },
            {
              key: 'teachers' as const,
              title: `শিক্ষক ও স্টাফ (${teachers.length})`,
              subtitle: 'সকল শিক্ষকের প্রোফাইল ও যোগাযোগ',
              icon: Users,
            },
            {
              key: 'fee_invoices' as const,
              title: 'বেতন ও ফি ইনভয়েস',
              subtitle: 'বকেয়া ও পরিশোধিত ফি-এর হিসাব',
              icon: Receipt,
            },
            {
              key: 'notices' as const,
              title: `নোটিশ আর্কাইভ (${notices.length})`,
              subtitle: 'সকল প্রকাশিত ও খসড়া নোটিশ',
              icon: Bell,
            },
          ].map((item) => {
            const Icon = item.icon;
            const isExporting = exportingKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                disabled={exportingKey !== null}
                onClick={() => handleExportCsv(item.key)}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-emerald-50/50 hover:border-emerald-600/40 text-left transition-colors disabled:opacity-60 cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#172033] truncate">{item.title}</div>
                    <div className="text-[11px] text-[#64748B] truncate">{item.subtitle}</div>
                  </div>
                </div>
                <div className="shrink-0 text-[#15803D]">
                  {isExporting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
