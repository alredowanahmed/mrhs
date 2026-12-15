import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const VerifyAdmissionPaymentSchema = z.object({
  admissionId: z.string().uuid(),
  action: z.enum(['mark_paid', 'mark_failed', 'mark_unpaid']),
  verifiedAmount: z.number().min(0).max(500000).optional(),
  note: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`adm-pay-verify:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many verification requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = VerifyAdmissionPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payment verification payload.' },
        { status: 400 }
      );
    }

    const { admissionId, action, verifiedAmount, note } = parsed.data;
    const db = auth.dbClient;

    const { data: admission, error: admErr } = await (db.from('student_admissions') as any)
      .select('*')
      .eq('id', admissionId)
      .single();

    if (admErr || !admission) {
      return NextResponse.json({ error: 'Admission application not found.' }, { status: 404 });
    }

    if (action === 'mark_failed' && !note?.trim()) {
      return NextResponse.json(
        { error: 'পেমেন্ট বাতিল/ভুল চিহ্নিত করতে সংক্ষিপ্ত কারণ লিখুন (যেমন: TrxID মেলেনি)।' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const resolvedAmount =
      typeof verifiedAmount === 'number'
        ? verifiedAmount
        : Number(admission.payment_amount || 0);

    const nextPaymentStatus =
      action === 'mark_paid' ? 'paid' : action === 'mark_failed' ? 'failed' : 'unpaid';

    const updatePayload: Record<string, unknown> = {
      payment_status: nextPaymentStatus,
      payment_amount: resolvedAmount,
      paid_at: action === 'mark_paid' ? nowIso : null,
      reviewed_by: auth.user.id,
    };

    if (note?.trim()) {
      updatePayload.review_notes = note.trim();
    } else if (action === 'mark_paid' && !admission.review_notes) {
      updatePayload.review_notes = 'ভর্তি আবেদন ফি যাচাই সম্পন্ন হয়েছে';
    }

    const { data: updated, error: updErr } = await (db.from('student_admissions') as any)
      .update(updatePayload)
      .eq('id', admissionId)
      .select()
      .single();

    if (updErr) {
      return NextResponse.json(
        { error: safeErrorMessage(updErr, 'Failed to update admission payment status.') },
        { status: 500 }
      );
    }

    // Best-effort ledger write into public.admission_payments when verified paid
    if (action === 'mark_paid') {
      try {
        const rawMethod = String(admission.payment_method || '').toLowerCase();
        const gateway =
          rawMethod === 'bkash' ||
          rawMethod === 'nagad' ||
          rawMethod === 'upay' ||
          rawMethod === 'rocket'
            ? rawMethod
            : 'manual';
        const tranId =
          (admission.transaction_id && String(admission.transaction_id).trim()) ||
          `MFS-MANUAL-${admission.application_no}-${Date.now()}`;

        await (db.from('admission_payments') as any).upsert(
          {
            admission_id: admission.id,
            application_no: admission.application_no,
            gateway,
            amount: resolvedAmount > 0 ? resolvedAmount : 0,
            currency: 'BDT',
            status: 'paid',
            tran_id: tranId,
            val_id: admission.payment_sender_number || null,
            gateway_payload: {
              verified_by_email: auth.user.email || null,
              verified_by_id: auth.user.id,
              sender_number: admission.payment_sender_number || null,
              note: note?.trim() || null,
            },
            updated_at: nowIso,
          },
          { onConflict: 'tran_id' }
        );
      } catch {
        // Non-blocking if admission_payments table is pending migration
      }
    }

    if (admission.applicant_user_id) {
      try {
        await (db.from('portal_notifications') as any).insert({
          recipient_user_id: admission.applicant_user_id,
          target_role: 'guardian',
          title_bn:
            action === 'mark_paid'
              ? `ভর্তি ফি যাচাই সম্পন্ন (${admission.application_no})`
              : `ভর্তি ফি তথ্য আপডেট (${admission.application_no})`,
          title_en:
            action === 'mark_paid'
              ? `Admission Payment Verified (${admission.application_no})`
              : `Admission Payment Updated (${admission.application_no})`,
          body:
            action === 'mark_paid'
              ? `আপনার ৳${resolvedAmount} পেমেন্ট (TrxID: ${admission.transaction_id || 'অফিস'}) যাচাই ও গৃহীত হয়েছে।`
              : note?.trim() || 'পেমেন্ট তথ্য পুনরায় যাচাই করুন।',
          link_url: '/admission-portal',
        });
      } catch {
        // Non-blocking notification
      }
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: `ADMISSION_PAYMENT_${nextPaymentStatus.toUpperCase()}`,
      entityType: 'student_admissions',
      entityId: admission.id,
      metadata: {
        application_no: admission.application_no,
        payment_method: admission.payment_method || null,
        transaction_id: admission.transaction_id || null,
        sender_number: admission.payment_sender_number || null,
        amount: resolvedAmount,
        note: note?.trim() || null,
      },
    });

    revalidatePath('/admission-portal');

    return NextResponse.json(
      {
        admission: updated,
        paymentStatus: nextPaymentStatus,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Payment verification failed.') },
      { status: 500 }
    );
  }
}
