'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Copy, RefreshCw, ShieldCheck, Smartphone, XCircle } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

interface PendingMfsTx {
  id: string;
  invoice_id: string;
  gateway: string;
  tran_id: string;
  val_id: string | null;
  amount: number;
  created_at: string;
  gateway_payload?: { trx_id?: string; sender_number?: string } | null;
  invoice?: { invoice_no?: string; title_bn?: string } | null;
  student?: { full_name_bn?: string; student_code?: string } | null;
}

interface SmsLogRow {
  id: string;
  provider: string;
  sms_sender: string | null;
  trx_id: string | null;
  amount: number | null;
  sender_phone: string | null;
  match_status: 'unmatched' | 'matched_admission' | 'matched_invoice' | 'duplicate' | 'ignored';
  received_at: string;
  created_at: string;
}

const MATCH_LABEL_BN: Record<string, string> = {
  matched_admission: 'ভর্তি ফি মিলেছে',
  matched_invoice: 'বেতন/ফি মিলেছে',
  unmatched: 'মেলেনি (অপেক্ষমাণ)',
  duplicate: 'ডুপ্লিকেট',
  ignored: 'বাদ দেওয়া হয়েছে',
};

const MATCH_TONE: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  matched_admission: 'success',
  matched_invoice: 'success',
  unmatched: 'warning',
  duplicate: 'neutral',
  ignored: 'neutral',
};

