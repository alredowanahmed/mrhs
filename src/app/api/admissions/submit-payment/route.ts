import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';
import { tryMatchWithExistingSms, type MfsProvider } from '@/lib/erp/mfs-sms';

export const dynamic = 'force-dynamic';

const SubmitMfsPaymentSchema = z
  .object({
    applicationNo: z.string().trim().min(4).max(40),
    verify: z.string().trim().min(6).max(30),
    paymentMethod: z.enum(['banglaqr', 'bkash', 'nagad', 'upay', 'rocket']),
    senderNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s\-()]+/g, '').replace(/^\+?88(?=01)/, '')),
    transactionId: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine(
        (v) => /^[A-Z0-9-]{4,30}$/.test(v),
        'সঠিক ট্রানজেকশন আইডি (Transaction ID) লিখুন।'
      ),
  })
  .superRefine((val, ctx) => {
    const validSender =
      val.paymentMethod === 'rocket'
        ? /^01[3-9]\d{8,9}$/.test(val.senderNumber)
        : /^01[3-9]\d{8}$/.test(val.senderNumber);
    if (!validSender) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['senderNumber'],
        message: 'সঠিক ১১ ডিজিটের ফোন নাম্বার দিন (যেমন: 01XXXXXXXXX)।',
      });
    }
  });

/**
 * Allows an applicant who initially chose "Pay at School Office" (or needs to resubmit a failed TrxID)
 * to attach bKash/Nagad/Upay/Rocket payment proof after verifying ownership via Tracking ID + Phone/Birth Reg.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`adm-mfs-submit:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server for payment proof submission.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = SubmitMfsPaymentSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || 'Invalid payment information.';
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const { applicationNo, verify, paymentMethod, senderNumber, transactionId } = parsed.data;
    const cleanAppNo = applicationNo.toUpperCase();
    const cleanVerify = verify.replace(/[\s-]+/g, '');

    const db = createServiceRoleClient();

    const { data: admission, error: findErr } = await (db.from('student_admissions') as any)
      .select('*')
      .ilike('application_no', cleanAppNo)
      .maybeSingle();

    if (findErr || !admission) {
      return NextResponse.json({ error: 'আবেদন নম্বরটি খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const storedPhone = String(admission.guardian_phone || '').replace(/[\s-]+/g, '');
    const storedBirthReg = String(admission.birth_registration_no || '').replace(/[\s-]+/g, '');
    if (cleanVerify !== storedPhone && cleanVerify !== storedBirthReg) {
      return NextResponse.json(
        { error: 'অভিভাবকের মোবাইল বা জন্ম নিবন্ধন নম্বর মেলেনি।' },
        { status: 403 }
      );
    }

    if (admission.payment_status === 'paid') {
      return NextResponse.json(
        { error: 'এই আবেদনের ফি ইতিমধ্যে যাচাইকৃত ও পরিশোধিত।' },
        { status: 400 }
      );
    }

    // Prevent reusing the same TrxID across different applications
    const { data: dupTrx } = await (db.from('student_admissions') as any)
      .select('id, application_no')
      .neq('id', admission.id)
      .eq('payment_method', paymentMethod)
      .ilike('transaction_id', transactionId)
      .in('payment_status', ['pending', 'paid'])
      .limit(1)
      .maybeSingle();

    if (dupTrx) {
      return NextResponse.json(
        { error: 'এই Transaction ID (TrxID) ইতিমধ্যে অন্য একটি আবেদনে ব্যবহৃত হয়েছে।' },
        { status: 409 }
      );
    }

    const { data: settingsRow } = await (db.from('school_settings') as any)
      .select('admission_fee_enabled, admission_fee_amount')
      .limit(1)
      .maybeSingle();

    const configuredAmount =
      settingsRow?.admission_fee_enabled && Number(settingsRow?.admission_fee_amount) > 0
        ? Number(settingsRow.admission_fee_amount)
        : Number(admission.payment_amount || 0);

    const { data: updated, error: updErr } = await (db.from('student_admissions') as any)
      .update({
        payment_status: 'pending',
        payment_method: paymentMethod,
        transaction_id: transactionId,
        payment_sender_number: senderNumber,
        payment_amount: configuredAmount,
        paid_at: null,
      })
      .eq('id', admission.id)
      .select(
        'application_no, academic_year, student_name_bn, student_name_en, applying_for_class, desired_stream, gender, date_of_birth, father_name, mother_name, guardian_name, guardian_phone, student_photo_url, status, payment_status, payment_amount, payment_method, transaction_id, payment_sender_number, paid_at, review_notes, submission_date'
      )
      .single();

    if (updErr) {
      return NextResponse.json(
        { error: safeErrorMessage(updErr, 'পেমেন্ট তথ্য সংরক্ষণ করা যায়নি।') },
        { status: 500 }
      );
    }

    let finalAdmission = updated;
    let autoVerified = false;
    if (paymentMethod !== 'banglaqr') {
      const match = await tryMatchWithExistingSms(db, {
        entityType: 'student_admissions',
        entityId: admission.id,
        provider: paymentMethod as MfsProvider,
        trxId: transactionId,
        expectedAmount: configuredAmount,
      });
      autoVerified = match.matched;
      if (match.matched) {
        finalAdmission = {
          ...updated,
          payment_status: 'paid',
          paid_at: new Date().toISOString(),
          review_notes: 'SMS অটো-ভেরিফিকেশনের মাধ্যমে ভর্তি ফি যাচাই সম্পন্ন হয়েছে',
        };
      }
    }

    return NextResponse.json(
      { admission: finalAdmission, autoVerified },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Payment submission failed.') },
      { status: 500 }
    );
  }
}
