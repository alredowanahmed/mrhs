'use client';

import React, { useEffect, useState } from 'react';
import { Download, Phone, QrCode, ReceiptText, ShieldCheck } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { erpBtnPrimary, erpBtnSecondary, erpInput, erpSubCard } from '@/components/erp/ui/erp-styles';
import { StatusBadge } from '@/components/erp/ui/ErpPrimitives';

interface BanglaQrPayload {
  enabled: boolean;
  isDynamic?: boolean;
  amount?: number;
  invoiceNo?: string;
  merchantName?: string;
  bankName?: string | null;
  qrDataUrl?: string | null;
  staticImageUrl?: string | null;
}

export function StudentBanglaQrTab({
  invoiceId,
  dueAmount,
  onSubmitted,
  onToast,
}: {
  invoiceId: string;
  dueAmount: number;
  onSubmitted: () => Promise<void> | void;
  onToast: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [qrInfo, setQrInfo] = useState<BanglaQrPayload | null>(null);
  const [referenceId, setReferenceId] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(
          `/api/payments/banglaqr/qr?invoiceId=${encodeURIComponent(invoiceId)}`,
          { headers, cache: 'no-store' }
        );
        if (active && res.ok) {
          setQrInfo((await res.json()) as BanglaQrPayload);
        }
      } catch {
        // non-blocking
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = payerPhone.replace(/[\s\-()]+/g, '').replace(/^\+?88(?=01)/, '');
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      onToast('সঠিক ১১ ডিজিটের ফোন নাম্বার দিন (যেমন: 01XXXXXXXXX)।');
      return;
    }

    setSubmitting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/payments/banglaqr/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          invoiceId,
          referenceId: referenceId.trim().toUpperCase(),
          payerPhone: cleanPhone,
          payerApp: 'BanglaQR',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || 'বাংলা কিউআর পেমেন্ট তথ্য জমা দেওয়া যায়নি।');
        return;
      }
      onToast(json.message || 'বাংলা কিউআর পেমেন্ট তথ্য সফলভাবে জমা হয়েছে।');
      setReferenceId('');
      setPayerPhone('');
      await onSubmitted();
    } catch {
      onToast('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`${erpSubCard} p-6 text-center text-xs text-[#64748B]`}>
        বাংলা কিউআর কোড লোড হচ্ছে...
      </div>
    );
  }

  if (!qrInfo?.enabled || (!qrInfo.qrDataUrl && !qrInfo.staticImageUrl)) {
    return (
      <div className={`${erpSubCard} p-5 bg-[#FFFBEB] border-[#FDE68A] text-[#92400E] text-xs space-y-1.5`}>
        <div className="font-bold text-sm">বাংলা কিউআর এখনো চালু হয়নি</div>
        <p className="leading-relaxed">
          বিদ্যালয়ের অ্যাডমিন প্যানেলের <strong>পেমেন্ট ও রসিদ</strong> পাতায় BanglaQR EMV স্ট্রিং
          অথবা QR কোডের ছবি যুক্ত করে চালু করলে এখানে পেমেন্টের জন্য QR কোড দেখা যাবে।
        </p>
      </div>
    );
  }

  const displaySrc = qrInfo.qrDataUrl || qrInfo.staticImageUrl || '';

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC]">
        <div className="bg-white p-3.5 rounded-2xl border border-[#E2E8F0] shadow-sm shrink-0 text-center space-y-2">
          <div className="text-xs font-extrabold text-[#DC2626] tracking-wide flex items-center justify-center gap-1.5">
            <QrCode className="w-4 h-4" />
            <span>BanglaQR</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displaySrc}
            alt="BanglaQR পেমেন্ট কোড"
            className="w-48 h-48 object-contain mx-auto"
          />
          {qrInfo.qrDataUrl && (
            <a
              href={qrInfo.qrDataUrl}
              download={`MRHS-BanglaQR-${qrInfo.invoiceNo || invoiceId.slice(0, 6)}.png`}
              className={`${erpBtnSecondary} min-h-[32px] px-3 py-1.5 text-[11px] w-full justify-center`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>QR ডাউনলোড</span>
            </a>
          )}
        </div>

        <div className="space-y-3 flex-1 min-w-0 text-center sm:text-left">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-[#0F2C59]">
              বাংলা কিউআর পেমেন্ট করতে নিচের QR কোড স্ক্যান করুন
            </h4>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="text-xs font-semibold text-[#334155]">
                {qrInfo.merchantName || 'Madanpur Rahmania High School'}
              </span>
              <StatusBadge tone="success">
                {qrInfo.isDynamic ? 'টাকার পরিমাণ অটো-লকড' : 'স্ট্যাটিক QR'}
              </StatusBadge>
            </div>
            {qrInfo.bankName && (
              <div className="text-[11px] text-[#64748B]">
                ব্যাংক / প্রতিষ্ঠান: <strong className="text-[#334155]">{qrInfo.bankName}</strong>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] space-y-1.5 text-[#334155] leading-relaxed">
            <div>
              পরিশোধযোগ্য ফি:{' '}
              <strong className="font-mono text-base font-extrabold text-[#15803D] tabular-nums">
                ৳{dueAmount.toLocaleString('en-US')}
              </strong>
            </div>
            <p className="text-[11px] text-[#64748B]">
              যেকোনো বাংলা কিউআর সমর্থিত ব্যাংক বা মোবাইল অ্যাপ দিয়ে স্ক্যান করে ফি পরিশোধ করুন।
              এরপর নিচে আপনার <strong>ট্রানজেকশন আইডি</strong> এবং <strong>ফোন নাম্বার</strong> লিখে জমা দিন।
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={`${erpSubCard} p-4 sm:p-5 bg-white space-y-4`}>
        <div className="font-bold text-sm text-[#172033]">
          পেমেন্ট নিশ্চিতকরণ তথ্য দিন
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="flex items-center gap-1.5 font-semibold text-[#334155] mb-1.5">
              <ReceiptText className="w-3.5 h-3.5 text-[#15803D]" />
              <span>ট্রানজেকশন আইডি (Transaction ID) *</span>
            </label>
            <input
              type="text"
              required
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value.toUpperCase())}
              placeholder="যেমন: BQR894321"
              className={`${erpInput} font-mono uppercase`}
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 font-semibold text-[#334155] mb-1.5">
              <Phone className="w-3.5 h-3.5 text-[#15803D]" />
              <span>ফোন নাম্বার (Phone Number) *</span>
            </label>
            <input
              type="tel"
              inputMode="tel"
              required
              value={payerPhone}
              onChange={(e) => setPayerPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className={`${erpInput} font-mono tabular-nums`}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`${erpBtnPrimary} w-full justify-center min-h-[44px]`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {submitting
              ? 'জমা হচ্ছে...'
              : `বাংলা কিউআর পেমেন্ট জমা দিন (৳${dueAmount.toLocaleString('en-US')})`}
          </span>
        </button>
      </form>
    </div>
  );
}
