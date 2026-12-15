import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const ContactSchema = z.object({
  sender_name: z.string().trim().min(2, 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।').max(120),
  sender_email: z.string().trim().email('সঠিক ইমেইল ঠিকানা দিন।').max(150),
  sender_phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  subject: z.string().trim().min(2, 'বার্তার বিষয় উল্লেখ করুন।').max(200),
  message: z.string().trim().min(5, 'বিস্তারিত বার্তা লিখুন (কমপক্ষে ৫ অক্ষর)।').max(3000),
  honeypot: z.string().max(100).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`contact-submit:${ip}`, 8, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার বার্তা পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return NextResponse.json({ error: 'ডাটাবেজ কনফিগার করা হয়নি।' }, { status: 503 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'অনুগ্রহ করে সব তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const db = isSupabaseServiceConfigured()
      ? createServiceRoleClient()
      : createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        });

    const { error } = await (db.from('contact_messages') as any).insert({
      sender_name: parsed.data.sender_name,
      sender_email: parsed.data.sender_email,
      sender_phone: parsed.data.sender_phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'unread',
    });

    if (error) {
      return NextResponse.json(
        { error: safeErrorMessage(error, 'বার্তা সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।') },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'বার্তা পাঠাতে সমস্যা হয়েছে।') },
      { status: 500 }
    );
  }
}
