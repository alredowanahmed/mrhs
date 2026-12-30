import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { PRIVATE_REF_PREFIX, PRIVATE_STUDENT_DOCS_BUCKET } from '@/lib/supabase/storage';
import { safeErrorMessage, sanitizeHttpUrl } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const SignedUrlSchema = z.object({
  refOrUrl: z.string().min(3).max(500),
  studentId: z.string().uuid().optional(),
  admissionId: z.string().uuid().optional(),
});

async function isRefLinkedToStudent(
  db: any,
  studentId: string,
  refOrUrl: string
): Promise<boolean> {
  const [{ data: studentRow }, { data: docRows }] = await Promise.all([
    db.from('students').select('photo_url').eq('id', studentId).maybeSingle(),
    db.from('student_documents').select('file_url').eq('student_id', studentId),
  ]);

  if (studentRow?.photo_url === refOrUrl) return true;
  if (Array.isArray(docRows) && docRows.some((d: any) => d?.file_url === refOrUrl)) {
    return true;
  }
  return false;
}

async function isRefLinkedToAdmission(
  db: any,
  admissionId: string,
  refOrUrl: string
): Promise<boolean> {
  const { data: adm } = await db
    .from('student_admissions')
    .select('birth_certificate_url, student_photo_url, extra_documents')
    .eq('id', admissionId)
    .maybeSingle();

  if (!adm) return false;
  if (adm.birth_certificate_url === refOrUrl || adm.student_photo_url === refOrUrl) {
    return true;
  }
  if (
    Array.isArray(adm.extra_documents) &&
    adm.extra_documents.some((doc: any) => doc?.ref === refOrUrl)
  ) {
    return true;
  }
  return false;
}

/**
 * Generates short-lived (60s) signed URLs for sensitive documents stored in
 * `private-student-docs`, strictly enforcing record ownership and role checks before signing.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = SignedUrlSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid signed URL request.' },
        { status: 400 }
      );
    }

    const { refOrUrl, studentId, admissionId } = parsed.data;
    const isStaff = auth.roles.some((r) => STAFF_ROLES.includes(r));
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    const db = auth.dbClient as any;

    if (!isAdmin && !studentId && !admissionId) {
      return NextResponse.json(
        { error: 'Forbidden: Target student or admission reference is required.' },
        { status: 403 }
      );
    }

    // Authorization check for non-staff (students / guardians / applicants)
    if (!isStaff) {
      let authorized = false;

      if (studentId) {
        const { data: ownStudent } = await db
          .from('students')
          .select('id')
          .eq('id', studentId)
          .eq('user_id', auth.user.id)
          .maybeSingle();

        let isOwnerOrGuardian = Boolean(ownStudent?.id);
        if (!isOwnerOrGuardian) {
          const { data: sgLink } = await db
            .from('student_guardians')
            .select('id, guardian_user_id, guardian:guardians(user_id)')
            .eq('student_id', studentId);

          if (
            Array.isArray(sgLink) &&
            sgLink.some(
              (row: any) =>
                row.guardian_user_id === auth.user.id || row.guardian?.user_id === auth.user.id
            )
          ) {
            isOwnerOrGuardian = true;
          }
        }

        if (isOwnerOrGuardian && (await isRefLinkedToStudent(db, studentId, refOrUrl))) {
          authorized = true;
        }
      }

      if (!authorized && admissionId) {
        const { data: ownAdm } = await db
          .from('student_admissions')
          .select('id, applicant_user_id')
          .eq('id', admissionId)
          .maybeSingle();

        if (
          ownAdm?.applicant_user_id === auth.user.id &&
          (await isRefLinkedToAdmission(db, admissionId, refOrUrl))
        ) {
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
      // Teachers: block applicant docs and require verified link to an assigned student
      if (admissionId || !studentId) {
        return NextResponse.json(
          { error: 'Forbidden: Only admissions administrators may inspect applicant documents.' },
          { status: 403 }
        );
      }

      const [{ data: teacherRow }, { data: studentRow }] = await Promise.all([
        db.from('teachers').select('id').eq('user_id', auth.user.id).maybeSingle(),
        db
          .from('students')
          .select('id, current_class_id, current_section_id')
          .eq('id', studentId)
          .maybeSingle(),
      ]);

      if (!teacherRow?.id || !studentRow?.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const { data: assignments } = await db
        .from('teacher_assignments')
        .select('class_id, section_id')
        .eq('teacher_id', teacherRow.id);

      if (Array.isArray(assignments) && assignments.length > 0) {
        const assignedToStudent = assignments.some(
          (a: any) =>
            a.class_id === studentRow.current_class_id &&
            (!a.section_id || a.section_id === studentRow.current_section_id)
        );
        if (!assignedToStudent) {
          const { data: registeredByTeacher } = await db
            .from('audit_logs')
            .select('id')
            .eq('user_id', auth.user.id)
            .eq('action', 'TEACHER_STUDENT_CREATE')
            .eq('entity_id', studentId)
            .limit(1)
            .maybeSingle();

          if (!registeredByTeacher?.id) {
            return NextResponse.json(
              { error: 'Forbidden: You can only view documents for students in your assigned classes.' },
              { status: 403 }
            );
          }
        }
      }

      const linked = await isRefLinkedToStudent(db, studentId, refOrUrl);
      if (!linked) {
        return NextResponse.json(
          { error: 'Forbidden: Document is not linked to the specified student.' },
          { status: 403 }
        );
      }
    }

    // Legacy public URL fallback (when existing docs were uploaded to public bucket earlier)
    if (!refOrUrl.startsWith(PRIVATE_REF_PREFIX)) {
      const safeLegacyUrl = sanitizeHttpUrl(refOrUrl);
      if (safeLegacyUrl && (safeLegacyUrl.startsWith('https://') || safeLegacyUrl.startsWith('http://'))) {
        return NextResponse.json({ signedUrl: safeLegacyUrl, expiresInSeconds: 60 }, { status: 200 });
      }
      return NextResponse.json({ error: 'Unsupported document reference format.' }, { status: 400 });
    }

    const storagePath = refOrUrl.slice(PRIVATE_REF_PREFIX.length).replace(/^\/+/, '');
    if (!storagePath || storagePath.includes('..')) {
      return NextResponse.json({ error: 'Invalid storage path.' }, { status: 400 });
    }

    const { data, error } = await auth.dbClient.storage
      .from(PRIVATE_STUDENT_DOCS_BUCKET)
      .createSignedUrl(storagePath, 60);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        {
          error: safeErrorMessage(error, 'Failed to generate signed document URL.'),
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: data.signedUrl, expiresInSeconds: 60 }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Signed URL generation failed.') },
      { status: 500 }
    );
  }
}

