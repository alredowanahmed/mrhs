import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { recordAuditLog } from '@/lib/erp/audit';
import { getTrustedAppUrl } from '@/lib/security/csrf';

export const dynamic = 'force-dynamic';

async function parseIncomingPayload(req: NextRequest): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    result[k] = v;
  });

  const contentType = req.headers.get('content-type') || '';
  try {
    if (contentType.includes('application/json')) {
      const json = await req.json();
      if (json && typeof json === 'object') {
        for (const [k, v] of Object.entries(json)) {
          if (v !== undefined && v !== null) result[k] = String(v);
        }
      }
    } else if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      formData.forEach((v, k) => {
        if (typeof v === 'string') result[k] = v;
      });
    } else {
      const text = await req.text();
      if (text) {
        const params = new URLSearchParams(text);
        params.forEach((v, k) => {
          result[k] = v;
        });
      }
    }
  } catch {
    // ignore empty/unparseable body if query params carry callback state
  }

  return result;
}

function verifyHmacSignature(payload: Record<string, string>, signatureHeader: string | null): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const canonical = `${payload.tran_id || ''}:${payload.val_id || ''}:${payload.amount || ''}`;
  const expected = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

async function handleCallback(req: NextRequest) {
  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server to process payment webhooks.' },
      { status: 503 }
    );
  }

  const db = createServiceRoleClient();
  const payload = await parseIncomingPayload(req);
  const tranId = (payload.tran_id || '').trim();
  const valId = (payload.val_id || '').trim();
  const callbackMode = payload.callback || '';
  const appUrl = getTrustedAppUrl(req);

  if (!tranId) {
    return NextResponse.json({ error: 'Missing tran_id in payment webhook.' }, { status: 400 });
  }

  const { data: tx, error: txErr } = await (db.from('payment_transactions') as any)
    .select('*')
    .eq('tran_id', tranId)
    .single();

  if (txErr || !tx) {
    return NextResponse.json({ error: 'Transaction record not found.' }, { status: 404 });
  }

  // Handle explicit fail/cancel callbacks without trusting success
  if (callbackMode === 'fail' || callbackMode === 'cancel' || payload.status === 'FAILED' || payload.status === 'CANCELLED') {
    const nextStatus = callbackMode === 'cancel' || payload.status === 'CANCELLED' ? 'cancelled' : 'failed';
    if (tx.status !== 'verified_paid') {
      await (db.from('payment_transactions') as any)
        .update({
          status: nextStatus,
          gateway_payload: payload,
          updated_at: new Date().toISOString(),
        })
        .eq('id', tx.id)
        .neq('status', 'verified_paid');

      await (db.from('fee_invoices') as any)
        .update({ status: 'unpaid', updated_at: new Date().toISOString() })
        .eq('id', tx.invoice_id)
        .eq('status', 'pending_verification');
    }

    if (callbackMode) {
      return NextResponse.redirect(
        `${appUrl}/student-portal?payment=${nextStatus}&tran_id=${encodeURIComponent(tranId)}`
      );
    }
    return NextResponse.json({ verified: false, status: nextStatus }, { status: 200 });
  }

  // Server-to-server verification (SSLCommerz Validator API or HMAC secret)
  const storeId = process.env.SSLCZ_STORE_ID;
  const storePassword = process.env.SSLCZ_STORE_PASSWORD;
  const isSandbox = process.env.SSLCZ_IS_SANDBOX !== 'false';
  const signatureHeader = req.headers.get('x-webhook-signature');

  let verified = false;
  let signatureValid = false;
  let validationData: Record<string, any> = payload;

  if (storeId && storePassword && valId) {
    const validatorBase = isSandbox
      ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
      : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';

    const verifyUrl = `${validatorBase}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(
      storeId
    )}&store_passwd=${encodeURIComponent(storePassword)}&format=json`;

    const res = await fetch(verifyUrl, { method: 'GET', cache: 'no-store' });
    const gwValidation = await res.json();
    validationData = gwValidation;

    const gwStatus = String(gwValidation?.status || '').toUpperCase();
    const gwAmount = Number(gwValidation?.amount || 0);
    const gwCurrency = String(gwValidation?.currency || 'BDT').toUpperCase();
    const gwTranId = String(gwValidation?.tran_id || '');

    if (
      (gwStatus === 'VALID' || gwStatus === 'VALIDATED') &&
      gwTranId === tx.tran_id &&
      gwCurrency === tx.currency &&
      gwAmount >= Number(tx.amount) - 0.01
    ) {
      verified = true;
      signatureValid = true;
    }
  } else if (verifyHmacSignature(payload, signatureHeader)) {
    const paidAmount = Number(payload.amount || 0);
    if (paidAmount >= Number(tx.amount) - 0.01) {
      verified = true;
      signatureValid = true;
    }
  }

  if (!verified) {
    await (db.from('payment_transactions') as any)
      .update({
        status: 'failed',
        val_id: valId || tx.val_id,
        verified_server_side: false,
        verification_signature_valid: false,
        gateway_payload: validationData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .neq('status', 'verified_paid');

    if (callbackMode) {
      return NextResponse.redirect(
        `${appUrl}/student-portal?payment=verification_failed&tran_id=${encodeURIComponent(tranId)}`
      );
    }
    return NextResponse.json(
      { error: 'Server-side gateway verification failed.', verified: false },
      { status: 400 }
    );
  }

  // Atomic idempotent transition to verified_paid to prevent concurrent double-credit
  if (tx.status !== 'verified_paid') {
    const nowIso = new Date().toISOString();
    const receiptNo = tx.receipt_no || `RCPT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: claimedTx } = await (db.from('payment_transactions') as any)
      .update({
        status: 'verified_paid',
        val_id: valId || tx.val_id,
        verified_server_side: true,
        verification_signature_valid: signatureValid,
        gateway_payload: validationData,
        receipt_no: receiptNo,
        verified_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', tx.id)
      .neq('status', 'verified_paid')
      .select('id')
      .maybeSingle();

    if (claimedTx?.id) {
      const { data: invoice } = await (db.from('fee_invoices') as any)
        .select('id, amount, paid_amount, student_id, admission_id, title_bn')
        .eq('id', tx.invoice_id)
        .single();

      if (invoice) {
        const nextPaid = Number(invoice.paid_amount || 0) + Number(tx.amount || 0);
        const nextInvStatus = nextPaid >= Number(invoice.amount || 0) ? 'paid' : 'partial';

        await (db.from('fee_invoices') as any)
          .update({
            paid_amount: nextPaid,
            status: nextInvStatus,
            updated_at: nowIso,
          })
          .eq('id', invoice.id);

        if (invoice.admission_id) {
          await (db.from('student_admissions') as any)
            .update({
              payment_status: nextInvStatus === 'paid' ? 'paid' : 'pending',
              payment_amount: nextPaid,
              payment_method: tx.gateway,
              transaction_id: tx.tran_id,
              paid_at: nowIso,
            })
            .eq('id', invoice.admission_id);
        }

        if (invoice.student_id) {
          await (db.from('portal_notifications') as any).insert({
            target_role: 'student',
            student_id: invoice.student_id,
            title_bn: 'অনলাইন ফি পরিশোধ নিশ্চিত হয়েছে',
            title_en: 'Online Fee Payment Verified',
            body: `${invoice.title_bn} বাবদ ৳${tx.amount} সফলভাবে যাচাই ও গৃহীত হয়েছে। রসিদ নম্বর: ${receiptNo}`,
            link_url: '/student-portal',
          });
        }
      }

      await recordAuditLog(db, {
        userId: null,
        action: 'PAYMENT_WEBHOOK_VERIFIED',
        entityType: 'payment_transactions',
        entityId: tx.id,
        metadata: {
          tran_id: tx.tran_id,
          val_id: valId || null,
          amount: tx.amount,
          receipt_no: receiptNo,
        },
      });
    }
  }

  if (callbackMode) {
    return NextResponse.redirect(
      `${appUrl}/student-portal?payment=verified&tran_id=${encodeURIComponent(tranId)}`
    );
  }

  return NextResponse.json({ verified: true, tran_id: tranId }, { status: 200 });
}

export async function POST(req: NextRequest) {
  return handleCallback(req);
}

export async function GET(req: NextRequest) {
  return handleCallback(req);
}
