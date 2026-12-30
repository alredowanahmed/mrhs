import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';
import {
  buildMfsTranId,
  normalizeMfsPhone,
  normalizeTrxId,
  tryMatchWithExistingSms,
  type MfsProvider,
} from '@/lib/erp/mfs-sms';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const SubmitInvoiceMfsSchema = z
  .object({
    invoiceId: z.string().uuid(),
    gateway: z.enum(['bkash', 'nagad', 'upay', 'rocket']),
    senderNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, '')),
    transactionId: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => /^[A-Z0-9]{6,25}$/.test(v), 'সঠিক Transaction ID (TrxID) লিখুন (কমপক্ষে ৬ অক্ষর/সংখ্যা)।'),
  })
  .superRefine((val, ctx) => {
    const valid =
      val.gateway === 'rocket'
        ? /^01[3-9]\d{8,9}$/.test(val.senderNumber)
        : /^01[3-9]\d{8}$/.test(val.senderNumber);
    if (!valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['senderNumber'],
        message:
          val.gateway === 'rocket'
            ? 'সঠিক ১১ বা ১২ ডিজিটের রকেট প্রেরক নম্বর দিন।'
            : 'সঠিক ১১ ডিজিটের বিকাশ/নগদ/উপায় প্রেরক নম্বর দিন।',
      });
    }
  });

