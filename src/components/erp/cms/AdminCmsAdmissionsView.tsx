'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Eye, Filter, GraduationCap, Search, Trash2, Wallet } from 'lucide-react';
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
import {
  EmptyState,
  ErpFilterTabs,
  PageHeader,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '../ui/ErpPrimitives';

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  paid: 'যাচাইকৃত (Paid)',
  pending: 'TrxID যাচাই বাকি',
  failed: 'TrxID বাতিল',
  unpaid: 'স্কুলে দেয় (Unpaid)',
  refunded: 'ফেরত (Refunded)',
};

const METHOD_LABEL: Record<string, string> = {
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  upay: 'উপায়',
  rocket: 'রকেট',
  school_office: 'স্কুল অফিস',
  offline_cash: 'স্কুল অফিস',
};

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

  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  const submittedOnlyCount = admissions.filter((a) => a.status === 'submitted').length;
  const underReviewOnlyCount = admissions.filter((a) => a.status === 'under_review').length;
  const submittedCount = submittedOnlyCount + underReviewOnlyCount;
  const pendingTrxCount = admissions.filter((a) => a.payment_status === 'pending').length;
  const approvedOnlyCount = admissions.filter((a) => a.status === 'approved').length;
  const enrolledOnlyCount = admissions.filter((a) => a.status === 'enrolled').length;
  const enrolledCount = approvedOnlyCount + enrolledOnlyCount;
  const rejectedCount = admissions.filter((a) => a.status === 'rejected').length;

  const statusTabs = useMemo(
    () => [
      { value: 'all', label: 'সকল আবেদন', count: admissions.length },
      { value: 'submitted', label: 'নতুন দাখিলকৃত', count: submittedOnlyCount },
      { value: 'under_review', label: 'পর্যালোচনাধীন', count: underReviewOnlyCount },
      { value: 'approved', label: 'অনুমোদিত', count: approvedOnlyCount },
      { value: 'enrolled', label: 'ভর্তি সম্পন্ন', count: enrolledOnlyCount },
      { value: 'rejected', label: 'বাতিল', count: rejectedCount },
    ],
    [admissions.length, submittedOnlyCount, underReviewOnlyCount, approvedOnlyCount, enrolledOnlyCount, rejectedCount]
  );

  const visibleAdmissions = useMemo(() => {
    if (paymentFilter === 'all') return adminFilteredAdmissions;
    return adminFilteredAdmissions.filter((app) => (app.payment_status || 'unpaid') === paymentFilter);
  }, [adminFilteredAdmissions, paymentFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`অনলাইন ভর্তি আবেদন ব্যবস্থাপনা (${admissions.length}টি)`}
        description="আবেদন যাচাই, বিকাশ/নগদ/উপায়/রকেট TrxID ভেরিফিকেশন, প্রাইভেট ডকুমেন্ট পর্যালোচনা এবং অনুমোদনের মাধ্যমে Student ID ও রোল নম্বর তৈরি করুন।"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="মোট আবেদন" value={admissions.length} icon={GraduationCap} />
        <StatCard label="পর্যালোচনাধীন / নতুন" value={submittedCount} tone="amber" icon={Eye} />
        <StatCard label="TrxID যাচাই বাকি" value={pendingTrxCount} tone="amber" icon={Wallet} />
        <StatCard label="অনুমোদিত / ভর্তি সম্পন্ন" value={enrolledCount} tone="green" icon={GraduationCap} />
      </div>

      <ErpFilterTabs
        tabs={statusTabs}
        value={admissionStatusFilter}
        onChange={setAdmissionStatusFilter}
      />

      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3`}>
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
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
          <select
            value={admissionStatusFilter}
            onChange={(e) => setAdmissionStatusFilter(e.target.value)}
            aria-label="আবেদন স্ট্যাটাস ফিল্টার"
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
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="পেমেন্ট স্ট্যাটাস ফিল্টার"
            className={`w-full sm:w-auto ${erpSelect}`}
          >
            <option value="all">সকল পেমেন্ট</option>
            <option value="pending">TrxID যাচাই বাকি (Pending)</option>
            <option value="paid">যাচাইকৃত (Paid)</option>
            <option value="unpaid">স্কুল অফিসে দেয় (Unpaid)</option>
            <option value="failed">বাতিল (Failed)</option>
          </select>
        </div>
      </div>

      {visibleAdmissions.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="কোনো ভর্তি আবেদন পাওয়া যায়নি"
          description="অনুসন্ধান বা ফিল্টার পরিবর্তন করুন অথবা নতুন আবেদনের জন্য অপেক্ষা করুন।"
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {visibleAdmissions.map((app) => {
              const payStatus = app.payment_status || 'unpaid';
              const methodText = app.payment_method ? METHOD_LABEL[app.payment_method] || app.payment_method : 'স্কুল অফিস';
              return (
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

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge tone={getSemanticTone(payStatus)}>
                        {PAYMENT_STATUS_LABEL[payStatus] || payStatus}
                      </StatusBadge>
                      <span className="text-[#475569] font-medium">{methodText}</span>
                    </div>
                    {app.transaction_id ? (
                      <span className="font-mono font-bold text-[#0F2C59]">Trx: {app.transaction_id}</span>
                    ) : (
                      <span className="text-[#64748B]">
                        {Number(app.payment_amount || 0) > 0 ? `৳${app.payment_amount}` : 'ফি অফিসে'}
                      </span>
                    )}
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
                    <button type="button" onClick={() => setViewingAdmission(app)} className={erpBtnGhost} title="বিস্তারিত ও পেমেন্ট যাচাই">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDeletingAdmission(app)} className={erpBtnDangerSoft} title="মুছুন">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={`hidden md:block ${erpTableWrap}`}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>ট্র্যাকিং নম্বর</th>
                  <th className={erpTh}>শিক্ষার্থীর নাম</th>
                  <th className={erpTh}>শ্রেণি ও শাখা</th>
                  <th className={erpTh}>অভিভাবক ফোন</th>
                  <th className={erpTh}>পেমেন্ট ও TrxID</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {visibleAdmissions.map((app) => {
                  const payStatus = app.payment_status || 'unpaid';
                  const methodText = app.payment_method ? METHOD_LABEL[app.payment_method] || app.payment_method : 'স্কুল অফিস';
                  return (
                    <tr key={app.id} className={erpTr}>
                      <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                        <div>{app.application_no}</div>
                        <div className="text-[11px] font-normal text-[#64748B]">
                          {app.submission_date ? new Date(app.submission_date).toLocaleDateString('bn-BD') : '—'}
                        </div>
                      </td>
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
                      <td className={erpTd}>
                        <div className="space-y-1">
                          <StatusBadge tone={getSemanticTone(payStatus)}>
                            {PAYMENT_STATUS_LABEL[payStatus] || payStatus}
                          </StatusBadge>
                          <div className="text-[11px] text-[#475569] flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium">{methodText}</span>
                            {Number(app.payment_amount || 0) > 0 && (
                              <span className="font-mono tabular-nums">· ৳{app.payment_amount}</span>
                            )}
                          </div>
                          {app.transaction_id && (
                            <div className="text-[11px] font-mono font-semibold text-[#0F2C59]">
                              TrxID: {app.transaction_id}
                            </div>
                          )}
                        </div>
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
                          <button type="button" onClick={() => setViewingAdmission(app)} className={erpBtnGhost} title="আবেদন পর্যালোচনা ও পেমেন্ট যাচাই">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeletingAdmission(app)} className={erpBtnDangerSoft} title="মুছুন">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
