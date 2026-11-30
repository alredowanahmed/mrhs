'use client';

import React from 'react';
import { CreditCard, Printer, Receipt } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  StatCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '@/components/erp/ui/erp-styles';

export default function StudentInvoicesPage() {
  const { studentInvoices, studentTransactions, payingInvoiceId, handlePayOnline, setReceiptTx } =
    useStudentPortal();

  const totalAmount = studentInvoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalPaid = studentInvoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const totalDue = Math.max(0, totalAmount - totalPaid);

  return (
    <div className="space-y-5">
      <PageHeader
        title="বেতন ও ফি চালান (Fee Invoices)"
        description="আপনার সকল ফি চালান, বকেয়া হিসাব এবং নিরাপদ অনলাইন পেমেন্ট।"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="মোট চালান" value={`৳${totalAmount.toLocaleString('en-US')}`} icon={Receipt} />
        <StatCard label="মোট পরিশোধিত" value={`৳${totalPaid.toLocaleString('en-US')}`} tone="green" />
        <StatCard
          label="বর্তমান বকেয়া"
          value={`৳${totalDue.toLocaleString('en-US')}`}
          tone={totalDue > 0 ? 'warning' : 'green'}
        />
      </div>

      {studentInvoices.length === 0 ? (
        <EmptyState icon={Receipt} title="কোনো ফি চালান পাওয়া যায়নি" />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>চালান নম্বর</th>
                <th className={erpTh}>বিবরণ</th>
                <th className={erpTh}>মোট ফি</th>
                <th className={erpTh}>বকেয়া</th>
                <th className={erpTh}>অবস্থা</th>
                <th className={`${erpTh} text-right`}>কার্যক্রম</th>
              </tr>
            </thead>
            <tbody>
              {studentInvoices.map((inv) => {
                const due = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
                const tx = studentTransactions.find((t) => t.invoice_id === inv.id && t.verified_server_side);
                return (
                  <tr key={inv.id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-semibold text-[#15803D] tabular-nums`}>
                      {inv.invoice_no}
                    </td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{inv.title_bn}</div>
                      {inv.due_date && (
                        <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                          শেষ তারিখ: {inv.due_date}
                        </div>
                      )}
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums`}>৳{Number(inv.amount).toLocaleString('en-US')}</td>
                    <td className={`${erpTd} font-mono font-bold tabular-nums ${due > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                      ৳{due.toLocaleString('en-US')}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone={getSemanticTone(inv.status)}>{inv.status}</StatusBadge>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center gap-2">
                        {due > 0 && inv.status !== 'paid' && inv.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={payingInvoiceId === inv.id}
                            onClick={() => handlePayOnline(inv.id)}
                            className={`${erpBtnPrimary} min-h-[34px] px-3 py-1.5`}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{payingInvoiceId === inv.id ? 'সংযুক্ত হচ্ছে...' : 'অনলাইনে পরিশোধ'}</span>
                          </button>
                        )}
                        {tx && (
                          <button
                            type="button"
                            onClick={() => setReceiptTx(tx)}
                            className={`${erpBtnSecondary} min-h-[34px] px-2.5 py-1.5`}
                          >
                            <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>রসিদ</span>
                          </button>
                        )}
                      </div>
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
