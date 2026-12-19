import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { getTrustedAppUrl } from '@/lib/security/csrf';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const ForgotSchema = z.object({
  identifier: z.string().trim().min(3, 'সঠিক ইমেইল বা শিক্ষার্থী আইডি দিন।').max(150),
});

function resolveEmail(rawIdentifier: string): string {
  const trimmed = rawIdentifier.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  if (/^MRHS-\d{4}-\d+$/i.test(trimmed)) {
    return `${trimmed.toLowerCase()}@student.mrhs.edu.bd`;
  }
  return trimmed;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = await checkDistributedRateLimit(`auth-reset-ip:${ip}`, 5, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `অনেকবার পাসওয়ার্ড রিসেট অনুরোধ পাঠানো হয়েছে। ${ipLimit.retryAfterSeconds} সেকেন্ড পর চেষ্টা করুন।`,
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'সঠিক ইমেইল ঠিকানা দিন।' },
        { status: 400 }
      );
    }

    const email = resolveEmail(parsed.data.identifier);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'সঠিক ইমেইল ঠিকানা বা শিক্ষার্থী আইডি দিন।' },
        { status: 400 }
      );
    }

    const accountLimit = await checkDistributedRateLimit(
      `auth-reset-id:${email}`,
      3,
      15 * 60_000
    );
    if (!accountLimit.allowed) {
      return NextResponse.json(
        {
          error: `এই ইমেইলে সম্প্রতি রিসেট লিংক পাঠানো হয়েছে। ${accountLimit.retryAfterSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429, headers: { 'Retry-After': String(accountLimit.retryAfterSeconds) } }
      );
    }

    const supabase = await createServerSupabaseClient();
    const redirectTo = `${getTrustedAppUrl(req)}/auth/reset-password`;

    // Always return generic success message to prevent account enumeration
    await supabase.auth.resetPasswordForEmail(email, { redirectTo }).catch(() => null);

    return NextResponse.json(
      {
        ok: true,
        message:
          'যদি আপনার প্রদত্ত ইমেইল বা আইডি সিস্টেমে নিবন্ধিত থাকে, তবে মেয়াদসীমাযুক্ত পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। ইনবক্স/স্প্যাম ফোল্ডার পরীক্ষা করুন।',
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'পাসওয়ার্ড রিসেট অনুরোধ প্রক্রিয়া করা যায়নি।') },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
