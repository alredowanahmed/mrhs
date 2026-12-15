import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const ManualBankReceiptSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.number().positive().max(500000),
  bankReference: z.string().min(2).max(120),
});

/**
 * GET /api/payments/verify?tran_id=... or ?invoice_id=...
 * Returns server-verified payment transaction and receipt metadata for owner or admin.
 */
export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  const tranId = req.nextUrl.searchParams.get('tran_id')?.trim();
  const invoiceId = req.nextUrl.searchParams.get('invoice_id')?.trim();

  if (!tranId && !invoiceId) {
    return NextResponse.json({ error: 'tran_id or invoice_id is required.' }, { status: 400 });
  }

  const db = auth.dbClient;
  let query = (db.from('payment_transactions') as any).select(
    '*, invoice:fee_invoices(*), student:students(id, student_code, full_name_bn, full_name_en, user_id)'
  );

  if (tranId) {
    query = query.eq('tran_id', tranId);
  } else if (invoiceId) {
    query = query.eq('invoice_id', invoiceId).order('created_at', { ascending: false }).limit(1);
  }

  const { data: tx, error } = await query.maybeSingle();
  if (error || !tx) {
    return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
  }

  const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
  if (!isAdmin) {
    let authorized = false;
    if (tx.student_id) {
      authorized = tx.student?.user_id === auth.user.id;
      if (!authorized) {
        const { data: g } = await (db.from('student_guardians') as any)
          .select('id')
          .eq('student_id', tx.student_id)
          .eq('guardian_user_id', auth.user.id)
          .limit(1)
          .maybeSingle();
        authorized = Boolean(g);
      }
    } else if (tx.admission_id) {
      const { data: adm } = await (db.from('student_admissions') as any)
        .select('applicant_user_id')
        .eq('id', tx.admission_id)
        .maybeSingle();
      authorized = Boolean(adm?.applicant_user_id && adm.applicant_user_id === auth.user.id);
    }

    if (!authorized) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  return NextResponse.json({ transaction: tx }, { status: 200 });
}

/**
 * POST /api/payments/verify
 * Admin-only manual bank counter / cash receipt verification.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ManualBankReceiptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid manual payment payload.' }, { status: 400 });
    }

    const db = auth.dbClient;
    const { data: invoice, error: invErr } = await (db.from('fee_invoices') as any)
      .select('*')
      .eq('id', parsed.data.invoiceId)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    }

    const remaining = Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0));
    if (remaining <= 0) {
      return NextResponse.json({ error: 'Invoice is already fully paid.' }, { status: 400 });
    }

    const appliedAmount = Math.min(remaining, parsed.data.amount);
    const nowIso = new Date().toISOString();
    const tranId = `BANK-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const receiptNo = `RCPT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: tx, error: txErr } = await (db.from('payment_transactions') as any)
      .insert({
        invoice_id: invoice.id,
        student_id: invoice.student_id || null,
        admission_id: invoice.admission_id || null,
        gateway: 'bank_counter',
        tran_id: tranId,
        val_id: parsed.data.bankReference.trim(),
        amount: appliedAmount,
        currency: 'BDT',
        status: 'verified_paid',
        verified_server_side: true,
        verification_signature_valid: true,
        gateway_payload: { bank_reference: parsed.data.bankReference.trim(), recorded_by: auth.user.email },
        receipt_no: receiptNo,
        verified_at: nowIso,
        verified_by: auth.user.id,
      })
      .select()
      .single();

    if (txErr || !tx) {
      return NextResponse.json({ error: safeErrorMessage(txErr, 'Failed to record transaction.') }, { status: 500 });
    }

    const nextPaid = Number(invoice.paid_amount || 0) + appliedAmount;
    const nextStatus = nextPaid >= Number(invoice.amount || 0) ? 'paid' : 'partial';

    await (db.from('fee_invoices') as any)
      .update({
        paid_amount: nextPaid,
        status: nextStatus,
        updated_at: nowIso,
      })
      .eq('id', invoice.id);

    if (invoice.admission_id) {
      await (db.from('student_admissions') as any)
        .update({
          payment_status: nextStatus === 'paid' ? 'paid' : 'pending',
          payment_amount: nextPaid,
          payment_method: 'bank_counter',
          transaction_id: tranId,
          paid_at: nowIso,
        })
        .eq('id', invoice.admission_id);
    }

    if (invoice.student_id) {
      await (db.from('portal_notifications') as any).insert({
        target_role: 'student',
        student_id: invoice.student_id,
        title_bn: 'ফি পরিশোধ রসিদ ইস্যু হয়েছে',
        title_en: 'Fee Payment Receipt Issued',
        body: `${invoice.title_bn} বাবদ ৳${appliedAmount} অফিসিয়ালি গৃহীত হয়েছে। রসিদ: ${receiptNo}`,
        link_url: '/student-portal',
      });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'RECORD_MANUAL_BANK_PAYMENT',
      entityType: 'payment_transactions',
      entityId: tx.id,
      metadata: {
        invoice_id: invoice.id,
        receipt_no: receiptNo,
        amount: appliedAmount,
        bank_reference: parsed.data.bankReference.trim(),
      },
    });

    return NextResponse.json({ transaction: tx, invoiceStatus: nextStatus }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err, 'Verification failed.') }, { status: 500 });
  }
}
