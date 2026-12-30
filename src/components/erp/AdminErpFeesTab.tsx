'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Banknote, CheckCircle2, Plus, Printer, Receipt, RefreshCw, Trash2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { DigitalReceiptModal } from './DigitalReceiptModal';
import { AdminBanglaQrPanel } from './AdminBanglaQrPanel';
import { AdminBanglaQrPendingPanel } from './AdminBanglaQrPendingPanel';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from './ui/erp-styles';
import { StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  FeeInvoice,
  FeeStructure,
  PaymentTransaction,
  SchoolClass,
  StudentRecord,
} from '@/types/erp';

interface AdminErpFeesTabProps {
  onToast: (msg: string) => void;
  view?: 'all' | 'structures' | 'invoices' | 'payments' | 'refunds';
  viewMode?: 'all' | 'structures' | 'invoices' | 'payments' | 'refunds';
}

const FEE_TYPE_LABELS: Record<FeeStructure['fee_type'], string> = {
  tuition: 'টিউশন ফি',
  session: 'সেশন চার্জ',
  exam: 'পরীক্ষার ফি',
  admission: 'ভর্তি ফি',
  library: 'লাইব্রেরি ফি',
  lab: 'ল্যাব ফি',
  other: 'অন্যান্য',
};

const FREQUENCY_LABELS: Record<FeeStructure['frequency'], string> = {
  monthly: 'মাসিক (Monthly)',
  annual: 'বাৎসরিক / ইয়ার্লি (Yearly)',
  per_exam: 'প্রতি পরীক্ষা (Per Exam)',
  one_time: 'এককালীন (One-Time)',
};

const DEFAULT_FREQUENCY_BY_TYPE: Record<FeeStructure['fee_type'], FeeStructure['frequency']> = {
  tuition: 'monthly',
  session: 'annual',
  exam: 'annual',
  admission: 'one_time',
  library: 'annual',
  lab: 'annual',
  other: 'annual',
};