export function AdminMfsSmsPanel({
  onToast,
  onRefreshFees,
}: {
  onToast: (msg: string) => void;
  onRefreshFees?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [webhookConfigured, setWebhookConfigured] = useState(false);
  const [tableReady, setTableReady] = useState(true);
  const [pendingTxs, setPendingTxs] = useState<PendingMfsTx[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLogRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/payments/mfs-logs', { headers, cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setWebhookConfigured(Boolean(json.webhookConfigured));
        setTableReady(json.tableReady !== false);
        setPendingTxs(Array.isArray(json.pendingTransactions) ? json.pendingTransactions : []);
        setSmsLogs(Array.isArray(json.smsLogs) ? json.smsLogs : []);
      }
    } catch {
      onToast('MFS SMS ভেরিফিকেশন লগ লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/payments/mfs-logs', { headers, cache: 'no-store' });
        const json = await res.json();
        if (active && res.ok) {
          setWebhookConfigured(Boolean(json.webhookConfigured));
          setTableReady(json.tableReady !== false);
          setPendingTxs(Array.isArray(json.pendingTransactions) ? json.pendingTransactions : []);
          setSmsLogs(Array.isArray(json.smsLogs) ? json.smsLogs : []);
        }
      } catch {
        if (active) onToast('MFS SMS ভেরিফিকেশন লগ লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [onToast]);

  const runAction = async (
    key: string,
    payload:
      | { action: 'approve_tx'; txId: string }
      | { action: 'reject_tx'; txId: string; note?: string }
      | { action: 'rematch_sms'; smsId: string }
  ) => {
    setBusyId(key);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/payments/mfs-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || 'অ্যাকশন সম্পন্ন করা যায়নি।');
      } else {
        onToast(json.message || 'সম্পন্ন হয়েছে।');
        await loadData();
        onRefreshFees?.();
      }
    } catch {
      onToast('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/payments/sms-webhook`
      : '/api/payments/sms-webhook';

  const copyText = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => onToast(`${label} কপি হয়েছে।`));
    }
  };

  return (
    <SectionCard
      title="ডাইরেক্ট bKash / Nagad / Upay / Rocket SMS অটো-ভেরিফাই"
      subtitle="SSLCommerz ছাড়াই Android SMS Forwarder দিয়ে সরাসরি TrxID অটো-ম্যাচ ও ম্যানুয়াল অনুমোদন"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={webhookConfigured ? 'success' : 'warning'}>
            {webhookConfigured ? 'Webhook চালু' : 'SMS_WEBHOOK_SECRET সেট করুন'}
          </StatusBadge>
          <button
            type="button"
            onClick={() => setShowSetup((p) => !p)}
            className={erpBtnSecondary}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{showSetup ? 'সেটআপ লুকান' : 'ফোন সেটআপ গাইড'}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className={erpBtnSecondary}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {!tableReady && (
          <div className={`${erpSubCard} p-3 text-xs text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]`}>
            SMS লগ টেবিল চালু করতে Supabase SQL Editor-এ{' '}
            <code className="font-mono font-semibold">023_direct_mfs_sms_verify.sql</code> রান করুন।
          </div>
        )}

        {showSetup && (
          <div className={`${erpSubCard} p-4 bg-[#F8FAFC] space-y-3 text-xs text-[#334155]`}>
            <div className="flex items-center gap-2 font-bold text-[#172033]">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <span>Android SMS Forwarder সেটআপ (মাত্র ৩টি ধাপ)</span>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                Vercel Environment Variables-এ একটি গোপন{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                  SMS_WEBHOOK_SECRET
                </code>{' '}
                (কমপক্ষে ৮ অক্ষর) সেট করে রিডিপ্লয় করুন।
              </li>
              <li>
                স্কুলের বিকাশ/নগদ/উপায়/রকেট সিম চালু থাকা Android ফোনে যেকোনো SMS Forwarder অ্যাপ
                ইনস্টল করে POST Webhook URL দিন:
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <code className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-[#CBD5E1] break-all">
                    {webhookUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(webhookUrl, 'Webhook URL')}
                    className={`${erpBtnSecondary} min-h-[30px] px-2.5 py-1`}
                  >
                    <Copy className="w-3 h-3" />
                    <span>কপি</span>
                  </button>
                </div>
              </li>
              <li>
                Header-এ{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                  x-webhook-secret: আপনার_গোপন_কোড
                </code>{' '}
                এবং JSON body-তে{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                  {`{"sender":"{from}","message":"{text}"}`}
                </code>{' '}
                দিয়ে শুধু bKash, NAGAD, 16216, Upay SMS ফরওয়ার্ড চালু করুন।
              </li>
            </ol>
          </div>
        )}

        {/* Pending direct MFS TrxID submissions */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[#172033]">
            যাচাইয়ের অপেক্ষায় থাকা MFS TrxID ({pendingTxs.length} টি)
          </div>
          {pendingTxs.length === 0 ? (
            <div className={`${erpSubCard} p-3 text-xs text-[#64748B] text-center`}>
              কোনো Pending MFS পেমেন্ট নেই।
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTxs.map((tx) => {
                const displayTrx = tx.gateway_payload?.trx_id || tx.tran_id;
                const displaySender = tx.gateway_payload?.sender_number || tx.val_id || '-';
                return (
                  <div
                    key={tx.id}
                    className={`${erpSubCard} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#172033]">
                          {tx.student?.full_name_bn || 'শিক্ষার্থী'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-[10px] font-bold uppercase">
                          {tx.gateway}
                        </span>
                        <span className="font-mono font-bold text-[#15803D] tabular-nums">
                          ৳{tx.amount}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums break-all">
                        TrxID: {displayTrx} · প্রেরক: {displaySender}
                        {tx.invoice?.invoice_no ? ` · চালান: ${tx.invoice.invoice_no}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === tx.id}
                        onClick={() => void runAction(tx.id, { action: 'approve_tx', txId: tx.id })}
                        className={`${erpBtnPrimary} min-h-[34px] px-3 py-1.5`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>অনুমোদন</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === tx.id}
                        onClick={() => void runAction(tx.id, { action: 'reject_tx', txId: tx.id })}
                        className={`${erpBtnDanger} min-h-[34px] px-3 py-1.5`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Incoming SMS log table */}
        <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
          <div className="text-xs font-bold text-[#172033]">
            সাম্প্রতিক আগত MFS SMS লগ ({smsLogs.length} টি)
          </div>
          {smsLogs.length === 0 ? (
            <div className={`${erpSubCard} p-3 text-xs text-[#64748B] text-center`}>
              এখনো কোনো পেমেন্ট SMS লগ জমা হয়নি।
            </div>
          ) : (
            <div className={erpTableWrap}>
              <table className={erpTable}>
                <thead className={erpThead}>
                  <tr>
                    <th className={erpTh}>মাধ্যম</th>
                    <th className={erpTh}>TrxID</th>
                    <th className={erpTh}>পরিমাণ</th>
                    <th className={erpTh}>প্রেরক</th>
                    <th className={erpTh}>অবস্থা</th>
                    <th className={`${erpTh} text-right`}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {smsLogs.map((row) => (
                    <tr key={row.id} className={erpTr}>
                      <td className={`${erpTd} uppercase font-semibold`}>{row.provider}</td>
                      <td className={`${erpTd} font-mono tabular-nums`}>{row.trx_id || '-'}</td>
                      <td className={`${erpTd} font-mono font-semibold tabular-nums text-[#15803D]`}>
                        {row.amount != null ? `৳${row.amount}` : '-'}
                      </td>
                      <td className={`${erpTd} font-mono tabular-nums text-[#475569]`}>
                        {row.sender_phone || '-'}
                      </td>
                      <td className={erpTd}>
                        <StatusBadge tone={MATCH_TONE[row.match_status] || 'neutral'}>
                          {MATCH_LABEL_BN[row.match_status] || row.match_status}
                        </StatusBadge>
                      </td>
                      <td className={`${erpTd} text-right`}>
                        {row.match_status === 'unmatched' && (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => void runAction(row.id, { action: 'rematch_sms', smsId: row.id })}
                            className={`${erpBtnSecondary} min-h-[30px] px-2.5 py-1`}
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>পুনরায় মেলান</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
}
