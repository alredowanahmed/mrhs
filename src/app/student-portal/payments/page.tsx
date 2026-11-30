'use client';

import React from 'react';
import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { EmptyState, PageHeader, SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentPaymentsPage() {
  const { studentInvoices, payingInvoiceId, handlePayOnline } = useStudentPortal();
  const pendingInvoices = studentInvoices.filter(
    (inv) => Math.max(0, Number(inv.amount) - Number(inv.paid_amount)) > 0 && inv.status !== 'paid' && inv.status !== 'cancelled'
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="অনলাইন ফি পেমেন্ট"
        description="SSLCommerz (bKash, Nagad, Rocket, কার্ড) গেটওয়ের মাধ্যমে নিরাপদে ফি পরিশোধ করুন।"
      />

      <div className={`${erpSubCard} p-3.5 flex items-center gap-2.5 text-xs text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]`}>
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>সকল অনলাইন পেমেন্ট সার্ভার-সাইডে যাচাই করে তাৎক্ষণিক ডিজিটাল রসিদ ইস্যু করা হয়।</span>
      </div>

      {pendingInvoices.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="কোনো বকেয়া ফি নেই"
          description="আপনার সকল ফি চালান ইতিমধ্যে পরিশোধ করা হয়েছে।"
        />
      ) : (
        <SectionCard title="বকেয়া চালানসমূহ" subtitle="পরিশোধ করতে পছন্দের চালানের পাশে পেমেন্ট বাটনে ক্লিক করুন">
          <div className="space-y-3">
            {pendingInvoices.map((inv) => {
              const due = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
              return (
                <div
                  key={inv.id}
                  className={`${erpSubCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#172033]">{inv.title_bn}</span>
                      <StatusBadge tone="warning">{inv.status}</StatusBadge>
                    </div>
                    <div className="text-xs font-mono text-[#64748B] tabular-nums mt-1">
                      চালান: {inv.invoice_no} · মোট ৳{Number(inv.amount).toLocaleString('en-US')} · বকেয়া{' '}
                      <strong className="text-[#D97706]">৳{due.toLocaleString('en-US')}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={payingInvoiceId === inv.id}
                    onClick={() => handlePayOnline(inv.id)}
                    className={erpBtnPrimary}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{payingInvoiceId === inv.id ? 'গেটওয়েতে সংযুক্ত হচ্ছে...' : `৳${due} পরিশোধ করুন`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
