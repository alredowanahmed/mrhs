import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';
import { normalizeTrxId } from '@/lib/erp/mfs-sms';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/[\s\-()]+/g, '');
  if (digits.startsWith('+880')) return digits.slice(3);
  if (digits.startsWith('880') && digits.length === 13) return digits.slice(2);
  return digits;
}

const SubmitBanglaQrSchema = z.object({
  invoiceId: z.string().uuid(),
  referenceId: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z0-9-]{4,30}$/.test(v), 'সঠিক ট্রানজেকশন আইডি (Transaction ID) লিখুন।'),
  payerPhone: z
    .string()
    .trim()
    .transform(normalizeBdPhone)
    .refine((v) => /^01[3-9]\d{8}$/.test(v), 'সঠিক ১১ ডিজিটের ফোন নাম্বার দিন (যেমন: 01XXXXXXXXX)।'),
  payerApp: z.string().trim().max(50).optional(),
});

/**
 * Records a pending BanglaQR payment proof submitted by an authenticated student/guardian.
 * Authoritative due amount comes strictly from fee_invoices; Admin approves or verifies against bank statement.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`bqr-submit:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = SubmitBanglaQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid BanglaQR payment proof.' },
        { status: 400 }
      );
    }

    const { invoiceId, payerApp, payerPhone } = parsed.data;
    const cleanRef = normalizeTrxId(parsed.data.referenceId) || parsed.data.referenceId;

    const userDb = auth.dbClient;
    const svcDb = isSupabaseServiceConfigured() ? createServiceRoleClient() : userDb;

    const { data: invoice, error: invErr } = await (userDb.from('fee_invoices') as any)
      .select('*, student:students(id, user_id, full_name_bn)')
      .eq('id', invoiceId)
      .maybeSingle();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'চালানটি খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    if (!isAdmin) {
      let authorized = invoice.student?.user_id === auth.user.id;
      if (!authorized && invoice.student_id) {
        const { data: g1 } = await (svcDb.from('student_guardians') as any)
          .select('id')
          .eq('student_id', invoice.student_id)
          .eq('guardian_user_id', auth.user.id)
          .limit(1)
          .maybeSingle();
        if (g1?.id) {
          authorized = true;
        } else {
          const { data: gp } = await (svcDb.from('guardians') as any)
            .select('id')
            .eq('user_id', auth.user.id)
            .limit(1)
            .maybeSingle();
          if (gp?.id) {
            const { data: g2 } = await (svcDb.from('student_guardians') as any)
              .select('id')
              .eq('student_id', invoice.student_id)
              .eq('guardian_id', gp.id)
              .limit(1)
              .maybeSingle();
            if (g2?.id) authorized = true;
          }
        }
      }
      if (!authorized) {
        return NextResponse.json(
          { error: 'এই চালানে পেমেন্ট জমা দেওয়ার অনুমতি আপনার নেই।' },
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

    const tranId = `BQR-${cleanRef}`;
    const { data: dupTx } = await (svcDb.from('payment_transactions') as any)
      .select('id')
      .eq('tran_id', tranId)
      .in('status', ['pending', 'initiated', 'verified_paid'])
      .limit(1)
      .maybeSingle();

    if (dupTx?.id) {
      return NextResponse.json(
        { error: 'এই BanglaQR রেফারেন্স / TrxID ইতিমধ্যে ব্যবহৃত হয়েছে।' },
        { status: 409 }
      );
    }

    const { data: createdTx, error: txErr } = await (svcDb.from('payment_transactions') as any)
      .insert({
        invoice_id: invoice.id,
        student_id: invoice.student_id || null,
        admission_id: invoice.admission_id || null,
        gateway: 'banglaqr',
        tran_id: tranId,
        val_id: payerPhone,
        amount: dueAmount,
        currency: 'BDT',
        status: 'pending',
        verified_server_side: false,
        verification_signature_valid: false,
        gateway_payload: {
          source: 'banglaqr',
          trx_id: cleanRef,
          payer_phone: payerPhone,
          sender_number: payerPhone,
          payer_app: payerApp || 'BanglaQR',
          submitted_by_user_id: auth.user.id,
        },
      })
      .select('id, tran_id')
      .single();

    if (txErr || !createdTx) {
      if (txErr?.code === '23514') {
        return NextResponse.json(
          { error: 'প্রথমে Supabase SQL Editor-এ 024_banglaqr_payment_option.sql রান করুন।' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(txErr, 'BanglaQR পেমেন্ট তথ্য সংরক্ষণ করা যায়নি।') },
        { status: 500 }
      );
    }

    await (svcDb.from('fee_invoices') as any)
      .update({ status: 'pending_verification', updated_at: new Date().toISOString() })
      .eq('id', invoice.id)
      .eq('status', 'unpaid');

    await recordAuditLog(svcDb, {
      userId: auth.user.id,
      action: 'BANGLAQR_PAYMENT_SUBMITTED',
      entityType: 'payment_transactions',
      entityId: createdTx.id,
      metadata: {
        invoice_id: invoice.id,
        tran_id: tranId,
        payer_phone: payerPhone,
        payer_app: payerApp || 'BanglaQR',
        amount: dueAmount,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        status: 'pending',
        tranId: createdTx.tran_id,
        message:
          'বাংলা কিউআর পেমেন্ট তথ্য জমা হয়েছে! স্কুল অফিস যাচাই করে অনুমোদন করলেই ডিজিটাল রসিদ চলে আসবে।',
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'BanglaQR পেমেন্ট জমা ব্যর্থ হয়েছে।') },
      { status: 500 }
    );
  }
}
