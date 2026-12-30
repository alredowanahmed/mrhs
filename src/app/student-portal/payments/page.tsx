'use client';

import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, QrCode } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { StudentBanglaQrTab } from '@/components/erp/StudentBanglaQrTab';
import { EmptyState, PageHeader, SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpSubCard } from '@/components/erp/ui/erp-styles';
import type { FeeInvoice } from '@/types/erp';

type CheckoutTab = 'banglaqr' | 'office';

export default function StudentPaymentsPage() {
  const {
    activeStudent,
    studentInvoices,
    schoolSettings,
    showToast,
    reloadPortalData,
  } = useStudentPortal();

  const pendingInvoices = useMemo(
    () =>
      studentInvoices.filter(
        (inv) =>
          Math.max(0, Number(inv.amount) - Number(inv.paid_amount)) > 0 &&
          inv.status !== 'paid' &&
          inv.status !== 'cancelled'
      ),
    [studentInvoices]
  );

  const paymentInstructions =
    (schoolSettings as Record<string, any> | null)?.payment_instructions_bn || '';

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<CheckoutTab>('banglaqr');

  const selectedInvoice: FeeInvoice | null =
    pendingInvoices.find((i) => i.id === selectedInvoiceId) || pendingInvoices[0] || null;

  const dueAmount = selectedInvoice
    ? Math.max(0, Number(selectedInvoice.amount) - Number(selectedInvoice.paid_amount))
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="বাংলা কিউআর পেমেন্ট"
        description="বাংলা কিউআর স্ক্যান করে ফি পরিশোধ করুন এবং আপনার ট্রানজেকশন আইডি ও ফোন নাম্বার জমা দিন।"
      />

      {!activeStudent ? (
        <EmptyState
          icon={QrCode}
          title="কোনো শিক্ষার্থী প্রোফাইল সংযুক্ত নেই"
          description="পেমেন্ট করতে প্রথমে অ্যাডমিন থেকে শিক্ষার্থী অ্যাকাউন্ট লিংক করুন।"
        />
      ) : pendingInvoices.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="কোনো বকেয়া ফি নেই!"
          description="আপনার সকল চালান পরিশোধিত রয়েছে। প্রিন্ট রসিদ দেখতে 'রসিদসমূহ' পাতায় যান।"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Invoice Selector */}
          <div className="lg:col-span-4 space-y-3">
            <SectionCard title={`বকেয়া চালানসমূহ (${pendingInvoices.length} টি)`}>
              <div className="space-y-2.5">
                {pendingInvoices.map((inv) => {
                  const invDue = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
                  const isSelected = selectedInvoice?.id === inv.id;
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => setSelectedInvoiceId(inv.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-[#F0FDF4] border-[#15803D] ring-1 ring-[#15803D]'
                          : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#172033] truncate">
                            {inv.title_bn}
                          </div>
                          <div className="text-[11px] font-mono text-[#64748B] mt-0.5 tabular-nums">
                            {inv.invoice_no}
                          </div>
                        </div>
                        <span className="text-sm font-extrabold font-mono text-[#15803D] tabular-nums shrink-0">
                          ৳{invDue}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <span className="text-[11px] text-[#64748B]">
                          শেষ তারিখ: {inv.due_date || '—'}
                        </span>
                        <StatusBadge
                          tone={inv.status === 'pending_verification' ? 'warning' : 'error'}
                        >
                          {inv.status === 'pending_verification' ? 'যাচাই চলছে' : 'বকেয়া'}
                        </StatusBadge>
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionCard>

            {paymentInstructions && (
              <div className={`${erpSubCard} p-4 bg-[#F8FAFC] text-xs text-[#475569] space-y-1`}>
                <div className="font-bold text-[#172033]">বিদ্যালয়ের নির্দেশনা</div>
                <p className="leading-relaxed whitespace-pre-line">{paymentInstructions}</p>
              </div>
            )}
          </div>

          {/* Right: Clean BanglaQR + Office Checkout */}
          <div className="lg:col-span-8">
            <SectionCard
              title="বাংলা কিউআর পেমেন্ট"
              subtitle={
                selectedInvoice
                  ? `চালান: ${selectedInvoice.invoice_no} · পরিশোধযোগ্য: ৳${dueAmount.toLocaleString('en-US')}`
                  : undefined
              }
            >
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('banglaqr')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      activeTab === 'banglaqr'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>বাংলা কিউআর (BanglaQR)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('office')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      activeTab === 'office'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>স্কুল অফিস / ব্যাংক</span>
                  </button>
                </div>

                {activeTab === 'banglaqr' && selectedInvoice && (
                  <StudentBanglaQrTab
                    invoiceId={selectedInvoice.id}
                    dueAmount={dueAmount}
                    onSubmitted={reloadPortalData}
                    onToast={showToast}
                  />
                )}

                {activeTab === 'office' && selectedInvoice && (
                  <div className={`${erpSubCard} p-5 space-y-3 text-xs text-[#334155]`}>
                    <div className="font-bold text-sm text-[#172033]">
                      স্কুল অফিস বা ব্যাংক কাউন্টারে পরিশোধ
                    </div>
                    <p className="leading-relaxed">
                      সরাসরি বিদ্যালয়ের হিসাব শাখায় গিয়ে চালান নম্বর{' '}
                      <strong className="font-mono text-[#15803D]">{selectedInvoice.invoice_no}</strong>{' '}
                      দেখিয়ে <strong>৳{dueAmount.toLocaleString('en-US')}</strong> পরিশোধ করুন। অফিস পেমেন্ট আপডেট করলে
                      আপনার পোর্টালে সাথে সাথে ডিজিটাল রসিদ চলে আসবে।
                    </p>
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                      <div>
                        <strong>প্রতিষ্ঠান:</strong> মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)
                      </div>
                      <div>
                        <strong>ঠিকানা:</strong> মদনপুর বাসস্ট্যান্ড সংলগ্ন, বন্দর, নারায়ণগঞ্জ
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}
