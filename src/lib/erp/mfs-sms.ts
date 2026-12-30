import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { recordAuditLog } from '@/lib/erp/audit';

export type MfsProvider = 'bkash' | 'nagad' | 'upay' | 'rocket';
export type MfsSmsProvider = MfsProvider | 'unknown';

export interface ParsedMfsSms {
  provider: MfsSmsProvider;
  trxId: string | null;
  amount: number | null;
  senderPhone: string | null;
}

export interface MfsMatchResult {
  matched: boolean;
  matchStatus: 'matched_admission' | 'matched_invoice' | 'unmatched' | 'ignored';
  entityType?: 'student_admissions' | 'payment_transactions';
  entityId?: string;
  receiptNo?: string | null;
  referenceCode?: string | null;
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] || d);
}

export function normalizeTrxId(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = normalizeDigits(raw).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{6,25}$/.test(cleaned)) return null;
  return cleaned;
}

export function normalizeMfsPhone(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = normalizeDigits(raw).replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13 && digits.length <= 14) {
    digits = digits.slice(2);
  }
  if (/^01[3-9]\d{8,9}$/.test(digits)) return digits;
  return null;
}

export function isSmsWebhookConfigured(): boolean {
  return Boolean(process.env.SMS_WEBHOOK_SECRET && process.env.SMS_WEBHOOK_SECRET.trim().length >= 8);
}

/**
 * Constant-time verification of the server-only SMS_WEBHOOK_SECRET.
 * Accepts `x-webhook-secret: <secret>` or `Authorization: Bearer <secret>`.
 * Fail-closed when SMS_WEBHOOK_SECRET is unset.
 */
export function verifySmsWebhookSecret(req: NextRequest): { ok: boolean; reason?: 'not_configured' | 'invalid' } {
  const configured = process.env.SMS_WEBHOOK_SECRET?.trim();
  if (!configured || configured.length < 8) {
    return { ok: false, reason: 'not_configured' };
  }

  const headerSecret = req.headers.get('x-webhook-secret')?.trim();
  const authHeader = req.headers.get('authorization')?.trim();
  const bearerSecret =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const provided = headerSecret || bearerSecret || '';
  if (!provided) return { ok: false, reason: 'invalid' };

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length) return { ok: false, reason: 'invalid' };
  return crypto.timingSafeEqual(a, b) ? { ok: true } : { ok: false, reason: 'invalid' };
}

function detectProvider(message: string, smsSender?: string | null, hint?: string | null): MfsSmsProvider {
  const normalizedHint = (hint || '').toLowerCase().trim();
  if (
    normalizedHint === 'bkash' ||
    normalizedHint === 'nagad' ||
    normalizedHint === 'upay' ||
    normalizedHint === 'rocket'
  ) {
    return normalizedHint;
  }

  const haystack = `${smsSender || ''} ${message}`.toLowerCase();
  if (haystack.includes('bkash')) return 'bkash';
  if (haystack.includes('nagad')) return 'nagad';
  if (haystack.includes('upay')) return 'upay';
  if (haystack.includes('rocket') || haystack.includes('16216') || haystack.includes('dbbl')) return 'rocket';
  return 'unknown';
}

function parseAmountValue(raw?: string | null): number | null {
  if (!raw) return null;
  const cleaned = normalizeDigits(raw).replace(/,/g, '').trim();
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val <= 0 || val > 5_000_000) return null;
  return Math.round(val * 100) / 100;
}

/**
 * Parses official incoming credit SMS messages from bKash, Nagad, Rocket, and Upay.
 * Only treats incoming/received payment SMS as matchable (ignores outgoing/OTP/promo SMS).
 */
