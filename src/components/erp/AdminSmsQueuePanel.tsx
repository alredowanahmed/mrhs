'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, MessageSquare, RefreshCw, Send, XCircle } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnDanger, erpBtnPrimary, erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';

interface QueueRow {
  id: string;
  event_type: string;
  channel: string;
  recipient_phone: string | null;
  target_role: string;
  title_bn: string;
  message_bn: string;
  status: 'queued' | 'sent' | 'failed' | 'cancelled';
  sent_at: string | null;
  created_at: string;
}

const EVENT_BN: Record<string, string> = {
  absence: 'অনুপস্থিতি',
  result_published: 'ফলাফল',
  fee_due: 'বকেয়া ফি',
  homework: 'বাড়ির কাজ',
  notice: 'বিজ্ঞপ্তি',
  teacher_note: 'শিক্ষক নোট',
  general: 'সাধারণ',
};

const STATUS_TONE: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  queued: 'warning',
  sent: 'success',
  failed: 'error',
  cancelled: 'neutral',
};

const STATUS_BN: Record<string, string> = {
  queued: 'কিউতে',
  sent: 'পাঠানো',
  failed: 'ব্যর্থ',
  cancelled: 'বাতিল',
};

export function AdminSmsQueuePanel({ onToast }: { onToast: (msg: string) => void }) {
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'queued' | 'sent' | 'cancelled'>('all');
  const [gatewayConfigured, setGatewayConfigured] = useState(false);
  const [tableReady, setTableReady] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadQueue = useCallback(async (filter = statusFilter) => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const qs = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
      const res = await fetch(`/api/erp/alerts/queue${qs}`, { headers, cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setRows(Array.isArray(json.rows) ? json.rows : []);
        setGatewayConfigured(Boolean(json.gatewayConfigured));
        setTableReady(json.tableReady !== false);
      }
    } catch {
      onToast('SMS অ্যালার্ট কিউ লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onToast]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const headers = await getAuthHeaders();
        const qs = statusFilter === 'all' ? '' : `?status=${encodeURIComponent(statusFilter)}`;
        const res = await fetch(`/api/erp/alerts/queue${qs}`, { headers, cache: 'no-store' });
        const json = await res.json();
        if (active && res.ok) {
          setRows(Array.isArray(json.rows) ? json.rows : []);
          setGatewayConfigured(Boolean(json.gatewayConfigured));
          setTableReady(json.tableReady !== false);
        }
      } catch {
        if (active) onToast('SMS অ্যালার্ট কিউ লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [statusFilter, onToast]);

  const handleQueueFeeReminders = async () => {
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/alerts/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ eventType: 'fee_due' }),
      });
      const json = await res.json();
      if (!res.ok) {
        onToast(json.error || 'রিমাইন্ডার তৈরি করা যায়নি।');
        return;
      }
      onToast(`${json.total || 0}টি বকেয়া ফি রিমাইন্ডার অ্যালার্ট কিউতে যুক্ত হয়েছে।`);
      await loadQueue(statusFilter);
    } catch {
      onToast('রিমাইন্ডার পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStatus = async (ids: string[], status: 'sent' | 'cancelled') => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/alerts/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ ids, status }),
      });
      if (!res.ok) {
        onToast('স্ট্যাটাস আপডেট করা যায়নি।');
        return;
      }
      onToast(status === 'sent' ? 'পাঠানো হিসেবে চিহ্নিত হয়েছে।' : 'বাতিল করা হয়েছে।');
      await loadQueue(statusFilter);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const headers = await getAuthHeaders();
      const qs = statusFilter === 'all' ? '?format=csv' : `?status=${statusFilter}&format=csv`;
      const res = await fetch(`/api/erp/alerts/queue${qs}`, { headers });
      if (!res.ok) {
        onToast('CSV ডাউনলোড ব্যর্থ হয়েছে।');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mrhs-sms-alert-queue.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onToast('CSV ডাউনলোড ব্যর্থ হয়েছে।');
    }
  };

  const queuedIds = rows.filter((r) => r.status === 'queued').map((r) => r.id);

  return (
    <SectionCard
      title="SMS অ্যালার্ট কিউ ও রিমাইন্ডার"
      subtitle={
        gatewayConfigured
          ? 'অনুপস্থিতি, ফলাফল, বকেয়া ফি ও শিক্ষক নোট স্বয়ংক্রিয় SMS গেটওয়েতে প্রস্তুত'
          : 'ইন-অ্যাপ অ্যালার্ট চালু আছে · বাল্ক SMS পাঠাতে CSV ডাউনলোড করে আপনার SMS প্যানেলে আপলোড করুন'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={gatewayConfigured ? 'success' : 'neutral'}>
            {gatewayConfigured ? 'গেটওয়ে সংযুক্ত' : 'CSV / ইন-অ্যাপ মোড'}
          </StatusBadge>
          <button type="button" onClick={() => void loadQueue(statusFilter)} className={erpBtnSecondary}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {!tableReady && (
          <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs">
            নতুন SMS অ্যালার্ট কিউ চালু করতে Supabase SQL Editor-এ <code>022_alerts_sms_queue_and_notes.sql</code> রান করুন।
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'queued', 'sent', 'cancelled'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  statusFilter === f
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {f === 'all' ? 'সব' : STATUS_BN[f]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleQueueFeeReminders}
              className={erpBtnPrimary}
            >
              <Send className="w-3.5 h-3.5" />
              <span>বকেয়া ফি রিমাইন্ডার কিউ</span>
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={handleDownloadCsv}
              className={erpBtnSecondary}
            >
              <Download className="w-3.5 h-3.5 text-[#15803D]" />
              <span>CSV ডাউনলোড</span>
            </button>
            {queuedIds.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(queuedIds, 'sent')}
                className={erpBtnSecondary}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                <span>সব পাঠানো চিহ্নিত ({queuedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-[#64748B] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
            <span>লোড হচ্ছে...</span>
          </div>
        ) : rows.length === 0 ? (
          <div className={`${erpSubCard} p-5 text-center text-[#64748B] space-y-1`}>
            <MessageSquare className="w-5 h-5 mx-auto text-[#94A3B8]" />
            <div className="font-medium text-[#475569]">এই ফিল্টারে কোনো অ্যালার্ট নেই</div>
            <div className="text-[11px]">
              অনুপস্থিতি, ফলাফল প্রকাশ, বাড়ির কাজ, ফি রিমাইন্ডার বা শিক্ষক নোট তৈরি হলে এখানে দেখাবে।
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {rows.map((r) => (
              <div
                key={r.id}
                className={`${erpSubCard} p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge tone={STATUS_TONE[r.status] || 'neutral'}>
                      {STATUS_BN[r.status] || r.status}
                    </StatusBadge>
                    <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-[10px] font-semibold">
                      {EVENT_BN[r.event_type] || r.event_type}
                    </span>
                    {r.recipient_phone && (
                      <span className="font-mono text-[11px] font-semibold text-[#15803D]">
                        {r.recipient_phone}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-[#64748B]">
                      {r.created_at?.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <div className="font-bold text-[#172033] text-xs">{r.title_bn}</div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">{r.message_bn}</p>
                </div>

                {r.status === 'queued' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleUpdateStatus([r.id], 'sent')}
                      className={`${erpBtnSecondary} !min-h-[32px] !px-2.5 !py-1 !text-[11px]`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>পাঠানো</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleUpdateStatus([r.id], 'cancelled')}
                      className={`${erpBtnDanger} !min-h-[32px] !px-2 !py-1 !text-[11px]`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