/**
 * Direct MFS (bKash/Nagad/Upay/Rocket) TrxID submission for Student Portal fee invoices.
 * Works completely without SSLCommerz. Always creates a `pending` transaction first,
 * and automatically verifies immediately if the matching Android SMS has already arrived.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`mfs-inv-submit:${ip}`, 15, 60_000);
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
    const parsed = SubmitInvoiceMfsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid MFS payment details.' },
        { status: 400 }
      );
    }

    const { invoiceId, gateway } = parsed.data;
    const cleanSender = normalizeMfsPhone(parsed.data.senderNumber);
    const cleanTrxId = normalizeTrxId(parsed.data.transactionId);

    if (!cleanSender || !cleanTrxId) {
      return NextResponse.json(
        { error: 'সঠিক প্রেরক নম্বর এবং Transaction ID দিন।' },
        { status: 400 }
      );
    }

    const userDb = auth.dbClient;
    const svcDb = isSupabaseServiceConfigured() ? createServiceRoleClient() : userDb;

    const { data: invoice, error: invErr } = await (userDb.from('fee_invoices') as any)
      .select('*, student:students(id, user_id, full_name_bn)')
      .eq('id', invoiceId)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'চালানটি খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    // Verify ownership for non-admin callers
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    if (!isAdmin) {
      let authorized = false;
      if (invoice.student_id) {
        if (invoice.student?.user_id === auth.user.id) {
          authorized = true;
        } else {
          const { data: link } = await (svcDb.from('student_guardians') as any)
            .select('id, guardian_id')
            .eq('student_id', invoice.student_id)
            .eq('guardian_user_id', auth.user.id)
            .limit(1)
            .maybeSingle();
          if (link?.id) {
            authorized = true;
          } else {
            const { data: guardProfile } = await (svcDb.from('guardians') as any)
              .select('id')
              .eq('user_id', auth.user.id)
              .limit(1)
              .maybeSingle();
            if (guardProfile?.id) {
              const { data: link2 } = await (svcDb.from('student_guardians') as any)
                .select('id')
                .eq('student_id', invoice.student_id)
                .eq('guardian_id', guardProfile.id)
                .limit(1)
                .maybeSingle();
              if (link2?.id) authorized = true;
            }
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
        { error: `এই চালানে এখন পেমেন্ট করা যাবে না (বর্তমান অবস্থা: ${invoice.status})।` },
        { status: 400 }
      );
    }

    const dueAmount = Math.round(Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0)) * 100) / 100;
    if (dueAmount <= 0) {
      return NextResponse.json({ error: 'এই চালানে কোনো বকেয়া নেই।' }, { status: 400 });
    }

    // Ensure the selected MFS wallet number is configured by school admin
    const walletCol = `${gateway}_number`;
    const { data: settings } = await (svcDb.from('school_settings') as any)
      .select('bkash_number, nagad_number, upay_number, rocket_number')
      .limit(1)
      .maybeSingle();

    const activeWallet = settings?.[walletCol];
    if (!activeWallet || !String(activeWallet).trim()) {
      return NextResponse.json(
        { error: 'নির্বাচিত মোবাইল ব্যাংকিং মাধ্যমটি এখনো সেট করা হয়নি। স্কুল অফিসের সাথে যোগাযোগ করুন।' },
        { status: 400 }
      );
    }

    const tranId = buildMfsTranId(gateway as MfsProvider, cleanTrxId);

    // Block reuse of TrxID across payment_transactions and student_admissions
    const [{ data: existingTx }, { data: existingAdm }] = await Promise.all([
      (svcDb.from('payment_transactions') as any)
        .select('id, status')
        .or(`tran_id.eq.${tranId},tran_id.eq.${cleanTrxId}`)
        .in('status', ['pending', 'initiated', 'verified_paid'])
        .limit(1)
        .maybeSingle(),
      (svcDb.from('student_admissions') as any)
        .select('id')
        .eq('payment_method', gateway)
        .ilike('transaction_id', cleanTrxId)
        .in('payment_status', ['pending', 'paid'])
        .limit(1)
        .maybeSingle(),
    ]);

    if (existingTx?.id || existingAdm?.id) {
      return NextResponse.json(
        { error: 'এই Transaction ID (TrxID) ইতিমধ্যে ব্যবহৃত হয়েছে।' },
        { status: 409 }
      );
    }

    const { data: createdTx, error: txErr } = await (svcDb.from('payment_transactions') as any)
      .insert({
        invoice_id: invoice.id,
        student_id: invoice.student_id || null,
        admission_id: invoice.admission_id || null,
        gateway,
        tran_id: tranId,
        val_id: cleanSender,
        amount: dueAmount,
        currency: 'BDT',
        status: 'pending',
        verified_server_side: false,
        verification_signature_valid: false,
        gateway_payload: {
          source: 'direct_mfs',
          trx_id: cleanTrxId,
          sender_number: cleanSender,
          submitted_by_user_id: auth.user.id,
        },
      })
      .select('id, tran_id, gateway, amount, status')
      .single();

    if (txErr || !createdTx) {
      return NextResponse.json(
        { error: safeErrorMessage(txErr, 'পেমেন্ট তথ্য সংরক্ষণ করা যায়নি।') },
        { status: 500 }
      );
    }

    await (svcDb.from('fee_invoices') as any)
      .update({ status: 'pending_verification', updated_at: new Date().toISOString() })
      .eq('id', invoice.id)
      .eq('status', 'unpaid');

    // If the school's SMS forwarder already received this SMS, auto-verify immediately!
    let autoVerified = false;
    let receiptNo: string | null = null;
    if (isSupabaseServiceConfigured()) {
      const match = await tryMatchWithExistingSms(svcDb, {
        entityType: 'payment_transactions',
        entityId: createdTx.id,
        provider: gateway as MfsProvider,
        trxId: cleanTrxId,
        expectedAmount: dueAmount,
      });
      if (match.matched) {
        autoVerified = true;
        receiptNo = match.receiptNo || null;
      }
    }

    await recordAuditLog(svcDb, {
      userId: auth.user.id,
      action: autoVerified ? 'DIRECT_MFS_SUBMITTED_AND_AUTO_VERIFIED' : 'DIRECT_MFS_SUBMITTED',
      entityType: 'payment_transactions',
      entityId: createdTx.id,
      metadata: {
        invoice_id: invoice.id,
        gateway,
        trx_id: cleanTrxId,
        sender_number: cleanSender,
        amount: dueAmount,
        auto_verified: autoVerified,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        autoVerified,
        status: autoVerified ? 'verified_paid' : 'pending',
        tranId: createdTx.tran_id,
        trxId: cleanTrxId,
        receiptNo,
        message: autoVerified
          ? `পেমেন্ট তাৎক্ষণিকভাবে যাচাই ও সম্পন্ন হয়েছে! রসিদ নম্বর: ${receiptNo || createdTx.tran_id}`
          : 'আপনার TrxID জমা হয়েছে। স্কুলের ফোনে SMS মিললেই স্বয়ংক্রিয়ভাবে Paid হয়ে যাবে (অথবা অফিস যাচাই করে দেবে)।',
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'পেমেন্ট জমা দেওয়া যায়নি।') },
      { status: 500 }
    );
  }
}
