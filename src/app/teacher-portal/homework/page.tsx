'use client';

import React from 'react';
import { BookMarked, ExternalLink, Plus, Upload } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { EmptyState, PageHeader, SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpInput,
  erpLabel,
  erpSelect,
  erpSubCard,
  erpTextarea,
} from '@/components/erp/ui/erp-styles';

export default function TeacherHomeworkPage() {
  const {
    classes,
    subjects,
    homeworks,
    hwForm,
    setHwForm,
    isUploadingHw,
    handleUploadHwAttachment,
    handleCreateHomework,
    handleCloseHomework,
  } = useTeacherPortal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="বাড়ির কাজ (Homework) ব্যবস্থাপনা"
        description="শিক্ষার্থীদের জন্য নতুন বাড়ির কাজ ও অ্যাসাইনমেন্ট প্রকাশ করুন এবং সংযুক্তি আপলোড করুন"
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <SectionCard
          title="নতুন বাড়ির কাজ দিন"
          subtitle="শ্রেণি ও বিষয় নির্বাচন করে প্রকাশ করুন"
          className="lg:col-span-2"
        >
          <form onSubmit={handleCreateHomework} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={erpLabel}>শ্রেণি</label>
                <select
                  value={hwForm.class_id}
                  onChange={(e) => setHwForm({ ...hwForm, class_id: e.target.value })}
                  className={`${erpSelect} w-full`}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_bn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={erpLabel}>বিষয়</label>
                <select
                  value={hwForm.subject_id}
                  onChange={(e) => setHwForm({ ...hwForm, subject_id: e.target.value })}
                  className={`${erpSelect} w-full`}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_bn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={erpLabel}>শিরোনাম *</label>
              <input
                type="text"
                required
                placeholder="যেমন: অধ্যায় ৪ অনুশীলনী সমাধান"
                value={hwForm.title_bn}
                onChange={(e) => setHwForm({ ...hwForm, title_bn: e.target.value })}
                className={erpInput}
              />
            </div>

            <div>
              <label className={erpLabel}>বিস্তারিত নির্দেশনা</label>
              <textarea
                rows={4}
                placeholder="শিক্ষার্থীদের জন্য নির্দেশাবলি লিখুন..."
                value={hwForm.description}
                onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
                className={erpTextarea}
              />
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label className={erpLabel}>জমার শেষ তারিখ</label>
                <input
                  type="date"
                  value={hwForm.due_date}
                  onChange={(e) => setHwForm({ ...hwForm, due_date: e.target.value })}
                  className={`${erpInput} w-auto`}
                />
              </div>

              <label className={erpBtnSecondary}>
                <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                <span>{isUploadingHw ? 'আপলোড হচ্ছে...' : 'PDF / ফাইল সংযুক্তি'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadHwAttachment(f);
                    e.target.value = '';
                  }}
                />
              </label>

              <button type="submit" className={`${erpBtnPrimary} ml-auto`}>
                <Plus className="w-3.5 h-3.5" />
                <span>প্রকাশ করুন</span>
              </button>
            </div>
            {hwForm.attachment_url && (
              <div className="text-[11px] text-[#16A34A] font-medium">
                সংযুক্তি যুক্ত হয়েছে।
              </div>
            )}
          </form>
        </SectionCard>

        <SectionCard
          title={`প্রকাশিত বাড়ির কাজ (${homeworks.length})`}
          subtitle="চলমান এবং বন্ধকৃত অ্যাসাইনমেন্টসমূহ"
          className="lg:col-span-3"
        >
          {homeworks.length === 0 ? (
            <EmptyState
              icon={BookMarked}
              title="কোনো বাড়ির কাজ নেই"
              description="বাম পাশের ফর্ম ব্যবহার করে প্রথম বাড়ির কাজ প্রকাশ করুন।"
            />
          ) : (
            <div className="space-y-3">
              {homeworks.map((hw) => {
                const cls = classes.find((c) => c.id === hw.class_id);
                const sub = subjects.find((s) => s.id === hw.subject_id);
                return (
                  <div key={hw.id} className={`${erpSubCard} p-4 space-y-2`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#172033]">{hw.title_bn}</h3>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {cls?.name_bn || 'শ্রেণি'} · {sub?.name_bn || 'বিষয়'} · শেষ তারিখ:{' '}
                          <span className="font-mono tabular-nums">{hw.due_date}</span>
                        </div>
                      </div>
                      <StatusBadge tone={hw.status === 'published' ? 'success' : 'neutral'}>
                        {hw.status === 'published' ? 'প্রকাশিত' : 'বন্ধ'}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">{hw.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                      {sanitizeHttpUrl(hw.attachment_url) ? (
                        <a
                          href={sanitizeHttpUrl(hw.attachment_url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>সংযুক্ত ফাইল দেখুন</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#94A3B8]">কোনো ফাইল সংযুক্ত নেই</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCloseHomework(hw)}
                        className={erpBtnSecondary}
                      >
                        {hw.status === 'published' ? 'বন্ধ করুন' : 'পুনরায় চালু করুন'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
