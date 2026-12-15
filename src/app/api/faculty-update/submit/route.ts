import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import {
  parseTeacherProfileMeta,
  TEACHER_BIO_MAX_LENGTH,
} from '@/lib/data/teacher-profile';
import {
  extractBearerToken,
  sanitizeSafeImageUrl,
  verifyFacultySessionToken,
} from '@/lib/security/faculty-update-auth';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const SubmitTeacherProfileSchema = z.object({
  teacher_id: z.string().uuid('সঠিক শিক্ষক প্রোফাইল নির্বাচন করুন।'),
  name_bn: z.string().trim().min(2, 'শিক্ষকের বাংলা নাম আবশ্যক।').max(150),
  name_en: z.string().trim().min(2, 'শিক্ষকের ইংরেজি নাম আবশ্যক।').max(150),
  designation_bn: z.string().trim().min(2, 'পদবি (বাংলায়) আবশ্যক।').max(150),
  designation_en: z.string().trim().min(2, 'Designation (English) আবশ্যক।').max(150),
  department: z.string().trim().min(1, 'বিভাগ নির্বাচন করুন।').max(150),
  subject: z.string().trim().max(200).optional().nullable(),
  qualification_bn: z.string().trim().max(300).optional().nullable(),
  qualification_en: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'সঠিক অফিসিয়াল ইমেইল ঠিকানা দিন।',
    }),
  experience: z.string().trim().max(100).optional().nullable(),
  joining_year: z.string().trim().max(20).optional().nullable(),
  bio: z
    .string()
    .trim()
    .max(
      TEACHER_BIO_MAX_LENGTH,
      `সংক্ষিপ্ত পরিচিতি (Bio) সর্বোচ্চ ${TEACHER_BIO_MAX_LENGTH} অক্ষরের মধ্যে রাখুন।`
    )
    .optional()
    .nullable(),
  photo_url: z.string().trim().max(1000).optional().nullable(),
  teacher_note: z.string().trim().max(500).optional().nullable(),
});

function cleanNullable(value: string | null | undefined): string | null {
  const trimmed = (value || '').trim();
  return trimmed ? trimmed : null;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`faculty-submit:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `অনেকবার আবেদন পাঠানো হয়েছে। ${rl.retryAfterSeconds} সেকেন্ড পর চেষ্টা করুন।` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const token = extractBearerToken(req.headers.get('authorization'));
  const session = verifyFacultySessionToken(token);
  if (!session) {
    return NextResponse.json(
      { error: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় গ্রুপ পিন দিয়ে প্রবেশ করুন।' },
      { status: 401 }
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
    const parsed = SubmitTeacherProfileSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'অনুগ্রহ করে সব আবশ্যক তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const rawPhoto = cleanNullable(input.photo_url);
    const safePhotoUrl = rawPhoto ? sanitizeSafeImageUrl(rawPhoto) : null;
    if (rawPhoto && !safePhotoUrl) {
      return NextResponse.json(
        { error: 'প্রোফাইল ছবির লিংকটি বৈধ নয়।' },
        { status: 400 }
      );
    }

    const db = createServiceRoleClient();

    const { data: currentTeacher, error: teacherErr } = await (db.from('teachers') as any)
      .select(
        'id, serial_number, name_bn, name_en, designation_bn, designation_en, department, subject, qualification_bn, qualification_en, bio, photo_url, phone, mobile_number, email, is_active'
      )
      .eq('id', input.teacher_id)
      .maybeSingle();

    if (teacherErr) {
      return NextResponse.json(
        { error: safeErrorMessage(teacherErr, 'শিক্ষকের প্রোফাইল যাচাই করা যায়নি।') },
        { status: 500 }
      );
    }

    if (!currentTeacher || !currentTeacher.is_active) {
      return NextResponse.json(
        { error: 'নির্বাচিত সক্রিয় শিক্ষক প্রোফাইলটি পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    const currentMeta = parseTeacherProfileMeta(currentTeacher);
    const previousSnapshot = {
      name_bn: currentTeacher.name_bn || '',
      name_en: currentTeacher.name_en || '',
      designation_bn: currentTeacher.designation_bn || '',
      designation_en: currentTeacher.designation_en || '',
      department: currentTeacher.department || '',
      subject: currentTeacher.subject || '',
      qualification_bn: currentTeacher.qualification_bn || '',
      qualification_en: currentTeacher.qualification_en || '',
      phone: currentTeacher.mobile_number || currentTeacher.phone || '',
      email: currentTeacher.email || '',
      experience: currentMeta.experience || '',
      joining_year: currentMeta.joiningYear || '',
      bio: currentMeta.bioText || '',
      photo_url: currentTeacher.photo_url || '',
    };

    const payload = {
      teacher_id: input.teacher_id,
      submitted_name_bn: input.name_bn,
      submitted_name_en: input.name_en,
      submitted_designation_bn: input.designation_bn,
      submitted_designation_en: input.designation_en,
      submitted_department: input.department,
      submitted_subject: cleanNullable(input.subject),
      submitted_qualification_bn: cleanNullable(input.qualification_bn),
      submitted_qualification_en: cleanNullable(input.qualification_en),
      submitted_phone: cleanNullable(input.phone),
      submitted_email: cleanNullable(input.email),
      submitted_experience: cleanNullable(input.experience),
      submitted_joining_year: cleanNullable(input.joining_year),
      submitted_bio: cleanNullable(input.bio),
      submitted_photo_url: safePhotoUrl,
      teacher_note: cleanNullable(input.teacher_note),
      previous_snapshot: previousSnapshot,
      status: 'pending' as const,
      updated_at: new Date().toISOString(),
    };

    const { data: existingPending } = await (db.from('teacher_profile_submissions') as any)
      .select('id')
      .eq('teacher_id', input.teacher_id)
      .eq('status', 'pending')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPending?.id) {
      const { data: updated, error: updateErr } = await (db.from('teacher_profile_submissions') as any)
        .update(payload)
        .eq('id', existingPending.id)
        .select('*')
        .single();

      if (updateErr) {
        return NextResponse.json(
          { error: safeErrorMessage(updateErr, 'আপনার পূর্বের আবেদনটি হালনাগাদ করা যায়নি।') },
          { status: 500 }
        );
      }

      return NextResponse.json({ submission: updated, updatedExisting: true }, { status: 200 });
    }

    const { data: inserted, error: insertErr } = await (db.from('teacher_profile_submissions') as any)
      .insert(payload)
      .select('*')
      .single();

    if (insertErr) {
      return NextResponse.json(
        { error: safeErrorMessage(insertErr, 'তথ্য জমা দিতে সমস্যা হয়েছে।') },
        { status: 500 }
      );
    }

    return NextResponse.json({ submission: inserted, updatedExisting: false }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'তথ্য জমা দেওয়ার সময় ত্রুটি ঘটেছে।') },
      { status: 500 }
    );
  }
}
