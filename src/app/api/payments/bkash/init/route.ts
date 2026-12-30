import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { getTrustedAppUrl } from '@/lib/security/csrf';
import { recordAuditLog } from '@/lib/erp/audit';
import { bkashCreatePayment, bkashGrantToken, getBkashConfig } from '@/lib/erp/bkash';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const BkashInitSchema = z.object({
  invoiceId: z.string().uuid(),
});

/**
 * Initiates an official bKash Tokenized Checkout session (OTP + PIN on bKash's own server).
 * Computes the authoritative due amount exclusively from public.fee_invoices.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`bkash-init:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many payment attempts. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  const cfg = getBkashConfig();
  if (!cfg) {
    return NextResponse.json(
      {
        error:
          'অফিসিয়াল bKash Tokenized API (OTP/পিন পেমেন্ট) এখনো সার্ভারে কনফিগার করা হয়নি। নিচের ডাইরেক্ট MFS TrxID অপশন ব্যবহার করুন অথবা Vercel-এ BKASH_* key যোগ করুন।',
        code: 'BKASH_NOT_CONFIGURED',
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = BkashInitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid invoice payment request.' }, { status: 400 });
    }

    const userDb = auth.dbClient;
    const svcDb = isSupabaseServiceConfigured() ? createServiceRoleClient() : userDb;

    const { data: invoice, error: invErr } = await (userDb.from('fee_invoices') as any)
      .select('*, student:students(id, user_id, phone, student_code, full_name_en)')
      .eq('id', parsed.data.invoiceId)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'চালানটি খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    if (!isAdmin) {
      let authorized = false;
      if (invoice.student_id) {
        if (invoice.student?.user_id === auth.user.id) {
          authorized = true;
        } else {
          const { data: g1 } = await (svcDb.from('student_guardians') as any)
            .select('id')
            .eq('student_id', invoice.student_id)
            .eq('guardian_user_id', auth.user.id)
            .limit(1)
            .maybeSingle();
          if (g1?.id) {
            authorized = true;
          } else {
            const { data: gProfile } = await (svcDb.from('guardians') as any)
              .select('id')
              .eq('user_id', auth.user.id)
              .limit(1)
              .maybeSingle();
            if (gProfile?.id) {
              const { data: g2 } = await (svcDb.from('student_guardians') as any)
                .select('id')
                .eq('student_id', invoice.student_id)
                .eq('guardian_id', gProfile.id)
                .limit(1)
                .maybeSingle();
              if (g2?.id) authorized = true;
            }
          }
        }
      }
      if (!authorized) {
        return NextResponse.json(
          { error: 'এই চালানে পেমেন্ট করার অনুমতি আপনার নেই।' },
          { status: 403 }
        );
      }
    }

    if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.status === 'refunded') {
      return NextResponse.json(
        { error: `এই চালানে এখন পেমেন্ট করা যাবে না (${invoice.status})।` },
        { status: 400 }
      );
    }

    const dueAmount =
      Math.round(Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0)) * 100) / 100;
    if (dueAmount <= 0) {
      return NextResponse.json({ error: 'এই চালানে কোনো বকেয়া নেই।' }, { status: 400 });
    }

    const tranId = `BKT-${Date.now()}-${crypto.randomInt(1000, 9999)}`;
    const appUrl = getTrustedAppUrl(req);
    const callbackURL = `${appUrl}/api/payments/bkash/callback?tran_id=${encodeURIComponent(tranId)}`;

    // Record server-side initiated transaction before calling bKash
    const { data: txRow, error: txErr } = await (svcDb.from('payment_transactions') as any)
      .insert({
        invoice_id: invoice.id,
        student_id: invoice.student_id || null,
        admission_id: invoice.admission_id || null,
        gateway: 'bkash',
        tran_id: tranId,
        amount: dueAmount,
        currency: 'BDT',
        status: 'initiated',
        verified_server_side: false,
        verification_signature_valid: false,
        gateway_payload: {
          source: 'bkash_tokenized_api',
          sandbox: cfg.isSandbox,
          initiated_by: auth.user.id,
        },
      })
      .select('id')
      .single();

    if (txErr || !txRow?.id) {
      return NextResponse.json(
        { error: safeErrorMessage(txErr, 'bKash পেমেন্ট শুরু করা যায়নি।') },
        { status: 500 }
      );
    }

    const idToken = await bkashGrantToken(cfg);
    const bkashRes = await bkashCreatePayment(cfg, idToken, {
      amount: dueAmount,
      merchantInvoiceNumber: invoice.invoice_no || tranId,
      callbackURL,
      payerReference: invoice.student?.student_code || invoice.student?.phone || tranId,
    });

    await (svcDb.from('payment_transactions') as any)
      .update({
        status: 'pending',
        val_id: bkashRes.paymentID,
        gateway_payload: {
          source: 'bkash_tokenized_api',
          sandbox: cfg.isSandbox,
          payment_id: bkashRes.paymentID,
          initiated_by: auth.user.id,
        },
        updated_at: new Date().toISOString(),
      })
      .eq('id', txRow.id);

    await recordAuditLog(svcDb, {
      userId: auth.user.id,
      action: 'BKASH_TOKENIZED_INIT',
      entityType: 'payment_transactions',
      entityId: txRow.id,
      metadata: {
        invoice_id: invoice.id,
        tran_id: tranId,
        payment_id: bkashRes.paymentID,
        amount: dueAmount,
      },
    });

    return NextResponse.json(
      {
        bkashURL: bkashRes.bkashURL,
        paymentID: bkashRes.paymentID,
        tranId,
        amount: dueAmount,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'bKash Tokenized পেমেন্ট শুরু ব্যর্থ হয়েছে।') },
      { status: 502 }
    );
  }
}
