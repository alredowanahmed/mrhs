'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, QrCode, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import { SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpSubCard } from '@/components/erp/ui/erp-styles';

interface PaymentCapabilities {
  bkashTokenized: boolean;
  bkashSandbox: boolean;
  sslcommerz: boolean;
  sslcommerzSandbox: boolean;
  smsAutoVerify: boolean;
  banglaqrEnabled?: boolean;
}

export function AdminPaymentGatewaysCard() {
  const [caps, setCaps] = useState<PaymentCapabilities | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/methods', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setCaps(d as PaymentCapabilities);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const items = [
    {
      icon: Zap,
      title: 'bKash Tokenized API (OTP ও পিন)',
      subtitle: 'বিকাশের অফিসিয়াল পেজে ফোন, OTP ও পিন দিয়ে সরাসরি পেমেন্ট',
      active: Boolean(caps?.bkashTokenized),
      badge: caps?.bkashTokenized
        ? caps.bkashSandbox
          ? 'Sandbox চালু'
          : 'Live চালু'
        : 'BKASH_* key প্রয়োজন',
      envHint: 'BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD',
    },
    {
      icon: CreditCard,
      title: 'SSLCommerz (কার্ড ও ব্যাংকিং)',
      subtitle: 'Visa, Mastercard, Amex, DBBL Nexus, BRAC, City, EBL ও নেট ব্যাংকিং',
      active: Boolean(caps?.sslcommerz),
      badge: caps?.sslcommerz
        ? caps.sslcommerzSandbox
          ? 'Sandbox চালু'
          : 'Live চালু'
        : 'SSLCZ_* key প্রয়োজন',
      envHint: 'SSLCZ_STORE_ID, SSLCZ_STORE_PASSWORD',
    },
    {
      icon: Smartphone,
      title: 'ডাইরেক্ট MFS + SMS অটো-ভেরিফাই (0% চার্জ)',
      subtitle: 'bKash, Nagad, Upay, Rocket TrxID এবং Android SMS Forwarder',
      active: Boolean(caps?.smsAutoVerify),
      badge: caps?.smsAutoVerify ? 'Webhook চালু' : 'SMS_WEBHOOK_SECRET প্রয়োজন',
      envHint: 'SMS_WEBHOOK_SECRET',
    },
    {
      icon: QrCode,
      title: 'BanglaQR (EMVCo ডাইনামিক / স্ট্যাটিক QR)',
      subtitle: 'bKash, Nagad, Rocket, CellFin, Citytouch, Astha ও ব্যাংক অ্যাপ স্ক্যান পেমেন্ট',
      active: Boolean(caps?.banglaqrEnabled),
      badge: caps?.banglaqrEnabled ? 'চালু আছে' : 'নিচে সেটআপ করুন',
      envHint: 'নিচের BanglaQR সেটিংস ফর্মে EMVCo স্ট্রিং বা ছবির লিংক দিন',
    },
  ];

  return (
    <SectionCard
      title="কাস্টম পেমেন্ট গেটওয়ে ইঞ্জিনসমূহ (MRHS Pay)"
      subtitle="চারটি পেমেন্ট ইঞ্জিনের বর্তমান সংযোগ অবস্থা — যেগুলো চালু থাকবে, অভিভাবকরা চেকআউটে স্বয়ংক্রিয়ভাবে সেগুলো ব্যবহার করতে পারবেন"
      actions={<ShieldCheck className="w-4 h-4 text-[#15803D]" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={`${erpSubCard} p-4 space-y-2.5 flex flex-col justify-between`}>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <StatusBadge tone={item.active ? 'success' : 'warning'}>
                    {item.badge}
                  </StatusBadge>
                </div>
                <div className="text-xs font-bold text-[#172033]">{item.title}</div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">{item.subtitle}</p>
              </div>
              {!item.active && (
                <div className="pt-2 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B] break-all">
                  Vercel Env: {item.envHint}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