export function AdminErpFeesTab({ onToast, view, viewMode }: AdminErpFeesTabProps) {
  const activeView = view ?? viewMode ?? 'all';
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);

  const [feeForm, setFeeForm] = useState({
    session_id: '',
    class_id: '',
    fee_type: 'tuition' as FeeStructure['fee_type'],
    title_bn: '',
    title_en: '',
    amount: '500',
    frequency: 'monthly' as FeeStructure['frequency'],
  });

  const [invForm, setInvForm] = useState(() => ({
    student_id: '',
    fee_structure_id: '',
    title_bn: '',
    amount: '500',
    billing_month: new Date().toISOString().slice(0, 7),
    due_date: new Date(Date.now() + 10 * 86400_000).toISOString().split('T')[0],
  }));

  const [bankPayTarget, setBankPayTarget] = useState<FeeInvoice | null>(null);
  const [bankRef, setBankRef] = useState('');
  const [bankAmount, setBankAmount] = useState('');
  const [receiptTx, setReceiptTx] = useState<PaymentTransaction | null>(null);
  const [deletingStructure, setDeletingStructure] = useState<FeeStructure | null>(null);
  const [cancellingInvoice, setCancellingInvoice] = useState<FeeInvoice | null>(null);
  const [isMutatingFee, setIsMutatingFee] = useState(false);

  const fetchFeesData = useCallback(async () => {
    const [ses, cls, st, fs, inv, tx] = await Promise.all([
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('students') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('fee_structures') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('fee_invoices') as any).select('*').order('created_at', { ascending: false }).limit(100),
      (supabase.from('payment_transactions') as any).select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    const firstErr = ses.error || cls.error || st.error || fs.error || inv.error || tx.error;
    if (firstErr) throw firstErr;
    return {
      sesList: (ses.data || []) as AcademicSession[],
      clsList: (cls.data || []) as SchoolClass[],
      stList: (st.data || []) as StudentRecord[],
      fsList: (fs.data || []) as FeeStructure[],
      invList: (inv.data || []) as FeeInvoice[],
      txList: (tx.data || []) as PaymentTransaction[],
    };
  }, []);

  const applyFeesData = useCallback((data: Awaited<ReturnType<typeof fetchFeesData>>) => {
    setSessions(data.sesList);
    setClasses(data.clsList);
    setStudents(data.stList);
    setStructures(data.fsList);
    setInvoices(data.invList);
    setTransactions(data.txList);

    const cur = data.sesList.find((s) => s.is_current) || data.sesList[0];
    if (cur) setFeeForm((p) => ({ ...p, session_id: p.session_id || cur.id }));
    if (data.stList[0]) setInvForm((p) => ({ ...p, student_id: p.student_id || data.stList[0].id }));
  }, []);

  const loadFees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchFeesData();
      applyFeesData(data);
    } catch (err: any) {
      onToast('ফি ও পেমেন্ট তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchFeesData, applyFeesData, onToast]);

  useEffect(() => {
    let active = true;
    fetchFeesData()
      .then((data) => {
        if (active) applyFeesData(data);
      })
      .catch((err: any) => {
        if (active) onToast('ফি ও পেমেন্ট তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchFeesData, applyFeesData, onToast]);

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeForm.session_id || !feeForm.title_bn) return;
    try {
      const { error } = await (supabase.from('fee_structures') as any).insert({
        session_id: feeForm.session_id,
        class_id: feeForm.class_id || null,
        fee_type: feeForm.fee_type,
        title_bn: feeForm.title_bn.trim(),
        title_en: (feeForm.title_en || feeForm.title_bn).trim(),
        amount: Number(feeForm.amount) || 0,
        frequency: feeForm.frequency,
        is_active: true,
      });
      if (error) throw error;
      onToast('ফি কাঠামো সংরক্ষিত হয়েছে।');
      setFeeForm((p) => ({ ...p, title_bn: '', title_en: '' }));
      loadFees();
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('fee_structures_frequency_check') || msg.includes('frequency')) {
        onToast(
          'প্রতি পরীক্ষা (Per Exam) ফ্রিকোয়েন্সি চালু করতে Supabase SQL Editor-এ 017_shifts_upay_rocket_and_fee_updates.sql মাইগ্রেশনটি রান করুন।'
        );
      } else {
        onToast('ত্রুটি: ' + msg);
      }
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.student_id || !invForm.title_bn) return;
    try {
      const st = students.find((s) => s.id === invForm.student_id);
      const invoiceNo = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      const { error } = await (supabase.from('fee_invoices') as any).insert({
        invoice_no: invoiceNo,
        student_id: invForm.student_id,
        session_id: st?.current_session_id || null,
        fee_structure_id: invForm.fee_structure_id || null,
        title_bn: invForm.title_bn.trim(),
        title_en: invForm.title_bn.trim(),
        billing_month: invForm.billing_month || null,
        due_date: invForm.due_date || null,
        amount: Number(invForm.amount) || 0,
        paid_amount: 0,
        status: 'unpaid',
      });
      if (error) throw error;
      onToast(`চালান তৈরি হয়েছে (${invoiceNo})।`);
      loadFees();
    } catch (err: any) {
      onToast('চালান তৈরি ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleRecordBankPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankPayTarget || !bankRef.trim()) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          invoiceId: bankPayTarget.id,
          amount: Number(bankAmount) || Number(bankPayTarget.amount) - Number(bankPayTarget.paid_amount),
          bankReference: bankRef.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      onToast(`ব্যাংক/কাউন্টার পেমেন্ট যাচাইকৃত রসিদ: ${json.transaction?.receipt_no}`);
      setBankPayTarget(null);
      setBankRef('');
      loadFees();
    } catch (err: any) {
      onToast('পেমেন্ট রেকর্ডিং ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleConfirmDeleteStructure = async () => {
    if (!deletingStructure) return;
    setIsMutatingFee(true);
    try {
      const { error } = await (supabase.from('fee_structures') as any).delete().eq('id', deletingStructure.id);
      if (error) throw error;
      onToast('ফি কাঠামো মুছে ফেলা হয়েছে।');
      setDeletingStructure(null);
      loadFees();
    } catch (err: any) {
      onToast('মুছে ফেলা যায়নি (চালানে ব্যবহৃত হতে পারে): ' + (err?.message || ''));
    } finally {
      setIsMutatingFee(false);
    }
  };

  const handleConfirmCancelInvoice = async () => {
    if (!cancellingInvoice) return;
    setIsMutatingFee(true);
    try {
      const { error } = await (supabase.from('fee_invoices') as any)
        .update({ status: 'cancelled' })
        .eq('id', cancellingInvoice.id)
        .eq('paid_amount', 0);
      if (error) throw error;
      onToast(`চালান (${cancellingInvoice.invoice_no}) বাতিল করা হয়েছে।`);
      setCancellingInvoice(null);
      loadFees();
    } catch (err: any) {
      onToast('চালান বাতিল ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsMutatingFee(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>ফি ও পেমেন্ট তথ্য লোড হচ্ছে...</span>
      </div>
    );
  }

  const showStructures = activeView === 'all' || activeView === 'structures';
  const showInvoices = activeView === 'all' || activeView === 'invoices';
  const showPayments = activeView === 'payments';
  const showRefunds = activeView === 'refunds';

  const refundInvoices = invoices.filter(
    (inv) => inv.status === 'cancelled' || inv.status === 'refunded'
  );
  const refundTxs = transactions.filter((t) => t.status === 'refunded' || t.status === 'cancelled');

  return (
    <div className="space-y-6 text-xs">
      {(showStructures || showInvoices) && (
        <div className={`grid grid-cols-1 ${showStructures && showInvoices ? 'lg:grid-cols-2' : ''} gap-6`}>
          {showStructures && (
            <div className={`${erpCard} p-5 space-y-4`}>
              <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
                <Banknote className="w-4 h-4 text-[#15803D]" />
                <span>ফি কাঠামো (Fee Structures)</span>
              </h3>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {structures.length === 0 ? (
                  <div className="text-[#64748B] py-4 text-center">কোনো ফি কাঠামো এখনো তৈরি হয়নি।</div>
                ) : (
                  structures.map((fs) => {
                    const cls = classes.find((c) => c.id === fs.class_id);
                    return (
                      <div
                        key={fs.id}
                        className={`${erpSubCard} flex items-center justify-between gap-2 px-3.5 py-2.5`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#172033]">{fs.title_bn}</div>
                          <div className="text-[#64748B] text-[11px] mt-0.5">
                            {FEE_TYPE_LABELS[fs.fee_type] || fs.fee_type} ·{' '}
                            <span className="font-medium text-[#15803D]">
                              {FREQUENCY_LABELS[fs.frequency] || fs.frequency}
                            </span>
                            {cls ? ` · ${cls.name_bn}` : ' · সকল শ্রেণি'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-[#15803D] tabular-nums">
                            ৳{fs.amount}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDeletingStructure(fs)}
                            title="ফি কাঠামো মুছুন"
                            className={`${erpBtnDanger} min-h-[30px] px-2 py-1`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleCreateStructure}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#E2E8F0]"
              >
                <input
                  type="text"
                  required
                  placeholder="ফি শিরোনাম (যেমন: মাসিক বেতন / সেশন ফি) *"
                  value={feeForm.title_bn}
                  onChange={(e) => setFeeForm({ ...feeForm, title_bn: e.target.value })}
                  className={erpInput}
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="পরিমাণ (BDT)"
                  value={feeForm.amount}
                  onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
                  className={`${erpInput} font-mono tabular-nums`}
                />
                <select
                  value={feeForm.fee_type}
                  onChange={(e) => {
                    const nextType = e.target.value as FeeStructure['fee_type'];
                    setFeeForm({
                      ...feeForm,
                      fee_type: nextType,
                      frequency: DEFAULT_FREQUENCY_BY_TYPE[nextType] || 'annual',
                    });
                  }}
                  className={erpSelect}
                >
                  <option value="tuition">টিউশন ফি (মাসিক)</option>
                  <option value="session">সেশন চার্জ (ইয়ার্লি)</option>
                  <option value="exam">পরীক্ষার ফি (ইয়ার্লি / প্রতি পরীক্ষা)</option>
                  <option value="admission">ভর্তি ফি (এককালীন)</option>
                  <option value="library">লাইব্রেরি ফি</option>
                  <option value="lab">ল্যাব ফি</option>
                  <option value="other">অন্যান্য</option>
                </select>
                <select
                  value={feeForm.frequency}
                  onChange={(e) =>
                    setFeeForm({
                      ...feeForm,
                      frequency: e.target.value as FeeStructure['frequency'],
                    })
                  }
                  className={erpSelect}
                >
                  <option value="monthly">মাসিক পেমেন্ট (Monthly)</option>
                  <option value="annual">বাৎসরিক / ইয়ার্লি পেমেন্ট (Yearly)</option>
                  <option value="per_exam">প্রতি পরীক্ষা পেমেন্ট (Per Exam)</option>
                  <option value="one_time">এককালীন পেমেন্ট (One-Time)</option>
                </select>
                <select
                  value={feeForm.class_id}
                  onChange={(e) => setFeeForm({ ...feeForm, class_id: e.target.value })}
                  className={erpSelect}
                >
                  <option value="">সকল শ্রেণি (All Classes)</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_bn}
                    </option>
                  ))}
                </select>
                <button type="submit" className={erpBtnPrimary}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>ফি কাঠামো যোগ</span>
                </button>
              </form>
            </div>
          )}

          {showInvoices && (
            <div className={`${erpCard} p-5 space-y-4`}>
              <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#15803D]" />
                <span>নতুন ফি চালান তৈরি (Generate Invoice)</span>
              </h3>
              <form onSubmit={handleCreateInvoice} className="space-y-3">
                <select
                  value={invForm.student_id}
                  onChange={(e) => setInvForm({ ...invForm, student_id: e.target.value })}
                  className={`${erpSelect} w-full`}
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name_bn} ({st.student_code})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={invForm.fee_structure_id}
                    onChange={(e) => {
                      const fs = structures.find((x) => x.id === e.target.value);
                      setInvForm((p) => ({
                        ...p,
                        fee_structure_id: e.target.value,
                        title_bn: fs ? fs.title_bn : p.title_bn,
                        amount: fs ? String(fs.amount) : p.amount,
                      }));
                    }}
                    className={erpSelect}
                  >
                    <option value="">কাস্টম চালান (অথবা টেমপ্লেট বাছুন)</option>
                    {structures.map((fs) => (
                      <option key={fs.id} value={fs.id}>
                        {fs.title_bn} (৳{fs.amount})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="চালান বিবরণ *"
                    value={invForm.title_bn}
                    onChange={(e) => setInvForm({ ...invForm, title_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    required
                    placeholder="৳ পরিমাণ"
                    value={invForm.amount}
                    onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                  <input
                    type="month"
                    value={invForm.billing_month}
                    onChange={(e) => setInvForm({ ...invForm, billing_month: e.target.value })}
                    className={erpInput}
                  />
                  <button type="submit" className={erpBtnPrimary}>
                    চালান ইস্যু
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {showInvoices && (
        <div className={`${erpCard} p-5 space-y-3`}>
          <h3 className="text-sm font-bold text-[#172033]">ফি চালান তালিকা ({invoices.length} টি)</h3>
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>চালান নং</th>
                  <th className={erpTh}>শিক্ষার্থী</th>
                  <th className={erpTh}>বিবরণ</th>
                  <th className={erpTh}>মোট / পরিশোধ</th>
                  <th className={erpTh}>অবস্থা</th>
                  <th className={`${erpTh} text-right`}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      কোনো ফি চালান এখনো তৈরি হয়নি।
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const st = students.find((s) => s.id === inv.student_id);
                    const tx = transactions.find(
                      (t) => t.invoice_id === inv.id && t.verified_server_side
                    );
                    return (
                      <tr key={inv.id} className={erpTr}>
                        <td className={`${erpTd} font-mono font-semibold text-[#15803D] tabular-nums`}>
                          {inv.invoice_no}
                        </td>
                        <td className={`${erpTd} font-semibold`}>
                          {st?.full_name_bn || 'Admission Applicant'}
                        </td>
                        <td className={`${erpTd} text-[#475569]`}>{inv.title_bn}</td>
                        <td className={`${erpTd} font-mono tabular-nums`}>
                          ৳{inv.amount} /{' '}
                          <span className="text-[#16A34A] font-semibold">৳{inv.paid_amount}</span>
                        </td>
                        <td className={erpTd}>
                          <StatusBadge tone={getSemanticTone(inv.status)}>{inv.status}</StatusBadge>
                        </td>
                        <td className={`${erpTd} text-right`}>
                          <div className="inline-flex items-center gap-2">
                            {inv.status !== 'paid' && inv.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBankPayTarget(inv);
                                  setBankAmount(
                                    String(
                                      Math.max(0, Number(inv.amount) - Number(inv.paid_amount))
                                    )
                                  );
                                }}
                                className={erpBtnPrimary}
                              >
                                ব্যাংক/কাউন্টার রসিদ
                              </button>
                            )}
                            {inv.status === 'unpaid' && Number(inv.paid_amount) === 0 && (
                              <button
                                type="button"
                                onClick={() => setCancellingInvoice(inv)}
                                className={erpBtnDanger}
                              >
                                বাতিল
                              </button>
                            )}
                            {tx && (
                              <button
                                type="button"
                                onClick={() => setReceiptTx(tx)}
                                className={erpBtnSecondary}
                              >
                                <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                                <span>রসিদ</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showPayments && (
        <div className="space-y-6">
          <AdminBanglaQrPanel onToast={onToast} />
          <AdminBanglaQrPendingPanel onToast={onToast} onRefreshFees={loadFees} />
          <div className={`${erpCard} p-5 space-y-3`}>
          <h3 className="text-sm font-bold text-[#172033]">
            পেমেন্ট লেনদেন ইতিহাস ({transactions.length} টি)
          </h3>
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>রসিদ / ট্রানজেকশন</th>
                  <th className={erpTh}>শিক্ষার্থী</th>
                  <th className={erpTh}>গেটওয়ে</th>
                  <th className={erpTh}>পরিমাণ</th>
                  <th className={erpTh}>অবস্থা</th>
                  <th className={`${erpTh} text-right`}>ডিজিটাল রসিদ</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      কোনো পেমেন্ট লেনদেন পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const st = students.find((s) => s.id === tx.student_id);
                    return (
                      <tr key={tx.id} className={erpTr}>
                        <td className={`${erpTd} font-mono text-xs tabular-nums`}>
                          <div className="font-semibold text-[#15803D]">
                            {tx.receipt_no || tx.tran_id}
                          </div>
                          <div className="text-[11px] text-[#64748B]">{tx.val_id || tx.tran_id}</div>
                        </td>
                        <td className={`${erpTd} font-semibold`}>
                          {st?.full_name_bn || 'Admission Applicant'}
                        </td>
                        <td className={`${erpTd} uppercase`}>{tx.gateway}</td>
                        <td className={`${erpTd} font-mono font-semibold tabular-nums`}>
                          ৳{tx.amount}
                        </td>
                        <td className={erpTd}>
                          <StatusBadge tone={getSemanticTone(tx.status)}>{tx.status}</StatusBadge>
                        </td>
                        <td className={`${erpTd} text-right`}>
                          <button
                            type="button"
                            onClick={() => setReceiptTx(tx)}
                            className={erpBtnSecondary}
                          >
                            <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>রসিদ দেখুন</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {showRefunds && (
        <div className={`${erpCard} p-5 space-y-3`}>
          <h3 className="text-sm font-bold text-[#172033]">
            রিফান্ড ও বাতিলকৃত চালান ({refundInvoices.length + refundTxs.length})
          </h3>
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>রেফারেন্স নং</th>
                  <th className={erpTh}>শিক্ষার্থী</th>
                  <th className={erpTh}>বিবরণ</th>
                  <th className={erpTh}>পরিমাণ</th>
                  <th className={erpTh}>অবস্থা</th>
                </tr>
              </thead>
              <tbody>
                {refundInvoices.length === 0 && refundTxs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">
                      কোনো বাতিলকৃত চালান বা রিফান্ড রেকর্ড নেই।
                    </td>
                  </tr>
                ) : (
                  refundInvoices.map((inv) => {
                    const st = students.find((s) => s.id === inv.student_id);
                    return (
                      <tr key={inv.id} className={erpTr}>
                        <td className={`${erpTd} font-mono text-[#DC2626] tabular-nums`}>
                          {inv.invoice_no}
                        </td>
                        <td className={`${erpTd} font-semibold`}>{st?.full_name_bn || 'Applicant'}</td>
                        <td className={erpTd}>{inv.title_bn}</td>
                        <td className={`${erpTd} font-mono tabular-nums`}>৳{inv.amount}</td>
                        <td className={erpTd}>
                          <StatusBadge tone={getSemanticTone(inv.status)}>{inv.status}</StatusBadge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {bankPayTarget && (
        <div className={erpModalOverlay} onClick={() => setBankPayTarget(null)}>
          <div className={`${erpModalPanel} max-w-md p-6 space-y-4`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#172033] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                <span>অফিসিয়াল ব্যাংক/কাউন্টার রসিদ</span>
              </h4>
              <button
                type="button"
                onClick={() => setBankPayTarget(null)}
                className="text-[#64748B] hover:text-[#172033]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordBankPayment} className="space-y-3 text-xs">
              <div className="text-[#475569] font-medium">
                {bankPayTarget.title_bn} ({bankPayTarget.invoice_no})
              </div>
              <input
                type="number"
                required
                value={bankAmount}
                onChange={(e) => setBankAmount(e.target.value)}
                placeholder="পরিমাণ (BDT)"
                className={`${erpInput} font-mono tabular-nums`}
              />
              <input
                type="text"
                required
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="ব্যাংক স্লিপ / ক্যাশ বই নম্বর *"
                className={erpInput}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBankPayTarget(null)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receiptTx && (
        <DigitalReceiptModal
          transaction={receiptTx}
          invoice={invoices.find((i) => i.id === receiptTx.invoice_id)}
          studentName={students.find((s) => s.id === receiptTx.student_id)?.full_name_bn}
          studentCode={students.find((s) => s.id === receiptTx.student_id)?.student_code}
          onClose={() => setReceiptTx(null)}
        />
      )}

      {deletingStructure && (
        <div className={erpModalOverlay} onClick={() => setDeletingStructure(null)}>
          <div className={`${erpModalPanel} max-w-md p-6 space-y-4`} onClick={(e) => e.stopPropagation()}>
            <h4 className="font-bold text-[#172033] text-sm">ফি কাঠামো মুছে ফেলতে চান?</h4>
            <p className="text-[#475569] text-xs">
              &ldquo;{deletingStructure.title_bn}&rdquo; (৳{deletingStructure.amount}) স্থায়ীভাবে মুছে ফেলা হবে।
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingStructure(null)}
                disabled={isMutatingFee}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteStructure}
                disabled={isMutatingFee}
                className={erpBtnDanger}
              >
                {isMutatingFee ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cancellingInvoice && (
        <div className={erpModalOverlay} onClick={() => setCancellingInvoice(null)}>
          <div className={`${erpModalPanel} max-w-md p-6 space-y-4`} onClick={(e) => e.stopPropagation()}>
            <h4 className="font-bold text-[#172033] text-sm">অপরিশোধিত চালান বাতিল করবেন?</h4>
            <p className="text-[#475569] text-xs">
              চালান নং <span className="font-mono font-semibold text-[#15803D]">{cancellingInvoice.invoice_no}</span> ({cancellingInvoice.title_bn} · ৳{cancellingInvoice.amount}) বাতিল হিসেবে চিহ্নিত হবে।
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancellingInvoice(null)}
                disabled={isMutatingFee}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelInvoice}
                disabled={isMutatingFee}
                className={erpBtnDanger}
              >
                {isMutatingFee ? 'বাতিল হচ্ছে...' : 'চালান বাতিল করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
