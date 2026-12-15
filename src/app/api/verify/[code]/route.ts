import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

/**
 * Public QR Student ID & Certificate Verification Endpoint.
 * Returns strictly non-sensitive verification status only (no phone, address, email, or NID).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`public-verify:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many verification checks. Wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { code } = await context.params;
  const cleanCode = decodeURIComponent(code || '').trim();
  if (!cleanCode || cleanCode.length > 80 || !/^[A-Za-z0-9_-]{3,80}$/.test(cleanCode)) {
    return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'Verification service requires server database credentials.' },
      { status: 503 }
    );
  }

  try {
    const db = createServiceRoleClient();

    // 1. Check Certificate by verification_code or certificate_no
    const { data: cert } = await (db.from('student_certificates') as any)
      .select(
        'certificate_no, cert_type, issue_date, status, verification_code, student:students(student_code, full_name_bn, full_name_en, photo_url, status, current_class:school_classes(name_bn, name_en), current_session:academic_sessions(name))'
      )
      .or(`verification_code.eq.${cleanCode.toUpperCase()},certificate_no.eq.${cleanCode.toUpperCase()}`)
      .limit(1)
      .maybeSingle();

    if (cert) {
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
        { status: 200 }
      );
    }

    // 2. Check Student ID by qr_token or student_code
    const { data: student } = await (db.from('students') as any)
      .select(
        'id, student_code, full_name_bn, full_name_en, photo_url, status, blood_group, current_session_id, current_class:school_classes(name_bn, name_en), current_section:class_sections(name_bn, name_en), current_session:academic_sessions(name)'
      )
      .or(`qr_token.eq.${cleanCode},student_code.eq.${cleanCode.toUpperCase()}`)
      .limit(1)
      .maybeSingle();

    if (student) {
      let currentRoll: number | null = null;
      if (student.current_session_id) {
        const { data: enr } = await (db.from('student_enrollments') as any)
          .select('roll_number, stream')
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
            blood_group: student.blood_group || null,
            class_bn: student.current_class?.name_bn || null,
            class_en: student.current_class?.name_en || null,
            section_bn: student.current_section?.name_bn || null,
            section_en: student.current_section?.name_en || null,
            session_name: student.current_session?.name || null,
            roll_number: currentRoll,
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ verified: false, kind: null, data: null }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err, 'Verification error') }, { status: 500 });
  }
}
