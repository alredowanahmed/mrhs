import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { buildTeacherBioWithMeta, parseTeacherProfileMeta } from '@/lib/data/teacher-profile';
import {
  FACULTY_CONFIG_ROW_ID,
  hashFacultyPin,
  sanitizeSafeImageUrl,
} from '@/lib/security/faculty-update-auth';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const SetPinSchema = z.object({
  action: z.literal('set_pin'),
  pin: z
    .string()
    .trim()
    .min(4, 'গ্রুপ পিন কমপক্ষে ৪ অক্ষরের হতে হবে।')
    .max(32, 'গ্রুপ পিন সর্বোচ্চ ৩২ অক্ষরের হতে পারবে।'),
});

const ReviewSubmissionSchema = z.object({
  action: z.enum(['approve', 'reject']),
  submissionId: z.string().uuid('সঠিক আবেদন আইডি প্রয়োজন।'),
  adminNote: z.string().trim().max(500).optional().nullable(),
});

const ActionSchema = z.discriminatedUnion('action', [SetPinSchema, ReviewSubmissionSchema]);

function isMissingMigrationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(
      err.message &&
        (err.message.includes('teacher_profile_submissions') ||
          err.message.includes('faculty_update_config'))
    )
  );
}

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

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const statusFilter = req.nextUrl.searchParams.get('status') || 'all';
  const envPin = process.env.FACULTY_UPDATE_PIN?.trim() || '';

  try {
    let subQuery = (auth.dbClient.from('teacher_profile_submissions') as any)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (statusFilter === 'pending' || statusFilter === 'approved' || statusFilter === 'rejected') {
      subQuery = subQuery.eq('status', statusFilter);
    }

    const [subRes, cfgRes, teachersRes] = await Promise.all([
      subQuery,
      (auth.dbClient.from('faculty_update_config') as any)
        .select('pin_hash, updated_at')
        .eq('id', FACULTY_CONFIG_ROW_ID)
        .maybeSingle(),
      (auth.dbClient.from('teachers') as any)
        .select(
          'id, serial_number, name_bn, name_en, designation_bn, designation_en, department, subject, qualification_bn, qualification_en, bio, photo_url, phone, mobile_number, email, display_order'
        ),
    ]);

    if (isMissingMigrationError(subRes.error) || isMissingMigrationError(cfgRes.error)) {
      return NextResponse.json(
        {
          submissions: [],
          migrationRequired: true,
          pinStatus: {
            configured: Boolean(envPin),
            envManaged: Boolean(envPin),
            updatedAt: null,
          },
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (subRes.error) {
      return NextResponse.json(
        { error: safeErrorMessage(subRes.error, 'অনুরোধগুলো লোড করা যায়নি।') },
        { status: 500 }
      );
    }

    const teacherMap = new Map<string, any>();
    for (const t of teachersRes.data || []) {
      const meta = parseTeacherProfileMeta(t);
      teacherMap.set(t.id, {
        id: t.id,
        serial_number: t.serial_number ?? null,
        display_order: t.display_order ?? 0,
        name_bn: t.name_bn || '',
        name_en: t.name_en || '',
        designation_bn: t.designation_bn || '',
        designation_en: t.designation_en || '',
        department: t.department || '',
        subject: t.subject || '',
        qualification_bn: t.qualification_bn || '',
        qualification_en: t.qualification_en || '',
        phone: t.mobile_number || t.phone || '',
        email: t.email || '',
        experience: meta.experience || '',
        joining_year: meta.joiningYear || '',
        bio: meta.bioText || '',
        photo_url: resolvePhotoUrlServer(t.photo_url) || '',
      });
    }

    const enrichedSubmissions = (subRes.data || []).map((row: any) => ({
      ...row,
      submitted_photo_url: resolvePhotoUrlServer(row.submitted_photo_url) || '',
      current_teacher: teacherMap.get(row.teacher_id) || null,
    }));

    return NextResponse.json(
      {
        submissions: enrichedSubmissions,
        migrationRequired: false,
        pinStatus: {
          configured: Boolean(envPin) || Boolean(cfgRes.data?.pin_hash),
          envManaged: Boolean(envPin),
          updatedAt: cfgRes.data?.updated_at || null,
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'অনুরোধগুলো লোড করা যায়নি।') },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const rawBody = await req.json().catch(() => null);
    const parsed = ActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'অনুরোধের তথ্য সঠিক নয়।' },
        { status: 400 }
      );
    }

    const body = parsed.data;

    if (body.action === 'set_pin') {
      const pinHash = hashFacultyPin(body.pin);
      const nowIso = new Date().toISOString();

      const { error: upsertErr } = await (auth.dbClient.from('faculty_update_config') as any).upsert(
        {
          id: FACULTY_CONFIG_ROW_ID,
          pin_hash: pinHash,
          updated_by: auth.user.id,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );

      if (upsertErr) {
        if (isMissingMigrationError(upsertErr)) {
          return NextResponse.json(
            {
              error:
                'প্রথমে Supabase SQL Editor-এ supabase/migrations/015_teacher_profile_submissions.sql রান করুন।',
            },
            { status: 503 }
          );
        }
        return NextResponse.json(
          { error: safeErrorMessage(upsertErr, 'পিন সংরক্ষণ করা যায়নি।') },
          { status: 500 }
        );
      }

      try {
        await (auth.dbClient.from('audit_logs') as any).insert({
          user_id: auth.user.id,
          action: 'UPDATE_FACULTY_GROUP_PIN',
          entity_type: 'faculty_update_config',
          entity_id: FACULTY_CONFIG_ROW_ID,
          metadata: { role: auth.primaryRole },
        });
      } catch {
        // non-blocking
      }

      return NextResponse.json(
        {
          success: true,
          updatedAt: nowIso,
          message: 'টিচার্স গ্রুপ পিন সফলভাবে সংরক্ষণ ও আপডেট করা হয়েছে।',
        },
        { status: 200 }
      );
    }

    const { data: submission, error: fetchErr } = await (
      auth.dbClient.from('teacher_profile_submissions') as any
    )
      .select('*')
      .eq('id', body.submissionId)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json(
        { error: safeErrorMessage(fetchErr, 'আবেদন তথ্য লোড করা যায়নি।') },
        { status: 500 }
      );
    }
    if (!submission) {
      return NextResponse.json({ error: 'সংশ্লিষ্ট আবেদনটি পাওয়া যায়নি।' }, { status: 404 });
    }
    if (submission.status !== 'pending') {
      return NextResponse.json(
        { error: 'এই আবেদনটি ইতিমধ্যে পর্যালোচনা করা হয়েছে।' },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const adminNote = (body.adminNote || '').trim() || null;

    if (body.action === 'reject') {
      const { data: rejectedRow, error: rejectErr } = await (
        auth.dbClient.from('teacher_profile_submissions') as any
      )
        .update({
          status: 'rejected',
          admin_note: adminNote,
          reviewed_by: auth.user.id,
          reviewed_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', body.submissionId)
        .select('*')
        .single();

      if (rejectErr) {
        return NextResponse.json(
          { error: safeErrorMessage(rejectErr, 'আবেদন বাতিল করা যায়নি।') },
          { status: 500 }
        );
      }

      try {
        await (auth.dbClient.from('audit_logs') as any).insert({
          user_id: auth.user.id,
          action: 'REJECT_TEACHER_PROFILE_SUBMISSION',
          entity_type: 'teacher_profile_submissions',
          entity_id: body.submissionId,
          metadata: {
            teacher_id: submission.teacher_id,
            admin_note: adminNote,
          },
        });
      } catch {
        // non-blocking
      }

      return NextResponse.json({ submission: rejectedRow }, { status: 200 });
    }

    const encodedBio = buildTeacherBioWithMeta({
      bio: submission.submitted_bio,
      experience: submission.submitted_experience,
      joiningYear: submission.submitted_joining_year,
    });

    const safePhotoUrl = sanitizeSafeImageUrl(submission.submitted_photo_url);

    const teacherUpdatePayload = {
      name_bn: submission.submitted_name_bn,
      name_en: submission.submitted_name_en,
      designation_bn: submission.submitted_designation_bn,
      designation_en: submission.submitted_designation_en,
      department: submission.submitted_department,
      subject: submission.submitted_subject || null,
      qualification_bn: submission.submitted_qualification_bn || null,
      qualification_en: submission.submitted_qualification_en || null,
      phone: submission.submitted_phone || null,
      mobile_number: submission.submitted_phone || null,
      email: submission.submitted_email || null,
      bio: encodedBio,
      photo_url: safePhotoUrl,
      needs_verification: false,
      updated_at: nowIso,
    };

    const { data: updatedTeacher, error: teacherUpdateErr } = await (
      auth.dbClient.from('teachers') as any
    )
      .update(teacherUpdatePayload)
      .eq('id', submission.teacher_id)
      .select('*')
      .single();

    if (teacherUpdateErr) {
      return NextResponse.json(
        { error: safeErrorMessage(teacherUpdateErr, 'শিক্ষকের মূল প্রোফাইল আপডেট করা যায়নি।') },
        { status: 500 }
      );
    }

    const { data: approvedSubmission, error: approveErr } = await (
      auth.dbClient.from('teacher_profile_submissions') as any
    )
      .update({
        status: 'approved',
        admin_note: adminNote,
        reviewed_by: auth.user.id,
        reviewed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', body.submissionId)
      .select('*')
      .single();

    if (approveErr) {
      return NextResponse.json(
        { error: safeErrorMessage(approveErr, 'আবেদন অনুমোদন করা যায়নি।') },
        { status: 500 }
      );
    }

    try {
      await (auth.dbClient.from('audit_logs') as any).insert({
        user_id: auth.user.id,
        action: 'APPROVE_TEACHER_PROFILE_SUBMISSION',
        entity_type: 'teachers',
        entity_id: submission.teacher_id,
        metadata: {
          submission_id: body.submissionId,
          teacher_name_bn: submission.submitted_name_bn,
        },
      });
    } catch {
      // non-blocking
    }

    try {
      revalidatePath('/');
      revalidatePath('/teachers');
      revalidatePath('/administration');
    } catch {
      // non-blocking in non-next test runtimes
    }

    return NextResponse.json(
      {
        submission: approvedSubmission,
        teacher: updatedTeacher,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'কার্যক্রমটি সম্পন্ন করা যায়নি।') },
      { status: 500 }
    );
  }
}
