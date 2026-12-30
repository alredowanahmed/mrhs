'use client';

import React, { useEffect, useState } from 'react';
import { QrCode, Save } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpInput, erpSubCard } from '@/components/erp/ui/erp-styles';

export function AdminBanglaQrPanel({ onToast }: { onToast: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [migrationReady, setMigrationReady] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [merchantName, setMerchantName] = useState('');
  const [bankName, setBankName] = useState('');
  const [payload, setPayload] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/payments/banglaqr-settings', {
          headers,
          cache: 'no-store',
        });
        const json = await res.json();
        if (active && res.ok) {
          setMigrationReady(json.migrationReady !== false);
          const s = json.settings || {};
          setEnabled(Boolean(s.banglaqr_enabled));
          setMerchantName(s.banglaqr_merchant_name || '');
          setBankName(s.banglaqr_bank_name || '');
          setPayload(s.banglaqr_payload || '');
          setImageUrl(s.banglaqr_image_url || '');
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
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/payments/banglaqr-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          banglaqr_enabled: enabled,
          banglaqr_merchant_name: merchantName.trim() || null,
          banglaqr_bank_name: bankName.trim() || null,
          banglaqr_payload: payload.trim() || null,
          banglaqr_image_url: imageUrl.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || 'BanglaQR সেটিংস সংরক্ষণ করা যায়নি।');
        return;
      }
      onToast('BanglaQR পেমেন্ট সেটিংস সংরক্ষিত হয়েছে।');
    } catch {
      onToast('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard
      title="BanglaQR সেটিংস (ডাইনামিক EMVCo / স্ট্যাটিক QR)"
      subtitle="ব্যাংক থেকে পাওয়া BanglaQR EMV স্ট্রিং দিলে প্রতিটি চালানের নির্দিষ্ট টাকা (Amount) অটো-লক করে QR তৈরি হবে"
      actions={
        <StatusBadge tone={enabled ? 'success' : 'neutral'}>
          {enabled ? 'চালু আছে' : 'বন্ধ'}
        </StatusBadge>
      }
    >
      <form onSubmit={handleSave} className="space-y-3.5 text-xs">
        {!migrationReady && (
          <div className={`${erpSubCard} p-3 text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]`}>
            BanglaQR চালু করতে প্রথমে Supabase SQL Editor-এ{' '}
            <code className="font-mono font-semibold">024_banglaqr_payment_option.sql</code> রান করুন।
          </div>
        )}

        <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-[#172033]">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={loading}
            className="h-4 w-4 rounded border-[#CBD5E1] accent-[#15803D]"
          />
          <span>স্টুডেন্ট চেকআউটে BanglaQR অপশন চালু করুন</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#334155] mb-1">
              মার্চেন্ট নাম (QR কার্ডে প্রদর্শিত)
            </label>
            <input
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Madanpur Rahmania High School"
              className={erpInput}
            />
          </div>
          <div>
            <label className="block font-semibold text-[#334155] mb-1">
              ব্যাংক / প্রোভাইডার নাম
            </label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="যেমন: City Bank / BRAC / DBBL / IBBL"
              className={erpInput}
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#334155] mb-1">
            BanglaQR EMVCo স্ট্রিং (সুপারিশকৃত — অটো Amount-Lock)
          </label>
          <textarea
            rows={2}
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder="000201010211..."
            className={`${erpInput} font-mono text-[11px]`}
          />
          <p className="text-[11px] text-[#64748B] mt-1">
            ব্যাংকের দেওয়া যেকোনো EMVCo QR কোড স্ক্যান করে প্রাপ্ত <code className="font-mono">000201...</code>{' '}
            টেক্সটটি পেস্ট করুন।
          </p>
        </div>

        <div>
          <label className="block font-semibold text-[#334155] mb-1">
            অথবা স্ট্যাটিক QR ছবির লিংক (ঐচ্ছিক https:// URL)
          </label>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://.../banglaqr.png"
            className={erpInput}
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <QrCode className="w-3.5 h-3.5 text-[#15803D]" />
            <span>যেকোনো BanglaQR সমর্থিত ব্যাংক বা মোবাইল অ্যাপ থেকে স্ক্যান করে পেমেন্ট করা যাবে।</span>
          </div>
          <button type="submit" disabled={saving || loading} className={erpBtnPrimary}>
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </form>
    </SectionCard>
  );
}
