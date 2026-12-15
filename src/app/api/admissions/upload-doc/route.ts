import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { detectUploadFileFromMagicBytes } from '@/lib/security/file-validation';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

/**
 * Controlled upload endpoint for public online admission documents
 * (e.g. Birth Certificate, supporting academic records).
 * Validates binary magic bytes strictly and writes into private bucket `private-student-docs`
 * so anonymous applicants CANNOT list or read other applicants' documents.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`admission-upload:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many uploads. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      {
        error:
          'Private document upload requires SUPABASE_SERVICE_ROLE_KEY on the server.',
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const docKind = String(formData.get('kind') || 'birth_certificate').replace(/[^a-z_]/g, '') || 'birth_certificate';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Valid file is required.' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be between 1 byte and 10MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectUploadFileFromMagicBytes(buffer, { allowPdf: true });
    if (!detected) {
      return NextResponse.json(
        { error: 'Only verified PDF, JPG, PNG, or WEBP files are accepted.' },
        { status: 400 }
      );
    }

    const randomId = crypto.randomUUID().slice(0, 12);
    const storageKey = `admissions/${docKind}_${Date.now()}_${randomId}.${detected.ext}`;

    const db = createServiceRoleClient();
    const { error: uploadErr } = await db.storage
      .from('private-student-docs')
      .upload(storageKey, buffer, {
        upsert: false,
        contentType: detected.mimeType,
        cacheControl: '31536000',
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: safeErrorMessage(uploadErr, 'Failed to store private document.') },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        privateRef: `private-student-docs:${storageKey}`,
        fileName: file.name,
        sizeBytes: file.size,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Document upload failed.') },
      { status: 500 }
    );
  }
}

