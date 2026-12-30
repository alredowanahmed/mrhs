'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { SectionCard } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnDanger, erpBtnPrimary, erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';

interface PendingQrTx {
  id: string;
  invoice_id: string;
  gateway: string;
  tran_id: string;
  val_id: string | null;
  amount: number;
  created_at: string;
  gateway_payload?: {
    trx_id?: string;
    payer_phone?: string;
    sender_number?: string;
  } | null;
  invoice?: { invoice_no?: string; title_bn?: string } | null;
  student?: { full_name_bn?: string; student_code?: string } | null;
}

export function AdminBanglaQrPendingPanel({
  onToast,
  onRefreshFees,
}: {
  onToast: (msg: string) => void;
  onRefreshFees?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [pendingTxs, setPendingTxs] = useState<PendingQrTx[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPending = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/payments/mfs-logs', { headers, cache: 'no-store' });
      const json = await res.json();
      if (res.ok && Array.isArray(json.pendingTransactions)) {
        setPendingTxs(json.pendingTransactions);
      }
    } catch {
      onToast('অপেক্ষমাণ পেমেন্ট তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/payments/mfs-logs', { headers, cache: 'no-store' });
        const json = await res.json();
        if (active && res.ok && Array.isArray(json.pendingTransactions)) {
          setPendingTxs(json.pendingTransactions);
        }
      } catch {
        if (active) onToast('অপেক্ষমাণ পেমেন্ট তালিকা লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [onToast]);

  const handleAction = async (txId: string, action: 'approve_tx' | 'reject_tx') => {
    setBusyId(txId);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/payments/mfs-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ action, txId }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || 'অ্যাকশন সম্পন্ন করা যায়নি।');
        return;
      }
      onToast(
        action === 'approve_tx'
          ? json.message || 'পেমেন্ট অনুমোদিত হয়েছে।'
          : 'পেমেন্ট বাতিল করা হয়েছে।'
      );
      await loadPending();
      onRefreshFees?.();
    } catch {
      onToast('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SectionCard
      title={`যাচাইয়ের অপেক্ষায় বাংলা কিউআর পেমেন্ট (${pendingTxs.length} টি)`}
      subtitle="শিক্ষার্থী বা অভিভাবকের জমা দেওয়া ট্রানজেকশন আইডি ও ফোন নাম্বার মিলিয়ে অনুমোদন করুন"
      actions={
        <button
          type="button"
          onClick={() => void loadPending()}
          disabled={loading}
          className={erpBtnSecondary}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>রিফ্রেশ</span>
        </button>
      }
    >
      {pendingTxs.length === 0 ? (
        <div className={`${erpSubCard} p-5 text-xs text-[#64748B] text-center`}>
          বর্তমানে যাচাইয়ের অপেক্ষায় কোনো বাংলা কিউআর পেমেন্ট নেই।
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          {pendingTxs.map((tx) => {
            const displayTrx = tx.gateway_payload?.trx_id || tx.tran_id;
            const displayPhone =
              tx.gateway_payload?.payer_phone ||
              tx.gateway_payload?.sender_number ||
              tx.val_id ||
              '—';
            return (
              <div
                key={tx.id}
                className={`${erpSubCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#172033]">
                      {tx.student?.full_name_bn || 'শিক্ষার্থী'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-[10px] font-bold">
                      BanglaQR
                    </span>
                    <span className="font-mono font-bold text-[#15803D] tabular-nums">
                      ৳{Number(tx.amount).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] font-mono tabular-nums break-all">
                    ট্রানজেকশন আইডি: <strong className="text-[#172033]">{displayTrx}</strong> · ফোন:{' '}
                    <strong className="text-[#172033]">{displayPhone}</strong>
                    {tx.invoice?.invoice_no ? ` · চালান: ${tx.invoice.invoice_no}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === tx.id}
                    onClick={() => void handleAction(tx.id, 'approve_tx')}
                    className={`${erpBtnPrimary} min-h-[34px] px-3 py-1.5`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>অনুমোদন</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === tx.id}
                    onClick={() => void handleAction(tx.id, 'reject_tx')}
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
    </SectionCard>
  );
}
