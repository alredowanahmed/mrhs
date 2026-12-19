import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

/**
 * High-entropy opaque tokens generated via gen_random_bytes(8|16) in hex:
 * - student_certificates.verification_code: 16 uppercase hex chars (64-bit)
 * - students.qr_token: 32 lowercase hex chars (128-bit)
 * These support single-step QR verification without exposing sequential IDs.
 */
function isOpaqueToken(code: string): boolean {
  return /^[0-9A-Fa-f]{16,64}$/.test(code);
}

function normalizePhoneDigits(raw: string | null | undefined): string {
  return String(raw || '').replace(/\D+/g, '');
}

async function matchesSecondFactor(
  db: ReturnType<typeof createServiceRoleClient>,
  studentId: string | undefined,
  studentDob: string | null | undefined,
  studentPhone: string | null | undefined,
  dobParam: string,
  phoneLast4Param: string
): Promise<boolean> {
  if (dobParam && studentDob) {
    const normalizedRecordDob = String(studentDob).slice(0, 10);
    if (normalizedRecordDob === dobParam) {
      return true;
    }
  }

  if (phoneLast4Param && /^\d{4}$/.test(phoneLast4Param)) {
    const studentDigits = normalizePhoneDigits(studentPhone);
    if (studentDigits.length >= 4 && studentDigits.endsWith(phoneLast4Param)) {
      return true;
    }

    if (studentId) {
      const { data: guardians } = await (db.from('student_guardians') as any)
        .select('phone')
        .eq('student_id', studentId)
        .limit(5);

      if (Array.isArray(guardians)) {
        for (const g of guardians) {
          const gDigits = normalizePhoneDigits(g?.phone);
          if (gDigits.length >= 4 && gDigits.endsWith(phoneLast4Param)) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Public QR Student ID & Certificate Verification Endpoint.
 * - High-entropy QR / verification tokens (16–64 hex) verify in one step.
 * - Predictable student IDs (e.g., MRHS-2026-XXXX) and certificate numbers
 *   REQUIRE a matching second factor (Date of Birth or last 4 digits of phone)
 *   before querying/returning any record, preventing roster enumeration.
 * - Strictly excludes medical/contact fields (blood_group, phone, address, NID).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(req.headers);
  const ipLimit = await checkDistributedRateLimit(`public-verify-ip:${ip}`, 20, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার যাচাইয়ের চেষ্টা হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const { code } = await context.params;
  let cleanCode = '';
  try {
    cleanCode = decodeURIComponent(code || '').trim();
  } catch {
    return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
  }

  if (!cleanCode || cleanCode.length > 80 || !/^[A-Za-z0-9_-]{3,80}$/.test(cleanCode)) {
    return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
  }

  const rawDob = (req.nextUrl.searchParams.get('dob') || '').trim();
  const dobParam = /^\d{4}-\d{2}-\d{2}$/.test(rawDob) ? rawDob : '';
  const rawLast4 = (req.nextUrl.searchParams.get('phoneLast4') || '').replace(/\D+/g, '');
  const phoneLast4Param = /^\d{4}$/.test(rawLast4) ? rawLast4 : '';

  const opaqueToken = isOpaqueToken(cleanCode);

  // Predictable codes MUST supply a second factor before hitting the database
  // (avoids disclosing whether a given ID or certificate number exists).
  if (!opaqueToken && !dobParam && !phoneLast4Param) {
    return NextResponse.json(
      {
        verified: false,
        requiresSecondFactor: true,
        kind: null,
        data: null,
        error:
          'শিক্ষার্থী আইডি বা সনদ নম্বর দিয়ে যাচাই করতে জন্ম তারিখ (YYYY-MM-DD) অথবা অভিভাবকের মোবাইলের শেষ ৪ সংখ্যা দিন।',
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Additional per-code throttle against distributed brute forcing of second factor
  const codeLimit = await checkDistributedRateLimit(
    `public-verify-code:${cleanCode.toUpperCase()}`,
    10,
    5 * 60_000
  );
  if (!codeLimit.allowed) {
    return NextResponse.json(
      { error: 'এই কোডে অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(codeLimit.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'Verification service is currently unavailable.' },
      { status: 503 }
    );
  }

  try {
    const db = createServiceRoleClient();
    const upperCode = cleanCode.toUpperCase();

    // 1. Check Certificate (separate parameterized .eq() calls — no .or() string interpolation)
    const certSelect =
      'certificate_no, cert_type, issue_date, status, verification_code, student:students(id, student_code, full_name_bn, full_name_en, photo_url, status, date_of_birth, phone, current_class:school_classes(name_bn, name_en), current_session:academic_sessions(name))';

    const { data: certByToken } = await (db.from('student_certificates') as any)
      .select(certSelect)
      .eq('verification_code', upperCode)
      .limit(1)
      .maybeSingle();

    const cert =
      certByToken ||
      (!opaqueToken
        ? (
            await (db.from('student_certificates') as any)
              .select(certSelect)
              .eq('certificate_no', upperCode)
              .limit(1)
              .maybeSingle()
          ).data
        : null);

    if (cert) {
      const matchedByToken = Boolean(certByToken);
      if (!matchedByToken) {
        const verifiedFactor = await matchesSecondFactor(
          db,
          cert.student?.id,
          cert.student?.date_of_birth,
          cert.student?.phone,
          dobParam,
          phoneLast4Param
        );
        if (!verifiedFactor) {
          return NextResponse.json(
            { verified: false, kind: null, data: null },
            { status: 404, headers: { 'Cache-Control': 'no-store' } }
          );
        }
      }

      return NextResponse.json(
        {
          verified: true,
          kind: 'certificate',
          data: {
            certificate_no: cert.certificate_no,
            verification_code: cert.verification_code,
            cert_type: cert.cert_type,
            issue_date: cert.issue_date,
            status: cert.status,
            student_code: cert.student?.student_code,
            student_name_bn: cert.student?.full_name_bn,
            student_name_en: cert.student?.full_name_en,
            photo_url: cert.student?.photo_url || null,
            class_bn: cert.student?.current_class?.name_bn || null,
            class_en: cert.student?.current_class?.name_en || null,
            session_name: cert.student?.current_session?.name || null,
          },
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // 2. Check Student ID (separate parameterized .eq() calls — no .or() string interpolation)
    const studentSelect =
      'id, student_code, full_name_bn, full_name_en, photo_url, status, date_of_birth, phone, current_session_id, current_class:school_classes(name_bn, name_en), current_section:class_sections(name_bn, name_en), current_session:academic_sessions(name)';

    const { data: studentByToken } = await (db.from('students') as any)
      .select(studentSelect)
      .eq('qr_token', cleanCode.toLowerCase())
      .limit(1)
      .maybeSingle();

    const student =
      studentByToken ||
      (!opaqueToken
        ? (
            await (db.from('students') as any)
              .select(studentSelect)
              .eq('student_code', upperCode)
              .limit(1)
              .maybeSingle()
          ).data
        : null);

    if (student) {
      const matchedByToken = Boolean(studentByToken);
      if (!matchedByToken) {
        const verifiedFactor = await matchesSecondFactor(
          db,
          student.id,
          student.date_of_birth,
          student.phone,
          dobParam,
          phoneLast4Param
        );
        if (!verifiedFactor) {
          return NextResponse.json(
            { verified: false, kind: null, data: null },
            { status: 404, headers: { 'Cache-Control': 'no-store' } }
          );
        }
      }

      let currentRoll: number | null = null;
      if (student.current_session_id) {
        const { data: enr } = await (db.from('student_enrollments') as any)
          .select('roll_number')
          .eq('student_id', student.id)
          .eq('session_id', student.current_session_id)
          .limit(1)
          .maybeSingle();
        if (enr) currentRoll = enr.roll_number;
      }

      return NextResponse.json(
        {
          verified: true,
          kind: 'student_id',
          data: {
            student_code: student.student_code,
            student_name_bn: student.full_name_bn,
            student_name_en: student.full_name_en,
            photo_url: student.photo_url || null,
            status: student.status,
            class_bn: student.current_class?.name_bn || null,
            class_en: student.current_class?.name_en || null,
            section_bn: student.current_section?.name_bn || null,
            section_en: student.current_section?.name_en || null,
            session_name: student.current_session?.name || null,
            roll_number: currentRoll,
          },
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { verified: false, kind: null, data: null },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Verification error') },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
