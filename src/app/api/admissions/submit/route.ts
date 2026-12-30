import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage, sanitizeHttpUrl } from '@/lib/security/safe-url';
import { tryMatchWithExistingSms, type MfsProvider } from '@/lib/erp/mfs-sms';

export const dynamic = 'force-dynamic';

const ExtraDocSchema = z.object({
  title: z.string().trim().min(1).max(150),
  ref: z.string().trim().min(3).max(500),
  fileName: z.string().trim().max(200).optional(),
});

const AdmissionSubmitSchema = z.object({
  session_id: z.string().uuid().optional().nullable(),
  academic_year: z.number().int().min(2020).max(2050).optional(),
  student_name_bn: z.string().trim().min(2, 'শিক্ষার্থীর বাংলা নাম আবশ্যক।').max(150),
  student_name_en: z.string().trim().min(2, 'শিক্ষার্থীর ইংরেজি নাম আবশ্যক।').max(150),
  gender: z
    .string()
    .trim()
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(['male', 'female', 'other'])),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'সঠিক জন্ম তারিখ প্রদান করুন।'),
  birth_registration_no: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => /^\d{10,17}$/.test(v), '১০ থেকে ১৭ ডিজিটের সঠিক জন্ম নিবন্ধন নম্বর দিন।'),
  applying_for_class: z.string().trim().min(2).max(50),
  desired_stream: z
    .enum(['General', 'Science', 'Business Studies', 'Humanities', 'Commerce', 'Arts'])
    .transform((v) => (v === 'Commerce' ? 'Business Studies' : v === 'Arts' ? 'Humanities' : v))
    .optional(),
  father_name: z.string().trim().min(2, 'পিতার নাম আবশ্যক।').max(150),
  mother_name: z.string().trim().min(2, 'মাতার নাম আবশ্যক।').max(150),
  guardian_phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]+/g, ''))
    .refine((v) => /^01[3-9]\d{8}$/.test(v), 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।'),
  guardian_email: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'সঠিক ইমেইল ঠিকানা দিন।'),
  present_address: z.string().trim().min(3, 'বর্তমান ঠিকানা আবশ্যক।').max(400),
  previous_school_name: z.string().trim().max(200).optional().nullable(),
  previous_exam_gpa: z.string().trim().max(40).optional().nullable(),
  student_photo_url: z.string().trim().max(1000).optional().nullable(),
  birth_certificate_url: z.string().trim().max(1000).optional().nullable(),
  extra_documents: z.array(ExtraDocSchema).max(5).optional(),
  payment_choice: z.enum(['online_mfs', 'school_office']).default('school_office'),
  payment_method: z.enum(['banglaqr', 'bkash', 'nagad', 'upay', 'rocket', 'school_office']).optional(),
  payment_sender_number: z.string().trim().max(20).optional().nullable(),
  transaction_id: z.string().trim().max(40).optional().nullable(),
});

function sanitizePrivateOrHttpDocRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('private-student-docs:') && !trimmed.includes('..')) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`admission-submit:${ip}`, 8, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার আবেদন জমা দেওয়ার চেষ্টা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return NextResponse.json({ error: 'ডাটাবেজ কনফিগার করা হয়নি।' }, { status: 503 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = AdmissionSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'ভর্তি আবেদনের তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = isSupabaseServiceConfigured()
      ? createServiceRoleClient()
      : createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        });

    // Resolve signed-in user ID server-side only (never trust client applicant_user_id)
    let applicantUserId: string | null = null;
    try {
      const serverClient = await createServerSupabaseClient();
      const { data: authData } = await serverClient.auth.getUser();
      applicantUserId = authData?.user?.id || null;
    } catch {
      applicantUserId = null;
    }

    // Read authoritative fee & BanglaQR settings on server (prevents price tampering)
    const { data: settingsRow } = await (db.from('school_settings') as any)
      .select('admission_fee_enabled, admission_fee_amount, banglaqr_enabled, payment_config')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const payCfg = (settingsRow?.payment_config || {}) as Record<string, string>;
    const hasEnabledBanglaQr = Boolean(settingsRow?.banglaqr_enabled);
    const hasEnabledMfs = Boolean(
      payCfg.bkash_number?.trim() ||
        payCfg.nagad_number?.trim() ||
        payCfg.upay_number?.trim() ||
        payCfg.rocket_number?.trim()
    );
    const authoritativeFee =
      settingsRow?.admission_fee_enabled && Number(settingsRow?.admission_fee_amount) > 0
        ? Number(settingsRow.admission_fee_amount)
        : 0;

    const isPayingOnline = (hasEnabledBanglaQr || hasEnabledMfs) && input.payment_choice === 'online_mfs';
    const method = isPayingOnline ? input.payment_method : 'school_office';
    let cleanSender: string | null = null;
    let cleanTrxId: string | null = null;

    if (isPayingOnline) {
      if (!method || method === 'school_office') {
        return NextResponse.json({ error: 'সঠিক পেমেন্ট মাধ্যম নির্বাচন করুন।' }, { status: 400 });
      }
      if (method === 'banglaqr') {
        if (!hasEnabledBanglaQr) {
          return NextResponse.json(
            { error: 'বাংলা কিউআর পেমেন্ট বর্তমানে চালু নেই। স্কুল কাউন্টার বেছে নিন।' },
            { status: 400 }
          );
        }
      } else {
        const walletNumber = payCfg[`${method}_number`]?.trim();
        if (!walletNumber) {
          return NextResponse.json(
            { error: 'নির্বাচিত পেমেন্ট মাধ্যমটি বর্তমানে চালু নেই। বাংলা কিউআর বা স্কুল অফিস বেছে নিন।' },
            { status: 400 }
          );
        }
      }

      cleanSender = (input.payment_sender_number || '')
        .replace(/[\s\-()]+/g, '')
        .replace(/^\+?88(?=01)/, '');
      const senderRegex = method === 'rocket' ? /^01[3-9]\d{8,9}$/ : /^01[3-9]\d{8}$/;
      if (!senderRegex.test(cleanSender)) {
        return NextResponse.json(
          { error: 'সঠিক ১১ ডিজিটের ফোন নাম্বার প্রদান করুন (যেমন: 01XXXXXXXXX)।' },
          { status: 400 }
        );
      }

      cleanTrxId = (input.transaction_id || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{4,30}$/.test(cleanTrxId)) {
        return NextResponse.json(
          { error: 'সঠিক ট্রানজেকশন আইডি (Transaction ID) লিখুন।' },
          { status: 400 }
        );
      }

      const { data: dupTrx } = await (db.from('student_admissions') as any)
        .select('id')
        .eq('payment_method', method)
        .ilike('transaction_id', cleanTrxId)
        .in('payment_status', ['pending', 'paid'])
        .limit(1)
        .maybeSingle();

      if (dupTrx) {
        return NextResponse.json(
          { error: 'এই Transaction ID (TrxID) ইতিমধ্যে অন্য একটি আবেদনে ব্যবহৃত হয়েছে।' },
          { status: 409 }
        );
      }
    }

    // Duplicate check for active birth registration
    const { data: existingApp } = await (db.from('student_admissions') as any)
      .select('application_no, status')
      .eq('birth_registration_no', input.birth_registration_no)
      .neq('status', 'rejected')
      .limit(1)
      .maybeSingle();

    if (existingApp?.application_no) {
      return NextResponse.json(
        {
          error: `এই জন্ম নিবন্ধন নম্বরে ইতিমধ্যে সক্রিয় আবেদন জমা রয়েছে (ট্র্যাকিং নম্বর: ${existingApp.application_no})।`,
          existingApplicationNo: existingApp.application_no,
        },
        { status: 409 }
      );
    }

    let academicYear = input.academic_year || new Date().getFullYear();
    if (input.session_id) {
      const { data: ses } = await (db.from('academic_sessions') as any)
        .select('name')
        .eq('id', input.session_id)
        .maybeSingle();
      const matchedYear = Number(ses?.name?.match(/\d{4}/)?.[0]);
      if (matchedYear) academicYear = matchedYear;
    }

    const appNo = `MRHS-${academicYear}-${Math.floor(1000 + Math.random() * 9000)}`;
    const streamValue = input.applying_for_class === 'Class 9' ? input.desired_stream || 'General' : 'General';

    const safePhoto = sanitizeHttpUrl(input.student_photo_url || null);
    const safeBirthCert = sanitizePrivateOrHttpDocRef(input.birth_certificate_url || null);
    const safeExtraDocs = (input.extra_documents || [])
      .map((d) => {
        const ref = sanitizePrivateOrHttpDocRef(d.ref);
        return ref ? { ...d, ref } : null;
      })
      .filter(Boolean);

    const upgradedPayload = {
      application_no: appNo,
      academic_year: academicYear,
      session_id: input.session_id || null,
      student_name_bn: input.student_name_bn,
      student_name_en: input.student_name_en,
      gender: input.gender,
      date_of_birth: input.date_of_birth,
      birth_registration_no: input.birth_registration_no,
      applying_for_class: input.applying_for_class,
      desired_stream: streamValue,
      guardian_name: input.father_name,
      father_name: input.father_name,
      mother_name: input.mother_name,
      guardian_phone: input.guardian_phone,
      guardian_email: input.guardian_email || null,
      present_address: input.present_address,
      previous_school_name: input.previous_school_name || null,
      previous_exam_gpa: input.previous_exam_gpa || null,
      student_photo_url: safePhoto,
      birth_certificate_url: safeBirthCert,
      extra_documents: safeExtraDocs,
      applicant_user_id: applicantUserId,
      status: 'submitted',
      payment_status: isPayingOnline ? 'pending' : 'unpaid',
      payment_amount: authoritativeFee,
      payment_method: method || 'school_office',
      transaction_id: cleanTrxId,
      payment_sender_number: cleanSender,
    };

    let { data: insertedRow, error } = await (db.from('student_admissions') as any)
      .insert(upgradedPayload)
      .select('id')
      .maybeSingle();

    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const legacyPayload = {
        application_no: appNo,
        academic_year: academicYear,
        student_name_bn: input.student_name_bn,
        student_name_en: input.student_name_en,
        gender: input.gender,
        date_of_birth: input.date_of_birth,
        birth_registration_no: input.birth_registration_no,
        applying_for_class: input.applying_for_class,
        desired_stream: streamValue,
        guardian_name: input.father_name,
        father_name: input.father_name,
        mother_name: input.mother_name,
        guardian_phone: input.guardian_phone,
        present_address: input.present_address,
        previous_school_name: input.previous_school_name || null,
        previous_exam_gpa: input.previous_exam_gpa || null,
        student_photo_url: safePhoto,
        status: 'submitted',
        payment_status: isPayingOnline ? 'pending' : 'unpaid',
        payment_amount: authoritativeFee,
        payment_method: method || 'school_office',
        transaction_id: cleanTrxId,
      };
      const retry = await (db.from('student_admissions') as any)
        .insert(legacyPayload)
        .select('id')
        .maybeSingle();
      insertedRow = retry.data;
      error = retry.error;
    }

    if (error) {
      const errMsgStr = String(error.message || '');
      if (error.code === '23505' && errMsgStr.includes('trx_id')) {
        return NextResponse.json(
          { error: 'এই Transaction ID (TrxID) ইতিমধ্যে অন্য একটি আবেদনে ব্যবহৃত হয়েছে।' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, 'ভর্তি আবেদন দাখিলে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।') },
        { status: 500 }
      );
    }

    let resolvedPaymentStatus = isPayingOnline ? 'pending' : 'unpaid';
    let resolvedPaidAt: string | null = null;
    if (isPayingOnline && cleanTrxId && insertedRow?.id && isSupabaseServiceConfigured()) {
      const m = await tryMatchWithExistingSms(db, {
        entityType: 'student_admissions',
        entityId: insertedRow.id,
        provider: method as MfsProvider,
        trxId: cleanTrxId,
        expectedAmount: authoritativeFee,
      });
      if (m.matched) {
        resolvedPaymentStatus = 'paid';
        resolvedPaidAt = new Date().toISOString();
      }
    }

    return NextResponse.json(
      {
        record: {
          application_no: appNo,
          academic_year: academicYear,
          student_name_bn: input.student_name_bn,
          student_name_en: input.student_name_en,
          applying_for_class: input.applying_for_class,
          desired_stream: streamValue,
          gender: input.gender,
          date_of_birth: input.date_of_birth,
          birth_registration_no: input.birth_registration_no,
          guardian_name: input.father_name,
          father_name: input.father_name,
          mother_name: input.mother_name,
          guardian_phone: input.guardian_phone,
          present_address: input.present_address,
          previous_school_name: input.previous_school_name || null,
          previous_exam_gpa: input.previous_exam_gpa || null,
          student_photo_url: safePhoto,
          status: 'submitted',
          payment_status: resolvedPaymentStatus,
          payment_amount: authoritativeFee,
          payment_method: method || 'school_office',
          transaction_id: cleanTrxId,
          payment_sender_number: cleanSender,
          paid_at: resolvedPaidAt,
          submission_date: new Date().toISOString(),
        },
        autoVerified: resolvedPaymentStatus === 'paid',
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'ভর্তি আবেদন জমা দেওয়ার সময় সার্ভার ত্রুটি হয়েছে।') },
      { status: 500 }
    );
  }
}
