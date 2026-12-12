import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

/**
 * Controlled upload endpoint for public online admission documents
 * (e.g. Birth Certificate, supporting academic records).
 * Writes into private bucket `private-student-docs` via server service role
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
    const docKind = String(formData.get('kind') || 'birth_certificate').replace(/[^a-z_]/g, '');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Valid file is required.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type) && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Only PDF, JPG, PNG, or WEBP files are accepted.' },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must not exceed 10MB.' }, { status: 400 });
    }

    const rawExt = (file.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = rawExt || 'pdf';
    const randomId = crypto.randomUUID().slice(0, 12);
    const storageKey = `admissions/${docKind}_${Date.now()}_${randomId}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const db = createServiceRoleClient();
    const { error: uploadErr } = await db.storage
      .from('private-student-docs')
      .upload(storageKey, buffer, {
        upsert: false,
        contentType: file.type || 'application/pdf',
        cacheControl: '31536000',
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: uploadErr.message || 'Failed to store private document.' },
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
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Document upload failed.' },
      { status: 500 }
    );
  }
}
