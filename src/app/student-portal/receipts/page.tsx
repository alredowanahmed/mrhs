'use client';

import React from 'react';
import { Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { EmptyState, PageHeader, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpCard } from '@/components/erp/ui/erp-styles';

export default function StudentReceiptsPage() {
  const { studentTransactions, invoices, setReceiptTx } = useStudentPortal();
  const verifiedTxs = studentTransactions.filter((t) => t.verified_server_side);

  return (
    <div className="space-y-5">
      <PageHeader
        title="ডিজিটাল পেমেন্ট রসিদ"
        description="সার্ভার-যাচাইকৃত সকল পরিশোধিত ফির প্রিন্টযোগ্য ডিজিটাল রসিদ।"
      />

      {verifiedTxs.length === 0 ? (
        <EmptyState
          icon={Printer}
          title="কোনো যাচাইকৃত ডিজিটাল রসিদ নেই"
          description="পেমেন্ট সম্পন্ন ও যাচাই হলে এখানে ডিজিটাল রসিদ দেখা যাবে।"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {verifiedTxs.map((tx) => {
            const inv = invoices.find((i) => i.id === tx.invoice_id);
            return (
              <div key={tx.id} className={`${erpCard} p-4 flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#15803D] tabular-nums">
                      {tx.receipt_no || tx.tran_id}
                    </span>
                    <StatusBadge tone="success">VERIFIED PAID</StatusBadge>
                  </div>
                  <div className="text-xs font-semibold text-[#172033] truncate mt-1">
                    {inv?.title_bn || 'বিদ্যালয় ফি'}
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                    ৳{Number(tx.amount).toLocaleString('en-US')} ·{' '}
                    {new Date(tx.verified_at || tx.created_at).toLocaleDateString('en-GB')}
                  </div>
                </div>
                <button type="button" onClick={() => setReceiptTx(tx)} className={erpBtnSecondary}>
                  <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>প্রিন্ট / দেখুন</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
