import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { detectUploadFileFromMagicBytes } from '@/lib/security/file-validation';
import {
  DOCUMENTS_BUCKET,
  PRIVATE_REF_PREFIX,
  PRIVATE_STUDENT_DOCS_BUCKET,
} from '@/lib/supabase/storage';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

const DocMetaSchema = z.object({
  studentId: z.string().uuid(),
  docType: z
    .enum([
      'birth_certificate',
      'transfer_certificate',
      'marksheet',
      'testimonial',
      'other',
    ])
    .default('birth_certificate'),
  title: z.string().trim().max(200).optional().or(z.literal('')),
});

function sanitizeBaseName(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60) || 'document';
}

/**
 * Staff endpoint allowing teachers and admins to upload student documents
 * securely into private-student-docs with binary magic-byte validation.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const rawMeta = {
      studentId: String(formData.get('studentId') || ''),
      docType: String(formData.get('docType') || 'birth_certificate'),
      title: String(formData.get('title') || ''),
    };

    const parsedMeta = DocMetaSchema.safeParse(rawMeta);
    if (!parsedMeta.success) {
      return NextResponse.json(
        { error: 'সঠিক শিক্ষার্থী ও ডকুমেন্টের ধরন নির্বাচন করুন।' },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json({ error: 'একটি বৈধ ফাইল নির্বাচন করুন।' }, { status: 400 });
    }

    if (file.size > MAX_DOC_BYTES) {
      return NextResponse.json(
        { error: 'ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইট (5 MB) হতে পারবে।' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectUploadFileFromMagicBytes(buffer, { allowPdf: true });
    if (!detected) {
      return NextResponse.json(
        { error: 'শুধুমাত্র বৈধ PDF, JPG, PNG বা WEBP ফাইল আপলোড করা যাবে।' },
        { status: 400 }
      );
    }

    const db = auth.dbClient as any;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));

    const { data: studentRow } = await db
      .from('students')
      .select('id, student_code')
      .eq('id', parsedMeta.data.studentId)
      .maybeSingle();

    if (!studentRow) {
      return NextResponse.json({ error: 'শিক্ষার্থী পাওয়া যায়নি।' }, { status: 404 });
    }

    const safeName = sanitizeBaseName(file.name);
    const objectPath = `student-docs/${studentRow.id}/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}_${safeName}.${detected.ext}`;

    let storedUrl = '';
    const { error: privateErr } = await db.storage
      .from(PRIVATE_STUDENT_DOCS_BUCKET)
      .upload(objectPath, buffer, {
        contentType: detected.mimeType,
        upsert: false,
      });

    if (!privateErr) {
      storedUrl = `${PRIVATE_REF_PREFIX}${objectPath}`;
    } else {
      const { error: pubErr } = await db.storage
        .from(DOCUMENTS_BUCKET)
        .upload(objectPath, buffer, {
          contentType: detected.mimeType,
          upsert: false,
        });
      if (pubErr) {
        return NextResponse.json(
          { error: pubErr.message || 'নথি স্টোরেজে আপলোড করা যায়নি।' },
          { status: 500 }
        );
      }
      const { data: pubData } = db.storage.from(DOCUMENTS_BUCKET).getPublicUrl(objectPath);
      storedUrl = pubData.publicUrl;
    }

    const { data: docRow, error: insErr } = await db
      .from('student_documents')
      .insert({
        student_id: studentRow.id,
        doc_type: parsedMeta.data.docType,
        title: parsedMeta.data.title || file.name,
        file_url: storedUrl,
        file_name: file.name,
      })
      .select('*')
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: isAdmin ? 'ADMIN_STUDENT_DOC_UPLOAD' : 'TEACHER_STUDENT_DOC_UPLOAD',
      entityType: 'student_documents',
      entityId: docRow.id,
      metadata: {
        student_id: studentRow.id,
        student_code: studentRow.student_code,
        doc_type: parsedMeta.data.docType,
        actor_role: auth.primaryRole,
      },
    });

    return NextResponse.json({ document: docRow }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Document upload failed.' }, { status: 500 });
  }
}
