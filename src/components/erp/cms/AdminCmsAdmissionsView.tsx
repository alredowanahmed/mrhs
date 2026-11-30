'use client';

import React from 'react';
import Image from 'next/image';
import { Eye, Filter, GraduationCap, Search, Trash2 } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpCard,
  erpInput,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatCard, StatusBadge, getSemanticTone } from '../ui/ErpPrimitives';

export function AdminCmsAdmissionsView() {
  const {
    admissions,
    adminFilteredAdmissions,
    admissionSearch,
    setAdmissionSearch,
    admissionStatusFilter,
    setAdmissionStatusFilter,
    setViewingAdmission,
    setDeletingAdmission,
    handleUpdateAdmissionStatus,
  } = useAdminPortal();

  const submittedCount = admissions.filter((a) => a.status === 'submitted' || a.status === 'under_review').length;
  const enrolledCount = admissions.filter((a) => a.status === 'enrolled' || a.status === 'approved').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`অনলাইন ভর্তি আবেদন ব্যবস্থাপনা (${admissions.length}টি)`}
        description="আবেদন যাচাই, রিভিউ নোট, প্রাইভেট ডকুমেন্ট পর্যালোচনা এবং অনুমোদনের মাধ্যমে Student ID ও রোল নম্বর তৈরি করুন।"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="মোট আবেদন" value={admissions.length} icon={GraduationCap} />
        <StatCard label="পর্যালোচনাধীন / নতুন" value={submittedCount} tone="amber" icon={Eye} />
        <StatCard label="অনুমোদিত / ভর্তি সম্পন্ন" value={enrolledCount} tone="green" icon={GraduationCap} />
      </div>

      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={admissionSearch}
            onChange={(e) => setAdmissionSearch(e.target.value)}
            placeholder="ট্র্যাকিং নম্বর, শিক্ষার্থীর নাম, ফোন বা শ্রেণি দিয়ে খুঁজুন..."
            className={`pl-9 ${erpInput}`}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
          <select
            value={admissionStatusFilter}
            onChange={(e) => setAdmissionStatusFilter(e.target.value)}
            className={`w-full sm:w-auto ${erpSelect}`}
          >
            <option value="all">সকল আবেদন</option>
            <option value="submitted">দাখিলকৃত (Submitted)</option>
            <option value="under_review">পর্যালোচনাধীন (Under Review)</option>
            <option value="verified">যাচাইকৃত (Verified)</option>
            <option value="payment_pending">ফি অপেক্ষমাণ (Payment Pending)</option>
            <option value="approved">অনুমোদিত (Approved)</option>
            <option value="enrolled">ভর্তি সম্পন্ন (Enrolled)</option>
            <option value="rejected">বাতিল (Rejected)</option>
          </select>
        </div>
      </div>

      {adminFilteredAdmissions.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="কোনো ভর্তি আবেদন পাওয়া যায়নি"
          description="অনুসন্ধান বা ফিল্টার পরিবর্তন করুন অথবা নতুন আবেদনের জন্য অপেক্ষা করুন।"
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {adminFilteredAdmissions.map((app) => (
              <div key={app.id} className={`${erpCard} p-4 space-y-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0">
                      {resolveStorageUrl(app.student_photo_url) ? (
                        <Image
                          src={resolveStorageUrl(app.student_photo_url) || ''}
                          alt={app.student_name_bn}
                          width={40}
                          height={40}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GraduationCap className="w-4 h-4 text-[#15803D]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#172033] truncate">{app.student_name_bn}</div>
                      <div className="text-[11px] font-mono text-[#15803D] font-bold">{app.application_no}</div>
                    </div>
                  </div>
                  <StatusBadge tone={getSemanticTone(app.status)}>{app.status || 'submitted'}</StatusBadge>
                </div>

                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-semibold text-[#172033]">
                    {app.applying_for_class} {app.desired_stream ? `(${app.desired_stream})` : ''}
                  </span>
                  <span className="font-mono tabular-nums">{app.guardian_phone}</span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                  <select
                    value={app.status || 'submitted'}
                    onChange={(e) => handleUpdateAdmissionStatus(app.id, e.target.value)}
                    className={`flex-1 ${erpSelect}`}
                  >
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="verified">Verified</option>
                    <option value="payment_pending">Payment Pending</option>
                    <option value="approved">Approved</option>
                    <option value="enrolled">Enrolled</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <button type="button" onClick={() => setViewingAdmission(app)} className={erpBtnGhost} title="বিস্তারিত দেখুন">
                    <Eye className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setDeletingAdmission(app)} className={erpBtnDangerSoft} title="মুছুন">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className={`hidden md:block ${erpTableWrap}`}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>ট্র্যাকিং নম্বর</th>
                  <th className={erpTh}>শিক্ষার্থীর নাম</th>
                  <th className={erpTh}>শ্রেণি ও শাখা</th>
                  <th className={erpTh}>অভিভাবক ফোন</th>
                  <th className={erpTh}>দাখিলের তারিখ</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {adminFilteredAdmissions.map((app) => (
                  <tr key={app.id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>{app.application_no}</td>
                    <td className={erpTd}>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0">
                          {resolveStorageUrl(app.student_photo_url) ? (
                            <Image
                              src={resolveStorageUrl(app.student_photo_url) || ''}
                              alt={app.student_name_bn}
                              width={36}
                              height={36}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <GraduationCap className="w-4 h-4 text-[#15803D]" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-[#172033]">{app.student_name_bn}</div>
                          <div className="text-[11px] text-[#64748B]">{app.student_name_en}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`${erpTd} font-semibold text-[#172033]`}>
                      {app.applying_for_class} {app.desired_stream ? `(${app.desired_stream})` : ''}
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums`}>{app.guardian_phone}</td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                      {app.submission_date ? new Date(app.submission_date).toLocaleDateString('bn-BD') : '—'}
                    </td>
                    <td className={erpTd}>
                      <select
                        value={app.status || 'submitted'}
                        onChange={(e) => handleUpdateAdmissionStatus(app.id, e.target.value)}
                        className={erpSelect}
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="verified">Verified</option>
                        <option value="payment_pending">Payment Pending</option>
                        <option value="approved">Approved</option>
                        <option value="enrolled">Enrolled</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setViewingAdmission(app)} className={erpBtnGhost} title="আবেদন পর্যালোচনা">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingAdmission(app)} className={erpBtnDangerSoft} title="মুছুন">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
