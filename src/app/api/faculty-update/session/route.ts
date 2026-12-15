import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { parseTeacherProfileMeta } from '@/lib/data/teacher-profile';
import {
  createFacultySessionToken,
  FACULTY_CONFIG_ROW_ID,
  FACULTY_SESSION_TTL_SECONDS,
  verifyFacultyPinHash,
  verifyPlaintextPinTimingSafe,
} from '@/lib/security/faculty-update-auth';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const VerifyPinSchema = z.object({
  pin: z.string().trim().min(4, 'পিন অন্তত ৪ অক্ষরের হতে হবে।').max(32, 'পিন সর্বোচ্চ ৩২ অক্ষরের হতে পারবে।'),
});

function resolvePhotoUrlServer(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return trimmed;
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/gallery/${trimmed.replace(/^\/+/, '')}`;
}

function isMissingRelationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(err.message && (err.message.includes('faculty_update_config') || err.message.includes('teacher_profile_submissions')))
  );
}

export async function GET() {
  const envPin = process.env.FACULTY_UPDATE_PIN?.trim() || '';
  const serviceConfigured = isSupabaseServiceConfigured();

  if (!serviceConfigured) {
    return NextResponse.json(
      {
        configured: Boolean(envPin),
        envManaged: Boolean(envPin),
        serviceConfigured: false,
        migrationRequired: false,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const db = createServiceRoleClient();
    const { data, error } = await (db.from('faculty_update_config') as any)
      .select('pin_hash, updated_at')
      .eq('id', FACULTY_CONFIG_ROW_ID)
      .maybeSingle();

    if (error && isMissingRelationError(error)) {
      return NextResponse.json(
        {
          configured: Boolean(envPin),
          envManaged: Boolean(envPin),
          serviceConfigured: true,
          migrationRequired: !envPin,
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const dbPinConfigured = Boolean(data?.pin_hash);
    return NextResponse.json(
      {
        configured: Boolean(envPin) || dbPinConfigured,
        envManaged: Boolean(envPin),
        serviceConfigured: true,
        migrationRequired: false,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        configured: Boolean(envPin),
        envManaged: Boolean(envPin),
        serviceConfigured: true,
        migrationRequired: false,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`faculty-pin:${ip}`, 10, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `অনেকবার ভুল চেষ্টা হয়েছে। অনুগ্রহ করে ${rl.retryAfterSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
      },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'সার্ভারে SUPABASE_SERVICE_ROLE_KEY কনফিগার করা নেই।' },
      { status: 503 }
    );
  }

  try {
    const rawBody = await req.json().catch(() => null);
    const parsed = VerifyPinSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'সঠিক গ্রুপ পিন দিন।' },
        { status: 400 }
      );
    }

    const candidatePin = parsed.data.pin;
    const db = createServiceRoleClient();
    const envPin = process.env.FACULTY_UPDATE_PIN?.trim() || '';

    let isPinValid = false;
    let pinConfigured = false;

    if (envPin) {
      pinConfigured = true;
      isPinValid = verifyPlaintextPinTimingSafe(candidatePin, envPin);
    } else {
      const { data: cfg, error: cfgErr } = await (db.from('faculty_update_config') as any)
        .select('pin_hash')
        .eq('id', FACULTY_CONFIG_ROW_ID)
        .maybeSingle();

      if (cfgErr && isMissingRelationError(cfgErr)) {
        return NextResponse.json(
          { error: 'ডাটাবেজে Migration 015 (teacher_profile_submissions) এখনো চালানো হয়নি।' },
          { status: 503 }
        );
      }

      if (cfg?.pin_hash) {
        pinConfigured = true;
        isPinValid = verifyFacultyPinHash(candidatePin, cfg.pin_hash);
      }
    }

    if (!pinConfigured) {
      return NextResponse.json(
        {
          error:
            'অ্যাডমিন প্যানেল থেকে এখনো টিচার্স গ্রুপ পিন (PIN) সেট করা হয়নি। প্রধান শিক্ষক বা অ্যাডমিনের সাথে যোগাযোগ করুন।',
        },
        { status: 503 }
      );
    }

    if (!isPinValid) {
      return NextResponse.json(
        { error: 'গ্রুপ পিনটি সঠিক নয়। অনুগ্রহ করে টিচার্স গ্রুপে দেওয়া সঠিক পিন দিন।' },
        { status: 401 }
      );
    }

    const [teachersRes, pendingRes] = await Promise.all([
      (db.from('teachers') as any)
        .select(
          'id, serial_number, name_bn, name_en, designation_bn, designation_en, department, subject, qualification_bn, qualification_en, bio, photo_url, phone, mobile_number, email, display_order, is_active'
        )
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('serial_number', { ascending: true }),
      (db.from('teacher_profile_submissions') as any)
        .select(
          'id, teacher_id, submitted_name_bn, submitted_name_en, submitted_designation_bn, submitted_designation_en, submitted_department, submitted_subject, submitted_qualification_bn, submitted_qualification_en, submitted_phone, submitted_email, submitted_experience, submitted_joining_year, submitted_bio, submitted_photo_url, teacher_note, created_at, updated_at'
        )
        .eq('status', 'pending')
        .order('updated_at', { ascending: false }),
    ]);

    if (teachersRes.error) {
      return NextResponse.json(
        { error: safeErrorMessage(teachersRes.error, 'শিক্ষকদের তালিকা লোড করা যায়নি।') },
        { status: 500 }
      );
    }

    if (pendingRes.error && isMissingRelationError(pendingRes.error)) {
      return NextResponse.json(
        { error: 'ডাটাবেজে Migration 015 (teacher_profile_submissions) এখনো চালানো হয়নি।' },
        { status: 503 }
      );
    }

    const pendingByTeacherId: Record<string, any> = {};
    for (const sub of pendingRes.data || []) {
      if (!pendingByTeacherId[sub.teacher_id]) {
        pendingByTeacherId[sub.teacher_id] = {
          ...sub,
          submitted_photo_url: resolvePhotoUrlServer(sub.submitted_photo_url),
        };
      }
    }

    const teachers = (teachersRes.data || []).map((t: any) => {
      const meta = parseTeacherProfileMeta(t);
      return {
        id: t.id,
        serial_number: t.serial_number ?? null,
        name_bn: t.name_bn || '',
        name_en: t.name_en || '',
        designation_bn: t.designation_bn || '',
        designation_en: t.designation_en || '',
        department: t.department || 'প্রশাসন ও সাধারণ (Administration)',
        subject: t.subject || '',
        qualification_bn: t.qualification_bn || '',
        qualification_en: t.qualification_en || '',
        phone: t.mobile_number || t.phone || '',
        email: t.email || '',
        experience: meta.experience || '',
        joining_year: meta.joiningYear || '',
        bio: meta.bioText || '',
        photo_url: resolvePhotoUrlServer(t.photo_url) || '',
      };
    });

    const token = createFacultySessionToken(FACULTY_SESSION_TTL_SECONDS);

    return NextResponse.json(
      {
        token,
        expiresInSeconds: FACULTY_SESSION_TTL_SECONDS,
        teachers,
        pendingByTeacherId,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'সেশন যাচাই করতে সমস্যা হয়েছে।') },
      { status: 500 }
    );
  }
}
