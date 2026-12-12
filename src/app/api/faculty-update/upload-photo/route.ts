import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { extractBearerToken, verifyFacultySessionToken } from '@/lib/security/faculty-update-auth';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function detectImageTypeFromMagicBytes(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`faculty-photo:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার ছবি আপলোডের চেষ্টা হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const token = extractBearerToken(req.headers.get('authorization'));
  const session = verifyFacultySessionToken(token);
  if (!session) {
    return NextResponse.json(
      { error: 'আপনার ফর্ম সেশনের মেয়াদ শেষ হয়েছে বা অনুমোদিত নয়। অনুগ্রহ করে পুনরায় পিন দিন।' },
      { status: 401 }
    );
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'সার্ভারে স্টোরেজ কনফিগার করা নেই (SUPABASE_SERVICE_ROLE_KEY অনুপস্থিত)।' },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'সঠিক ছবির ফাইল নির্বাচন করুন।' }, { status: 400 });
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: 'শুধুমাত্র JPG, PNG অথবা WEBP ফরম্যাটের ছবি আপলোড করা যাবে।' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'ছবির ফাইল সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedExt = detectImageTypeFromMagicBytes(buffer);
    if (!detectedExt) {
      return NextResponse.json(
        { error: 'ফাইলটি বৈধ JPG, PNG বা WEBP ছবি নয়।' },
        { status: 400 }
      );
    }

    const contentType =
      detectedExt === 'jpg'
        ? 'image/jpeg'
        : detectedExt === 'png'
        ? 'image/png'
        : 'image/webp';

    const randomId = crypto.randomUUID().slice(0, 10);
    const storageKey = `teachers/faculty_self_${Date.now()}_${randomId}.${detectedExt}`;

    const db = createServiceRoleClient();
    const { error: uploadErr } = await db.storage.from('gallery').upload(storageKey, buffer, {
      upsert: false,
      contentType,
      cacheControl: '31536000',
    });

    if (uploadErr) {
      return NextResponse.json(
        { error: uploadErr.message || 'ছবি স্টোরেজে সংরক্ষণ করা যায়নি।' },
        { status: 500 }
      );
    }

    const { data: urlData } = db.storage.from('gallery').getPublicUrl(storageKey);
    if (!urlData?.publicUrl) {
      return NextResponse.json(
        { error: 'আপলোডকৃত ছবির পাবলিক লিংক পাওয়া যায়নি।' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        publicUrl: urlData.publicUrl,
        storageKey,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'ছবি আপলোড করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