export function parseMfsSms(
  rawMessage: string,
  smsSender?: string | null,
  hintProvider?: string | null
): ParsedMfsSms {
  const message = normalizeDigits(rawMessage).replace(/\s+/g, ' ').trim();
  const lower = message.toLowerCase();
  const provider = detectProvider(message, smsSender, hintProvider);

  // Ignore outgoing payments, cash-out alerts, OTPs, and PIN messages
  const isIncoming =
    lower.includes('received') ||
    lower.includes('cash in') ||
    lower.includes('payment from') ||
    lower.includes('credited') ||
    lower.includes('deposited') ||
    lower.includes('পেয়েছেন') ||
    lower.includes('গ্রহণ');

  const isOutgoingOnly =
    (lower.includes('sent tk') ||
      lower.includes('cash out tk') ||
      lower.includes('payment of tk') ||
      lower.includes('your otp') ||
      lower.includes('verification code')) &&
    !lower.includes('received');

  if (!isIncoming || isOutgoingOnly) {
    return { provider, trxId: null, amount: null, senderPhone: null };
  }

  // Extract Transaction ID across bKash/Nagad/Rocket/Upay phrasing
  const trxPatterns = [
    /\bTrxID\s*[:#-]?\s*([A-Z0-9]{6,25})\b/i,
    /\bTxnId\s*[:#-]?\s*([A-Z0-9]{6,25})\b/i,
    /\bTXN\s*(?:ID)?\s*[:#-]?\s*([A-Z0-9]{6,25})\b/i,
    /\bTrans(?:action)?\s*ID\s*[:#-]?\s*([A-Z0-9]{6,25})\b/i,
    /\bTrx\s*[:#-]?\s*([A-Z0-9]{6,25})\b/i,
  ];
  let trxId: string | null = null;
  for (const re of trxPatterns) {
    const m = message.match(re);
    if (m?.[1]) {
      trxId = normalizeTrxId(m[1]);
      if (trxId) break;
    }
  }

  // Extract received amount (Tk / BDT / ৳)
  const amountPatterns = [
    /(?:received(?:\s+payment|\s+cash\s*in)?|credited|cash\s*in)\s*(?:of\s*)?(?:Tk\.?|BDT|৳)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:Amount)\s*[:\-]?\s*(?:Tk\.?|BDT|৳)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:Tk\.?|BDT|৳)\s*([\d,]+(?:\.\d{1,2})?)\s*(?:received|credited)/i,
    /(?:Tk\.?|BDT|৳)\s*([\d,]+(?:\.\d{1,2})?)/i,
  ];
  let amount: number | null = null;
  for (const re of amountPatterns) {
    const m = message.match(re);
    if (m?.[1]) {
      amount = parseAmountValue(m[1]);
      if (amount !== null) break;
    }
  }

  // Extract sender BD mobile number (11 digits, or 12 digits for Rocket check digit)
  const senderPatterns = [
    /\bfrom\s*(?:A\/C\s*[:\-]?\s*)?(?:\+?88)?(01[3-9]\d{8,9})\b/i,
    /\bSender\s*[:\-]?\s*(?:\+?88)?(01[3-9]\d{8,9})\b/i,
    /\bA\/C\s*[:\-]?\s*(?:\+?88)?(01[3-9]\d{8,9})\b/i,
  ];
  let senderPhone: string | null = null;
  for (const re of senderPatterns) {
    const m = message.match(re);
    if (m?.[1]) {
      senderPhone = normalizeMfsPhone(m[1]);
      if (senderPhone) break;
    }
  }

  return { provider, trxId, amount, senderPhone };
}

export function buildMfsTranId(gateway: MfsProvider, trxId: string): string {
  return `${gateway.toUpperCase()}-${trxId.toUpperCase()}`;
}

export function buildReceiptNo(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(100000, 999999);
  return `RCPT-${year}-${rand}`;
}

/**
 * Atomically marks a pending payment_transaction as verified_paid and updates its fee_invoice.
 * Safe against concurrent webhook + manual approval double-credits.
 */
export async function settlePendingTransaction(
  db: any,
  opts: {
    txId: string;
    verifiedByUserId?: string | null;
    source: 'sms_webhook' | 'sms_reverse_match' | 'bkash_tokenized' | 'admin_manual';
    smsRowId?: string | null;
    smsPayload?: Record<string, unknown> | null;
  }
): Promise<{ settled: boolean; receiptNo?: string; invoiceId?: string; amount?: number }> {
  const { data: tx } = await db
    .from('payment_transactions')
    .select('*')
    .eq('id', opts.txId)
    .maybeSingle();

  if (!tx || tx.status === 'verified_paid') {
    return { settled: false };
  }

  const nowIso = new Date().toISOString();
  const receiptNo = tx.receipt_no || buildReceiptNo();
  const mergedPayload = {
    ...(tx.gateway_payload && typeof tx.gateway_payload === 'object' ? tx.gateway_payload : {}),
    verification_source: opts.source,
    ...(opts.smsRowId ? { matched_sms_id: opts.smsRowId } : {}),
    ...(opts.smsPayload ? { sms: opts.smsPayload } : {}),
  };

  // Atomic guard: only transition if not already verified_paid
  const { data: claimed } = await db
    .from('payment_transactions')
    .update({
      status: 'verified_paid',
      verified_server_side: true,
      verification_signature_valid: opts.source !== 'admin_manual',
      gateway_payload: mergedPayload,
      receipt_no: receiptNo,
      verified_at: nowIso,
      verified_by: opts.verifiedByUserId || null,
      updated_at: nowIso,
    })
    .eq('id', tx.id)
    .neq('status', 'verified_paid')
    .select('id, invoice_id, amount, gateway, tran_id')
    .maybeSingle();

  if (!claimed?.id) return { settled: false };

  const { data: invoice } = await db
    .from('fee_invoices')
    .select('id, amount, paid_amount, student_id, admission_id, title_bn')
    .eq('id', claimed.invoice_id)
    .maybeSingle();

  if (invoice) {
    const nextPaid = Math.round((Number(invoice.paid_amount || 0) + Number(claimed.amount || 0)) * 100) / 100;
    const nextInvStatus = nextPaid >= Number(invoice.amount || 0) - 0.01 ? 'paid' : 'partial';

    await db
      .from('fee_invoices')
      .update({
        paid_amount: nextPaid,
        status: nextInvStatus,
        updated_at: nowIso,
      })
      .eq('id', invoice.id);

    if (invoice.student_id) {
      try {
        await db.from('portal_notifications').insert({
          target_role: 'student',
          student_id: invoice.student_id,
          title_bn: 'মোবাইল পেমেন্ট যাচাই ও সম্পন্ন হয়েছে',
          title_en: 'MFS Payment Verified',
          body: `${invoice.title_bn} বাবদ ৳${claimed.amount} (${String(claimed.gateway).toUpperCase()} TrxID: ${claimed.tran_id}) যাচাই হয়েছে। রসিদ নম্বর: ${receiptNo}`,
          link_url: '/student-portal/receipts',
        });
      } catch {
        // Non-blocking notification
      }
    }
  }

  await recordAuditLog(db, {
    userId: opts.verifiedByUserId || null,
    action:
      opts.source === 'admin_manual'
        ? 'MFS_TX_ADMIN_APPROVED'
        : opts.source === 'bkash_tokenized'
          ? 'BKASH_TOKENIZED_VERIFIED'
          : 'MFS_TX_SMS_AUTO_VERIFIED',
    entityType: 'payment_transactions',
    entityId: claimed.id,
    metadata: {
      gateway: claimed.gateway,
      tran_id: claimed.tran_id,
      amount: claimed.amount,
      receipt_no: receiptNo,
      source: opts.source,
      matched_sms_id: opts.smsRowId || null,
    },
  });

  return { settled: true, receiptNo, invoiceId: claimed.invoice_id, amount: Number(claimed.amount) };
}

/**
 * Atomically marks a pending admission MFS payment as paid and writes admission_payments ledger.
 */
export async function settlePendingAdmission(
  db: any,
  opts: {
    admissionId: string;
    smsRowId?: string | null;
    smsAmount: number;
    smsSenderPhone?: string | null;
  }
): Promise<{ settled: boolean; applicationNo?: string }> {
  const nowIso = new Date().toISOString();

  const { data: claimed } = await db
    .from('student_admissions')
    .update({
      payment_status: 'paid',
      paid_at: nowIso,
      review_notes: 'SMS অটো-ভেরিফিকেশনের মাধ্যমে ভর্তি ফি যাচাই সম্পন্ন হয়েছে',
    })
    .eq('id', opts.admissionId)
    .eq('payment_status', 'pending')
    .select('id, application_no, payment_method, transaction_id, payment_sender_number, payment_amount, applicant_user_id')
    .maybeSingle();

  if (!claimed?.id) return { settled: false };

  const gateway = String(claimed.payment_method || 'bkash').toLowerCase();
  const tranId = String(claimed.transaction_id || `MFS-${claimed.application_no}`).toUpperCase();

  try {
    await db.from('admission_payments').upsert(
      {
        admission_id: claimed.id,
        application_no: claimed.application_no,
        gateway,
        amount: Number(claimed.payment_amount || opts.smsAmount),
        currency: 'BDT',
        status: 'paid',
        tran_id: tranId,
        val_id: claimed.payment_sender_number || opts.smsSenderPhone || null,
        gateway_payload: {
          verification_source: 'sms_webhook',
          matched_sms_id: opts.smsRowId || null,
          sms_amount: opts.smsAmount,
          sms_sender_phone: opts.smsSenderPhone || null,
        },
        updated_at: nowIso,
      },
      { onConflict: 'tran_id' }
    );
  } catch {
    // Non-blocking if admission_payments migration pending
  }

  if (claimed.applicant_user_id) {
    try {
      await db.from('portal_notifications').insert({
        recipient_user_id: claimed.applicant_user_id,
        target_role: 'guardian',
        title_bn: `ভর্তি ফি অটো-যাচাই সম্পন্ন (${claimed.application_no})`,
        title_en: `Admission Payment Auto-Verified (${claimed.application_no})`,
        body: `আপনার ৳${claimed.payment_amount} পেমেন্ট (${gateway.toUpperCase()} TrxID: ${tranId}) SMS-এর মাধ্যমে সফলভাবে যাচাই হয়েছে।`,
        link_url: '/admission-portal',
      });
    } catch {
      // Non-blocking notification
    }
  }

  await recordAuditLog(db, {
    userId: null,
    action: 'ADMISSION_PAYMENT_SMS_AUTO_VERIFIED',
    entityType: 'student_admissions',
    entityId: claimed.id,
    metadata: {
      application_no: claimed.application_no,
      gateway,
      transaction_id: tranId,
      sms_amount: opts.smsAmount,
      matched_sms_id: opts.smsRowId || null,
    },
  });

  return { settled: true, applicationNo: claimed.application_no };
}

/**
 * Attempts to match an incoming_mfs_sms row against:
 * 1) pending student_admissions (payment_method + transaction_id + amount)
 * 2) pending payment_transactions (gateway + tran_id + amount)
 */
export async function tryMatchIncomingSms(db: any, smsRow: any): Promise<MfsMatchResult> {
  const provider = String(smsRow?.provider || 'unknown') as MfsSmsProvider;
  const trxId = normalizeTrxId(smsRow?.trx_id);
  const amount = Number(smsRow?.amount || 0);

  if (provider === 'unknown' || !trxId || !(amount > 0)) {
    return { matched: false, matchStatus: 'ignored' };
  }

  const nowIso = new Date().toISOString();

  // 1) Try matching pending admission payment
  const { data: adm } = await db
    .from('student_admissions')
    .select('id, application_no, payment_amount, payment_status')
    .eq('payment_method', provider)
    .ilike('transaction_id', trxId)
    .eq('payment_status', 'pending')
    .limit(1)
    .maybeSingle();

  if (adm?.id && amount >= Number(adm.payment_amount || 0) - 0.01) {
    const res = await settlePendingAdmission(db, {
      admissionId: adm.id,
      smsRowId: smsRow.id,
      smsAmount: amount,
      smsSenderPhone: smsRow.sender_phone || null,
    });
    if (res.settled) {
      await db
        .from('incoming_mfs_sms')
        .update({
          match_status: 'matched_admission',
          matched_entity_type: 'student_admissions',
          matched_entity_id: adm.id,
          matched_at: nowIso,
        })
        .eq('id', smsRow.id);

      return {
        matched: true,
        matchStatus: 'matched_admission',
        entityType: 'student_admissions',
        entityId: adm.id,
        referenceCode: adm.application_no,
      };
    }
  }

  // 2) Try matching pending student fee payment_transactions
  const expectedTranId = buildMfsTranId(provider, trxId);
  const { data: tx } = await db
    .from('payment_transactions')
    .select('id, amount, status, tran_id')
    .eq('gateway', provider)
    .in('status', ['pending', 'initiated'])
    .or(`tran_id.eq.${expectedTranId},tran_id.eq.${trxId}`)
    .limit(1)
    .maybeSingle();

  if (tx?.id && amount >= Number(tx.amount || 0) - 0.01) {
    const res = await settlePendingTransaction(db, {
      txId: tx.id,
      source: 'sms_webhook',
      smsRowId: smsRow.id,
      smsPayload: {
        provider,
        trx_id: trxId,
        amount,
        sender_phone: smsRow.sender_phone || null,
      },
    });
    if (res.settled) {
      await db
        .from('incoming_mfs_sms')
        .update({
          match_status: 'matched_invoice',
          matched_entity_type: 'payment_transactions',
          matched_entity_id: tx.id,
          matched_at: nowIso,
        })
        .eq('id', smsRow.id);

      return {
        matched: true,
        matchStatus: 'matched_invoice',
        entityType: 'payment_transactions',
        entityId: tx.id,
        receiptNo: res.receiptNo || null,
        referenceCode: tx.tran_id,
      };
    }
  }

  return { matched: false, matchStatus: 'unmatched' };
}

/**
 * Reverse-order match: if the SMS arrived before the parent submitted the TrxID,
 * immediately verify the pending admission or invoice transaction.
 */
export async function tryMatchWithExistingSms(
  db: any,
  opts: {
    entityType: 'student_admissions' | 'payment_transactions';
    entityId: string;
    provider: MfsProvider;
    trxId: string;
    expectedAmount: number;
  }
): Promise<{ matched: boolean; receiptNo?: string }> {
  try {
    const cleanTrx = normalizeTrxId(opts.trxId);
    if (!cleanTrx) return { matched: false };

    const { data: sms } = await db
      .from('incoming_mfs_sms')
      .select('*')
      .eq('provider', opts.provider)
      .ilike('trx_id', cleanTrx)
      .eq('match_status', 'unmatched')
      .limit(1)
      .maybeSingle();

    if (!sms?.id) return { matched: false };
    const smsAmount = Number(sms.amount || 0);
    if (smsAmount < Number(opts.expectedAmount || 0) - 0.01) {
      return { matched: false };
    }

    const nowIso = new Date().toISOString();

    if (opts.entityType === 'student_admissions') {
      const settled = await settlePendingAdmission(db, {
        admissionId: opts.entityId,
        smsRowId: sms.id,
        smsAmount,
        smsSenderPhone: sms.sender_phone || null,
      });
      if (settled.settled) {
        await db
          .from('incoming_mfs_sms')
          .update({
            match_status: 'matched_admission',
            matched_entity_type: 'student_admissions',
            matched_entity_id: opts.entityId,
            matched_at: nowIso,
          })
          .eq('id', sms.id)
          .eq('match_status', 'unmatched');
        return { matched: true };
      }
      return { matched: false };
    }

    const settled = await settlePendingTransaction(db, {
      txId: opts.entityId,
      source: 'sms_reverse_match',
      smsRowId: sms.id,
      smsPayload: {
        provider: opts.provider,
        trx_id: cleanTrx,
        amount: smsAmount,
        sender_phone: sms.sender_phone || null,
      },
    });
    if (settled.settled) {
      await db
        .from('incoming_mfs_sms')
        .update({
          match_status: 'matched_invoice',
          matched_entity_type: 'payment_transactions',
          matched_entity_id: opts.entityId,
          matched_at: nowIso,
        })
        .eq('id', sms.id)
        .eq('match_status', 'unmatched');
      return { matched: true, receiptNo: settled.receiptNo };
    }
    return { matched: false };
  } catch {
    // Non-blocking if migration 023 hasn't been executed yet
    return { matched: false };
  }
}
