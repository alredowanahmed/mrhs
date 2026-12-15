import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';
import { getTrustedAppUrl } from '@/lib/security/csrf';
import { safeErrorMessage } from '@/lib/security/safe-url';

const InitPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  gateway: z.enum(['sslcommerz', 'bkash', 'nagad', 'shurjopay']).default('sslcommerz'),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`pay-init:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many payment attempts. Please wait.' }, { status: 429 });
  }

  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = InitPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid invoice payment payload.' }, { status: 400 });
    }

    const db = auth.dbClient;
    const { data: invoice, error: invErr } = await (db.from('fee_invoices') as any)
      .select('*, student:students(*)')
      .eq('id', parsed.data.invoiceId)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    }

    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    if (!isAdmin) {
      let authorized = false;
      if (invoice.student_id) {
        if (invoice.student?.user_id === auth.user.id) {
          authorized = true;
        } else {
          const { data: guardianLink } = await (db.from('student_guardians') as any)
            .select('id')
            .eq('student_id', invoice.student_id)
            .eq('guardian_user_id', auth.user.id)
            .limit(1)
            .maybeSingle();
          if (guardianLink) authorized = true;
        }
      }
      if (!authorized) {
        return NextResponse.json(
          { error: 'Forbidden: You are not authorized to pay this invoice.' },
          { status: 403 }
        );
      }
    }

    if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.status === 'refunded') {
      return NextResponse.json(
        { error: `Invoice cannot be paid (current status: ${invoice.status}).` },
        { status: 400 }
      );
    }

    const dueAmount = Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0));
    if (dueAmount <= 0) {
      return NextResponse.json({ error: 'No remaining due amount on this invoice.' }, { status: 400 });
    }

    // Require real server-side gateway credentials; never simulate success
    const storeId = process.env.SSLCZ_STORE_ID;
    const storePassword = process.env.SSLCZ_STORE_PASSWORD;
    const isSandbox = process.env.SSLCZ_IS_SANDBOX !== 'false';

    if (!storeId || !storePassword) {
      return NextResponse.json(
        {
          error:
            'অনলাইন পেমেন্ট গেটওয়ে (SSLCZ_STORE_ID / SSLCZ_STORE_PASSWORD) এখনো সার্ভারে কনফিগার করা হয়নি। অনুগ্রহ করে বিদ্যালয়ের ব্যাংক কাউন্টারে ফি পরিশোধ করে অফিসিয়াল রসিদ নিন।',
          code: 'GATEWAY_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }

    const appUrl = getTrustedAppUrl(req);

    const tranId = `MRHS-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const customerName =
      invoice.student?.full_name_en || invoice.title_en || 'MRHS Student';
    const customerEmail =
      invoice.student?.email || auth.user.email || 'mrhs1123800@gmail.com';
    const customerPhone = invoice.student?.phone || '01855908201';

    // Record server-side initiated transaction before calling gateway
    const { data: txRow, error: txErr } = await (db.from('payment_transactions') as any)
      .insert({
        invoice_id: invoice.id,
        student_id: invoice.student_id || null,
        admission_id: invoice.admission_id || null,
        gateway: parsed.data.gateway,
        tran_id: tranId,
        amount: dueAmount,
        currency: 'BDT',
        status: 'initiated',
        verified_server_side: false,
        verification_signature_valid: false,
      })
      .select()
      .single();

    if (txErr || !txRow) {
      return NextResponse.json(
        { error: safeErrorMessage(txErr, 'Failed to record payment initiation.') },
        { status: 500 }
      );
    }

    const sslEndpoint = isSandbox
      ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

    const formBody = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: dueAmount.toFixed(2),
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${appUrl}/api/payments/ipn?callback=success&tran_id=${encodeURIComponent(tranId)}`,
      fail_url: `${appUrl}/api/payments/ipn?callback=fail&tran_id=${encodeURIComponent(tranId)}`,
      cancel_url: `${appUrl}/api/payments/ipn?callback=cancel&tran_id=${encodeURIComponent(tranId)}`,
      ipn_url: `${appUrl}/api/payments/ipn`,
      shipping_method: 'NO',
      product_name: invoice.title_en || 'School Tuition Fee',
      product_category: 'Education',
      product_profile: 'non-physical-goods',
      cus_name: customerName,
      cus_email: customerEmail,
      cus_add1: invoice.student?.present_address || 'Madanpur, Bandar, Narayanganj',
      cus_city: 'Narayanganj',
      cus_postcode: '1411',
      cus_country: 'Bangladesh',
      cus_phone: customerPhone,
      value_a: invoice.id,
      value_b: invoice.student_id || '',
    });

    const gwRes = await fetch(sslEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody.toString(),
    });

    const gwJson = await gwRes.json();
    if (!gwRes.ok || gwJson?.status !== 'SUCCESS' || !gwJson?.GatewayPageURL) {
      await (db.from('payment_transactions') as any)
        .update({ status: 'failed', gateway_payload: gwJson || {} })
        .eq('id', txRow.id);

      return NextResponse.json(
        {
          error:
            process.env.NODE_ENV !== 'production' && gwJson?.failedreason
              ? gwJson.failedreason
              : 'Payment gateway rejected session initiation. Verify gateway credentials.',
        },
        { status: 502 }
      );
    }

    await (db.from('payment_transactions') as any)
      .update({ status: 'pending', gateway_payload: { sessionkey: gwJson.sessionkey || null } })
      .eq('id', txRow.id);

    await (db.from('fee_invoices') as any)
      .update({ status: 'pending_verification', updated_at: new Date().toISOString() })
      .eq('id', invoice.id)
      .eq('status', 'unpaid');

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'INITIATE_ONLINE_PAYMENT',
      entityType: 'payment_transactions',
      entityId: txRow.id,
      metadata: {
        invoice_id: invoice.id,
        tran_id: tranId,
        amount: dueAmount,
        gateway: parsed.data.gateway,
      },
    });

    return NextResponse.json(
      {
        gatewayUrl: gwJson.GatewayPageURL,
        tranId,
        amount: dueAmount,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Payment initiation failed.') },
      { status: 500 }
    );
  }
}

