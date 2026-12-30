import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';
import {
  isSmsWebhookConfigured,
  settlePendingTransaction,
  tryMatchIncomingSms,
} from '@/lib/erp/mfs-sms';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const ActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve_tx'),
    txId: z.string().uuid(),
  }),
  z.object({
    action: z.literal('reject_tx'),
    txId: z.string().uuid(),
    note: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal('rematch_sms'),
    smsId: z.string().uuid(),
  }),
]);

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const db = auth.dbClient;

    const [pendingTxRes, smsRes] = await Promise.all([
      (db.from('payment_transactions') as any)
        .select('*, invoice:fee_invoices(invoice_no, title_bn, amount, paid_amount), student:students(full_name_bn, student_code)')
        .in('gateway', ['bkash', 'nagad', 'upay', 'rocket', 'banglaqr'])
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(50),
      (db.from('incoming_mfs_sms') as any)
        .select('id, provider, sms_sender, trx_id, amount, sender_phone, match_status, matched_entity_type, matched_entity_id, matched_at, received_at, created_at')
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    const tableReady =
      !smsRes.error || (smsRes.error.code !== '42P01' && smsRes.error.code !== 'PGRST205');

    return NextResponse.json(
      {
        webhookConfigured: isSmsWebhookConfigured(),
        tableReady,
        pendingTransactions: Array.isArray(pendingTxRes.data) ? pendingTxRes.data : [],
        smsLogs: tableReady && Array.isArray(smsRes.data) ? smsRes.data : [],
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to load MFS verification logs.') },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`mfs-admin:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid action payload.' }, { status: 400 });
    }

    const db = auth.dbClient;

    if (parsed.data.action === 'approve_tx') {
      const res = await settlePendingTransaction(db, {
        txId: parsed.data.txId,
        verifiedByUserId: auth.user.id,
        source: 'admin_manual',
      });
      if (!res.settled) {
        return NextResponse.json(
          { error: 'লেনদেনটি ইতিমধ্যে যাচাইকৃত অথবা খুঁজে পাওয়া যায়নি।' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: true, receiptNo: res.receiptNo, message: `পেমেন্ট অনুমোদিত হয়েছে (রসিদ: ${res.receiptNo})` },
        { status: 200 }
      );
    }

    if (parsed.data.action === 'reject_tx') {
      const { data: tx } = await (db.from('payment_transactions') as any)
        .select('id, invoice_id, tran_id, gateway, amount, status, gateway_payload')
        .eq('id', parsed.data.txId)
        .maybeSingle();

      if (!tx || tx.status === 'verified_paid') {
        return NextResponse.json({ error: 'এই লেনদেনটি বাতিল করা যাবে না।' }, { status: 400 });
      }

      const nowIso = new Date().toISOString();
      await (db.from('payment_transactions') as any)
        .update({
          status: 'failed',
          verified_by: auth.user.id,
          gateway_payload: {
            ...(tx.gateway_payload && typeof tx.gateway_payload === 'object' ? tx.gateway_payload : {}),
            reject_note: parsed.data.note?.trim() || 'Admin rejected',
          },
          updated_at: nowIso,
        })
        .eq('id', tx.id)
        .neq('status', 'verified_paid');

      // Revert invoice status back to unpaid/partial if stuck on pending_verification
      const { data: inv } = await (db.from('fee_invoices') as any)
        .select('id, paid_amount, status')
        .eq('id', tx.invoice_id)
        .maybeSingle();

      if (inv && inv.status === 'pending_verification') {
        await (db.from('fee_invoices') as any)
          .update({
            status: Number(inv.paid_amount || 0) > 0 ? 'partial' : 'unpaid',
            updated_at: nowIso,
          })
          .eq('id', inv.id);
      }

      await recordAuditLog(db, {
        userId: auth.user.id,
        action: 'MFS_TX_ADMIN_REJECTED',
        entityType: 'payment_transactions',
        entityId: tx.id,
        metadata: { tran_id: tx.tran_id, gateway: tx.gateway, note: parsed.data.note || null },
      });

      return NextResponse.json({ ok: true, message: 'TrxID বাতিল করা হয়েছে।' }, { status: 200 });
    }

    // action === 'rematch_sms'
    const { data: smsRow } = await (db.from('incoming_mfs_sms') as any)
      .select('*')
      .eq('id', parsed.data.smsId)
      .maybeSingle();

    if (!smsRow) {
      return NextResponse.json({ error: 'SMS লগ খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const match = await tryMatchIncomingSms(db, smsRow);
    return NextResponse.json(
      {
        ok: true,
        matched: match.matched,
        matchStatus: match.matchStatus,
        message: match.matched
          ? `সফলভাবে মিলে গেছে (${match.referenceCode || match.receiptNo || ''})`
          : 'কোনো মিল থাকা Pending TrxID পাওয়া যায়নি।',
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Action failed.') },
      { status: 500 }
    );
  }
}
