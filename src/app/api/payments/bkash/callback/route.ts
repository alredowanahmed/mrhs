import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { getTrustedAppUrl } from '@/lib/security/csrf';
import {
  bkashExecutePayment,
  bkashGrantToken,
  bkashQueryPayment,
  getBkashConfig,
} from '@/lib/erp/bkash';
import { settlePendingTransaction } from '@/lib/erp/mfs-sms';

export const dynamic = 'force-dynamic';

/**
 * Handles official bKash Tokenized Checkout redirect callback.
 * Never trusts query params alone — always verifies & executes server-to-server
 * with bKash and checks amount, currency, and paymentID match atomically.
 */
export async function GET(req: NextRequest) {
  const appUrl = getTrustedAppUrl(req);
  const redirectBase = `${appUrl}/student-portal/payments`;

  const tranId = req.nextUrl.searchParams.get('tran_id')?.trim() || '';
  const paymentID = req.nextUrl.searchParams.get('paymentID')?.trim() || '';
  const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase();

  if (!tranId) {
    return NextResponse.redirect(`${redirectBase}?payment=failed`);
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.redirect(`${redirectBase}?payment=verification_failed`);
  }

  const db = createServiceRoleClient();
  const { data: tx } = await (db.from('payment_transactions') as any)
    .select('*')
    .eq('tran_id', tranId)
    .eq('gateway', 'bkash')
    .maybeSingle();

  if (!tx) {
    return NextResponse.redirect(`${redirectBase}?payment=failed`);
  }

  if (tx.status === 'verified_paid') {
    return NextResponse.redirect(`${redirectBase}?payment=verified&tran_id=${encodeURIComponent(tranId)}`);
  }

  if (status !== 'success' || !paymentID || (tx.val_id && tx.val_id !== paymentID)) {
    const nextStatus = status === 'cancel' ? 'cancelled' : 'failed';
    await (db.from('payment_transactions') as any)
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .neq('status', 'verified_paid');
    return NextResponse.redirect(
      `${redirectBase}?payment=${nextStatus}&tran_id=${encodeURIComponent(tranId)}`
    );
  }

  const cfg = getBkashConfig();
  if (!cfg) {
    return NextResponse.redirect(`${redirectBase}?payment=verification_failed`);
  }

  try {
    const idToken = await bkashGrantToken(cfg);
    let result = await bkashExecutePayment(cfg, idToken, paymentID);

    // Fallback to status query if execute returned an already-completed / ambiguous code
    if (String(result?.transactionStatus || '').toLowerCase() !== 'completed') {
      const queried = await bkashQueryPayment(cfg, idToken, paymentID);
      if (String(queried?.transactionStatus || '').toLowerCase() === 'completed') {
        result = queried;
      }
    }

    const txStatus = String(result?.transactionStatus || '').toLowerCase();
    const paidAmount = Number(result?.amount || 0);
    const paidCurrency = String(result?.currency || 'BDT').toUpperCase();
    const bkashTrxId = String(result?.trxID || '').trim().toUpperCase();

    if (
      txStatus === 'completed' &&
      paidCurrency === 'BDT' &&
      paidAmount >= Number(tx.amount || 0) - 0.01 &&
      Boolean(bkashTrxId)
    ) {
      await settlePendingTransaction(db, {
        txId: tx.id,
        source: 'bkash_tokenized',
        smsPayload: {
          bkash_payment_id: paymentID,
          bkash_trx_id: bkashTrxId,
          customer_msisdn: result?.customerMsisdn || null,
          paid_amount: paidAmount,
        },
      });
      return NextResponse.redirect(
        `${redirectBase}?payment=verified&tran_id=${encodeURIComponent(tranId)}&trx=${encodeURIComponent(bkashTrxId)}`
      );
    }

    await (db.from('payment_transactions') as any)
      .update({
        status: 'failed',
        gateway_payload: {
          ...(tx.gateway_payload && typeof tx.gateway_payload === 'object' ? tx.gateway_payload : {}),
          bkash_status: result?.statusMessage || txStatus || 'unverified',
        },
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .neq('status', 'verified_paid');

    return NextResponse.redirect(
      `${redirectBase}?payment=verification_failed&tran_id=${encodeURIComponent(tranId)}`
    );
  } catch {
    return NextResponse.redirect(
      `${redirectBase}?payment=verification_failed&tran_id=${encodeURIComponent(tranId)}`
    );
  }
}
