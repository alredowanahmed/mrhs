'use client';

import React from 'react';
import Image from 'next/image';
import { Printer, CheckCircle2, RotateCcw } from 'lucide-react';

export interface AdmissionReceiptData {
  application_no: string;
  academic_year?: number;
  student_name_bn: string;
  student_name_en: string;
  applying_for_class: string;
  desired_stream?: string | null;
  gender: string;
  date_of_birth: string;
  birth_registration_no: string;
  guardian_name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  guardian_phone: string;
  present_address?: string | null;
  previous_school_name?: string | null;
  previous_exam_gpa?: string | null;
  student_photo_url?: string | null;
  status?: string;
  payment_status?: string;
  payment_amount?: number;
  payment_method?: string | null;
  transaction_id?: string | null;
  payment_sender_number?: string | null;
  paid_at?: string | null;
  submission_date?: string;
}

interface AdmissionReceiptProps {
  data: AdmissionReceiptData;
  isEn?: boolean;
  onNewApplication?: () => void;
  newActionLabel?: string;
}

const STATUS_LABELS: Record<string, { bn: string; en: string }> = {
  submitted: { bn: 'আবেদন গৃহীত হয়েছে', en: 'Submitted' },
  under_review: { bn: 'যাচাই প্রক্রিয়াধীন', en: 'Under Review' },
  verified: { bn: 'কাগজপত্র যাচাইকৃত', en: 'Verified' },
  approved: { bn: 'ভর্তির জন্য অনুমোদিত', en: 'Approved' },
  rejected: { bn: 'বাতিলকৃত', en: 'Rejected' },
};

const PAYMENT_LABELS: Record<string, { bn: string; en: string }> = {
  unpaid: {
    bn: 'অপরিশোধিত — স্কুল কাউন্টারে নগদ প্রদেয় (Payable at School Counter)',
    en: 'Unpaid — Payable at School Counter',
  },
  pending: {
    bn: 'অনলাইন পেমেন্ট যাচাই অপেক্ষমাণ (Pending Verification)',
    en: 'Online Payment Pending Verification',
  },
  paid: {
    bn: 'পরিশোধিত (Verified Paid)',
    en: 'Verified Paid',
  },
  failed: {
    bn: 'পেমেন্ট যাচাই ব্যর্থ (দয়া করে সঠিক TrxID দিন বা অফিসে পরিশোধ করুন)',
    en: 'Payment Verification Failed (Please resubmit TrxID or pay at office)',
  },
  refunded: { bn: 'ফেরতকৃত', en: 'Refunded' },
};

