'use client';

import React from 'react';
import Image from 'next/image';
import { Printer, X, QrCode, ShieldCheck } from 'lucide-react';
import { QrCodeSvg } from './QrCodeSvg';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import type { StudentRecord } from '@/types/erp';

interface StudentIdCardModalProps {
  student: StudentRecord;
  classLabel?: string;
  sectionLabel?: string;
  sessionName?: string;
  rollNumber?: number | null;
  guardianPhone?: string | null;
  onClose: () => void;
}

export function StudentIdCardModal({
  student,
  classLabel,
  sectionLabel,
  sessionName,
  rollNumber,
  guardianPhone,
  onClose,
}: StudentIdCardModalProps) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mrhs.edu.bd';
  const verifyUrl = `${origin}/verify?code=${encodeURIComponent(
    student.qr_token || student.student_code
  )}`;
  const photoUrl = resolveStorageUrl(student.photo_url);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <QrCode className="w-4 h-4 text-[#15803D]" />
            <span>ডিজিটাল স্টুডেন্ট আইডি কার্ড (QR ID)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable ID Card Surface */}
        <div className="p-6 bg-[#F5F7FA] flex justify-center">
          <div className="w-full max-w-sm bg-white rounded-2xl border-2 border-[#15803D] overflow-hidden shadow-md">
            {/* Header Banner */}
            <div className="bg-[#15803D] text-white px-4 py-3 flex items-center gap-3 border-b border-[#166534]">
              <div className="relative w-10 h-10 shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="School Crest"
                  fill
                  sizes="40px"
                  referrerPolicy="no-referrer"
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                </div>
                <div className="text-[10px] text-amber-300 font-semibold">
                  EIIN: 112380 · বন্দর, নারায়ণগঞ্জ · স্থাপিত: ১৯৩৭
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-4">
                <div className="relative w-20 h-24 rounded-xl overflow-hidden border-2 border-slate-200 bg-slate-50 shrink-0 flex items-center justify-center">
                  {photoUrl ? (
                    <Image
                      src={photoUrl}
                      alt={student.full_name_en}
                      fill
                      sizes="80px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400 text-center px-1">Photo</span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    <span>STUDENT IDENTITY CARD</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {student.full_name_bn}
                  </h3>
                  <div className="text-xs font-semibold text-slate-600">{student.full_name_en}</div>
                  <div className="text-xs font-mono font-bold text-[#0F2C59]">
                    ID: {student.student_code}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-xl p-3 border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[10px]">শ্রেণি (Class)</span>
                  <span className="font-bold text-slate-900">{classLabel || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">শাখা ও রোল (Roll)</span>
                  <span className="font-bold text-slate-900">
                    {sectionLabel ? `${sectionLabel} · ` : ''}
                    {rollNumber ? `#${rollNumber}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">শিক্ষাবর্ষ (Session)</span>
                  <span className="font-semibold text-slate-800">{sessionName || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">রক্তের গ্রুপ (Blood)</span>
                  <span className="font-bold text-rose-700">{student.blood_group || 'N/A'}</span>
                </div>
                {(guardianPhone || student.phone) && (
                  <div className="col-span-2">
                    <span className="text-slate-500 block text-[10px]">জরুরি যোগাযোগ</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {guardianPhone || student.phone}
                    </span>
                  </div>
                )}
              </div>

              {/* QR Code Verification Footer */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="border border-slate-200 rounded-lg p-1 bg-white">
                  <QrCodeSvg value={verifyUrl} size={76} />
                </div>
                <div className="flex-1 text-right space-y-2">
                  <div className="text-[10px] text-slate-500">
                    যাচাই করতে QR স্ক্যান করুন অথবা <span className="font-mono text-[#0F2C59] font-semibold">/verify</span>-এ আইডি ও জন্ম তারিখ দিন:
                    <div className="font-mono text-[#0F2C59] font-semibold truncate">
                      {student.student_code}
                    </div>
                  </div>
                  <div className="pt-3">
                    <div className="w-28 ml-auto border-t border-slate-400 pt-0.5 text-[10px] font-semibold text-slate-700">
                      প্রধান শিক্ষক
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
