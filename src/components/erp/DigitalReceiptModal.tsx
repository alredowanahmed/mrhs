'use client';

import React from 'react';
import Image from 'next/image';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { FeeInvoice, PaymentTransaction } from '@/types/erp';

interface DigitalReceiptModalProps {
  transaction: PaymentTransaction;
  invoice?: FeeInvoice | null;
  studentName?: string;
  studentCode?: string;
  onClose: () => void;
}

export function DigitalReceiptModal({
  transaction,
  invoice,
  studentName,
  studentCode,
  onClose,
}: DigitalReceiptModalProps) {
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
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>ডিজিটাল পেমেন্ট রসিদ (Verified Receipt)</span>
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

        <div className="p-6 space-y-5 text-slate-900">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="relative w-12 h-12 shrink-0">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt="School Crest"
                fill
                sizes="48px"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            </div>
            <div>
              <h3 className="font-bold text-[#0F2C59] text-base">
                মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
              </h3>
              <p className="text-[11px] text-slate-500">
                EIIN: 112380 · মদনপুর, বন্দর, নারায়ণগঞ্জ · অফিসিয়াল ফি রসিদ
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs">
            <span className="font-bold text-emerald-800">
              {transaction.verified_server_side
                ? 'সার্ভার-যাচাইকৃত পরিশোধ (VERIFIED PAID)'
                : transaction.status.toUpperCase()}
            </span>
            <span className="font-mono font-bold text-emerald-900">
              {transaction.receipt_no || transaction.tran_id}
            </span>
          </div>

          <div className="space-y-2.5 text-xs border border-slate-200 rounded-xl p-4 bg-slate-50">
            {studentName && (
              <div className="flex justify-between">
                <span className="text-slate-500">শিক্ষার্থী:</span>
                <span className="font-bold text-slate-900">
                  {studentName} {studentCode ? `(${studentCode})` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">বিবরণ / চালান:</span>
              <span className="font-semibold text-slate-900 text-right">
                {invoice?.title_bn || 'বিদ্যালয় ফি'}
              </span>
            </div>
            {invoice?.invoice_no && (
              <div className="flex justify-between">
                <span className="text-slate-500">চালান নম্বর (Invoice):</span>
                <span className="font-mono font-semibold">{invoice.invoice_no}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">ট্রানজেকশন আইডি:</span>
              <span className="font-mono font-semibold">{transaction.tran_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">মাধ্যম (Gateway):</span>
              <span className="uppercase font-bold text-[#0F2C59]">{transaction.gateway}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">যাচাইয়ের সময়:</span>
              <span className="font-mono">
                {new Date(transaction.verified_at || transaction.created_at).toLocaleString('en-GB')}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-slate-300 text-sm">
              <span className="font-bold text-slate-800">মোট পরিশোধিত পরিমাণ:</span>
              <span className="font-mono font-bold text-emerald-700">
                ৳ {Number(transaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            এই ডিজিটাল রসিদটি বিদ্যালয়ের ইআরপি সিস্টেম থেকে স্বয়ংক্রিয়ভাবে সার্ভার-যাচাইয়ের মাধ্যমে ইস্যুকৃত।
          </p>
        </div>
      </div>
    </div>
  );
}