export function AdmissionReceipt({
  data,
  isEn = false,
  onNewApplication,
  newActionLabel,
}: AdmissionReceiptProps) {
  const statusInfo = STATUS_LABELS[data.status || 'submitted'] || STATUS_LABELS.submitted;
  const paymentInfo = PAYMENT_LABELS[data.payment_status || 'unpaid'] || PAYMENT_LABELS.unpaid;
  const fatherDisplay = data.father_name || data.guardian_name || '—';
  const genderDisplay =
    data.gender === 'female'
      ? isEn
        ? 'Female'
        : 'ছাত্রী (Female)'
      : isEn
      ? 'Male'
      : 'ছাত্র (Male)';
  const formattedDate = data.submission_date
    ? new Date(data.submission_date).toLocaleDateString(isEn ? 'en-GB' : 'bn-BD', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : new Date().toLocaleDateString(isEn ? 'en-GB' : 'bn-BD', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div
      id="printable-admission-receipt"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm max-w-3xl mx-auto text-slate-900"
    >
      {/* Institutional Receipt Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="relative w-12 h-12 flex-shrink-0">
            <Image
              src="https://e.top4top.io/p_39650apt91.png"
              alt="Madanpur Rahmania High School Crest"
              fill
              sizes="48px"
              referrerPolicy="no-referrer"
              className="object-contain"
            />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">
              {isEn
                ? 'EIIN: 112380 · Est. 1937 · Bandar, Narayanganj'
                : 'EIIN: ১১২৩৮০ · স্থাপিত: ১৯৩৭ খ্রি. · বন্দর, নারায়ণগঞ্জ'}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#0F2C59]">
              {isEn ? 'Madanpur Rahmania High School' : 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়'}
            </h3>
            <p className="text-xs text-slate-600">
              {isEn
                ? `Online Admission Receipt · Session ${data.academic_year || 2026}`
                : `অনলাইন ভর্তি আবেদন রসিদ · শিক্ষাবর্ষ ${data.academic_year || 2026}`}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            {isEn ? 'Tracking ID' : 'ট্র্যাকিং নম্বর'}
          </div>
          <div className="font-mono tabular-nums text-lg sm:text-xl font-bold text-[#0F2C59]">
            {data.application_no}
          </div>
        </div>
      </div>

      {/* Confirmation Banner Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-slate-100 text-xs">
        <div className="flex items-center gap-2 text-emerald-800 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
          <span>{isEn ? statusInfo.en : statusInfo.bn}</span>
        </div>
        <div className="text-slate-500 font-mono tabular-nums">
          {isEn ? 'Date:' : 'জমাদানের তারিখ:'} {formattedDate}
        </div>
      </div>

      {/* Applicant Details + Photo */}
      <div className="py-6 flex flex-col sm:flex-row gap-6 items-start">
        <div className="relative w-24 h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex-shrink-0 flex items-center justify-center">
          {data.student_photo_url ? (
            <Image
              src={data.student_photo_url}
              alt={data.student_name_en}
              fill
              sizes="96px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          ) : (
            <span className="text-[11px] text-slate-400 text-center px-2">
              {isEn ? 'No Photo' : 'ছবি নেই'}
            </span>
          )}
        </div>

        <dl className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs sm:text-sm w-full">
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Student Name (Bangla)' : 'শিক্ষার্থীর নাম (বাংলা)'}
            </dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{data.student_name_bn}</dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Student Name (English)' : 'শিক্ষার্থীর নাম (ইংরেজি)'}
            </dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{data.student_name_en}</dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Applying Class' : 'ভর্তিচ্ছু শ্রেণি'}
            </dt>
            <dd className="font-semibold text-slate-900 mt-0.5">
              {data.applying_for_class}
              {data.desired_stream && data.desired_stream !== 'General'
                ? ` · ${data.desired_stream}`
                : ''}
            </dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Date of Birth · Gender' : 'জন্ম তারিখ · লিঙ্গ'}
            </dt>
            <dd className="text-slate-900 mt-0.5">
              <span className="font-mono tabular-nums">{data.date_of_birth}</span> · {genderDisplay}
            </dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Birth Registration No.' : 'জন্ম নিবন্ধন নম্বর'}
            </dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              {data.birth_registration_no}
            </dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Guardian Mobile' : 'অভিভাবকের মোবাইল'}
            </dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              {data.guardian_phone}
            </dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? "Father's Name" : 'পিতার নাম'}
            </dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{fatherDisplay}</dd>
          </div>
          <div className="border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">
              {isEn ? "Mother's Name" : 'মাতার নাম'}
            </dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{data.mother_name || '—'}</dd>
          </div>
          {data.present_address && (
            <div className="sm:col-span-2 border-b border-slate-100 pb-2">
              <dt className="text-xs text-slate-500">
                {isEn ? 'Present Address / Location' : 'বর্তমান ঠিকানা / অবস্থান'}
              </dt>
              <dd className="text-slate-900 mt-0.5">{data.present_address}</dd>
            </div>
          )}
          {(data.previous_school_name || data.previous_exam_gpa) && (
            <div className="sm:col-span-2 border-b border-slate-100 pb-2">
              <dt className="text-xs text-slate-500">
                {isEn ? 'Previous School & Result' : 'পূর্ববর্তী বিদ্যালয় ও ফলাফল'}
              </dt>
              <dd className="text-slate-900 mt-0.5">
                {data.previous_school_name || '—'}
                {data.previous_exam_gpa ? ` · GPA/ফলাফল: ${data.previous_exam_gpa}` : ''}
              </dd>
            </div>
          )}
          <div className="sm:col-span-2 pt-1">
            <dt className="text-xs text-slate-500">
              {isEn ? 'Fee / Payment Status' : 'আবেদন ফি / পেমেন্ট অবস্থা'}
            </dt>
            <dd className="mt-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    data.payment_status === 'paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : data.payment_status === 'pending'
                      ? 'bg-amber-100 text-amber-800'
                      : data.payment_status === 'failed'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isEn ? paymentInfo.en : paymentInfo.bn}
                </span>
                {typeof data.payment_amount === 'number' && data.payment_amount > 0 && (
                  <span className="font-mono font-bold text-slate-900 tabular-nums text-xs">
                    ৳{data.payment_amount}
                  </span>
                )}
              </div>
              {(data.payment_method || data.transaction_id || data.payment_sender_number) && (
                <div className="text-xs text-slate-600 font-mono tabular-nums flex flex-wrap gap-x-4 gap-y-1">
                  {data.payment_method && (
                    <span>
                      {isEn ? 'Method:' : 'মাধ্যম:'}{' '}
                      <strong className="uppercase text-slate-800">
                        {data.payment_method === 'school_office'
                          ? isEn
                            ? 'School-Counter Cash'
                            : 'স্কুল কাউন্টারে নগদ'
                          : data.payment_method === 'bkash'
                          ? isEn
                            ? 'bKash'
                            : 'বিকাশ (bKash)'
                          : data.payment_method === 'nagad'
                          ? isEn
                            ? 'Nagad'
                            : 'নগদ (Nagad)'
                          : data.payment_method === 'upay'
                          ? isEn
                            ? 'Upay'
                            : 'উপায় (Upay)'
                          : data.payment_method === 'rocket'
                          ? isEn
                            ? 'Rocket'
                            : 'রকেট (Rocket)'
                          : data.payment_method}
                      </strong>
                    </span>
                  )}
                  {data.transaction_id && (
                    <span>
                      TrxID: <strong className="text-[#0F2C59]">{data.transaction_id}</strong>
                    </span>
                  )}
                  {data.payment_sender_number && (
                    <span>
                      {isEn ? 'Sender:' : 'প্রেরক:'}{' '}
                      <strong className="text-slate-800">{data.payment_sender_number}</strong>
                    </span>
                  )}
                </div>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Footer Note & Actions */}
      <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-500 max-w-md leading-relaxed">
          {isEn
            ? 'Please preserve this tracking ID and bring printed receipt with original Birth Certificate & school documents during final verification.'
            : 'অনুগ্রহ করে এই ট্র্যাকিং নম্বর ও প্রিন্ট কপিটি সংরক্ষণ করুন এবং চূড়ান্ত ভর্তির সময় মূল কাগজপত্রসহ বিদ্যালয় কার্যালয়ে উপস্থিত থাকুন।'}
        </p>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isEn ? 'Print / Save PDF' : 'রসিদ প্রিন্ট / PDF'}</span>
          </button>

          {onNewApplication && (
            <button
              type="button"
              onClick={onNewApplication}
              className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-4 py-2.5 rounded-xl text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {newActionLabel || (isEn ? 'New Application' : 'নতুন আবেদন')}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
