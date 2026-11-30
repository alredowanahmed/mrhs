'use client';

import React from 'react';
import { GraduationCap, Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { EmptyState, PageHeader, StatusBadge, getSemanticTone } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnSecondary, erpTable, erpTableWrap, erpTd, erpTh, erpThead, erpTr } from '@/components/erp/ui/erp-styles';

export default function StudentPaymentHistoryPage() {
  const { studentTransactions, invoices, setReceiptTx } = useStudentPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="পেমেন্ট ইতিহাস (Transactions)"
        description="আপনার সম্পন্নকৃত ও যাচাইকৃত সকল লেনদেনের পূর্ণাঙ্গ বিবরণ।"
      />

      {studentTransactions.length === 0 ? (
        <EmptyState icon={GraduationCap} title="কোনো পেমেন্ট লেনদেনের রেকর্ড নেই" />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>রসিদ / ট্রানজেকশন</th>
                <th className={erpTh}>চালান</th>
                <th className={erpTh}>মাধ্যম</th>
                <th className={erpTh}>পরিমাণ</th>
                <th className={erpTh}>অবস্থা</th>
                <th className={erpTh}>তারিখ</th>
                <th className={`${erpTh} text-right`}>রসিদ</th>
              </tr>
            </thead>
            <tbody>
              {studentTransactions.map((tx) => {
                const inv = invoices.find((i) => i.id === tx.invoice_id);
                return (
                  <tr key={tx.id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-semibold text-[#15803D] tabular-nums`}>
                      {tx.receipt_no || tx.tran_id}
                    </td>
                    <td className={erpTd}>{inv?.title_bn || 'বিদ্যালয় ফি'}</td>
                    <td className={`${erpTd} uppercase font-medium text-[#475569]`}>{tx.gateway}</td>
                    <td className={`${erpTd} font-mono font-bold text-[#172033] tabular-nums`}>
                      ৳{Number(tx.amount).toLocaleString('en-US')}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone={getSemanticTone(tx.status)}>{tx.status}</StatusBadge>
                    </td>
                    <td className={`${erpTd} font-mono text-[#64748B] tabular-nums`}>
                      {new Date(tx.verified_at || tx.created_at).toLocaleDateString('en-GB')}
                    </td>
                    <td className={`${erpTd} text-right`}>
                      {tx.verified_server_side && (
                        <button
                          type="button"
                          onClick={() => setReceiptTx(tx)}
                          className={`${erpBtnSecondary} min-h-[32px] px-2.5 py-1`}
                        >
                          <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>রসিদ</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
