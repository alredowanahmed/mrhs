import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { PRIVATE_REF_PREFIX, PRIVATE_STUDENT_DOCS_BUCKET } from '@/lib/supabase/storage';

export const dynamic = 'force-dynamic';

const SignedUrlSchema = z.object({
  refOrUrl: z.string().min(3).max(500),
  studentId: z.string().uuid().optional(),
  admissionId: z.string().uuid().optional(),
});

/**
 * Generates short-lived (60s) signed URLs for sensitive documents stored in
 * `private-student-docs`, strictly enforcing authorization checks before signing.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = SignedUrlSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid signed URL request.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { refOrUrl, studentId, admissionId } = parsed.data;
    const isStaff = auth.roles.some((r) => STAFF_ROLES.includes(r));
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    const db = auth.dbClient;

    // Authorization check for non-staff (students / guardians / applicants)
    if (!isStaff) {
      let authorized = false;

      if (studentId) {
        const { data: ownStudent } = await (db.from('students') as any)
          .select('id')
          .eq('id', studentId)
          .eq('user_id', auth.user.id)
          .maybeSingle();

        if (ownStudent?.id) {
          authorized = true;
        } else {
          const { data: sgLink } = await (db.from('student_guardians') as any)
            .select('id, guardian_user_id, guardian:guardians(user_id)')
            .eq('student_id', studentId);

          if (
            Array.isArray(sgLink) &&
            sgLink.some(
              (row: any) =>
                row.guardian_user_id === auth.user.id || row.guardian?.user_id === auth.user.id
            )
          ) {
            authorized = true;
          }
        }
      }

      if (!authorized && admissionId) {
        const { data: ownAdm } = await (db.from('student_admissions') as any)
          .select('id, applicant_user_id')
          .eq('id', admissionId)
          .maybeSingle();
        if (ownAdm?.applicant_user_id === auth.user.id) {
          authorized = true;
        }
      }

      if (!authorized) {
        return NextResponse.json(
          { error: 'Forbidden: You are not authorized to access this document.' },
          { status: 403 }
        );
      }
    } else if (!isAdmin) {
      // Teachers can read student docs if verified as school teacher; disallow unlinked admission docs
      if (admissionId && !studentId) {
        return NextResponse.json(
          { error: 'Forbidden: Only admissions administrators may inspect applicant documents.' },
          { status: 403 }
        );
      }
    }

    // Legacy public URL fallback (when existing docs were uploaded to public bucket earlier)
    if (!refOrUrl.startsWith(PRIVATE_REF_PREFIX)) {
      if (refOrUrl.startsWith('https://') || refOrUrl.startsWith('http://')) {
        return NextResponse.json({ signedUrl: refOrUrl, expiresInSeconds: 60 }, { status: 200 });
      }
      return NextResponse.json({ error: 'Unsupported document reference format.' }, { status: 400 });
    }

    const storagePath = refOrUrl.slice(PRIVATE_REF_PREFIX.length).replace(/^\/+/, '');
    if (!storagePath || storagePath.includes('..')) {
      return NextResponse.json({ error: 'Invalid storage path.' }, { status: 400 });
    }

    const { data, error } = await db.storage
      .from(PRIVATE_STUDENT_DOCS_BUCKET)
      .createSignedUrl(storagePath, 60);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        {
          error:
            error?.message ||
            'Failed to generate signed URL. Ensure private-student-docs bucket and SUPABASE_SERVICE_ROLE_KEY are configured.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: data.signedUrl, expiresInSeconds: 60 }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Signed URL generation failed.' },
      { status: 500 }
    );
  }
}
