import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { verifyServerAuth } from '@/lib/supabase/server-auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'বর্তমান পাসওয়ার্ড দিন।').max(200),
  newPassword: z
    .string()
    .min(8, 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।')
    .max(200, 'পাসওয়ার্ড সর্বোচ্চ ২০০ অক্ষরের হতে পারবে।'),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`change-password:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return NextResponse.json(
      { error: 'সার্ভারে Supabase কনফিগার করা হয়নি।' },
      { status: 503 }
    );
  }

  const userEmail = auth.user.email;
  if (!userEmail) {
    return NextResponse.json(
      { error: 'এই অ্যাকাউন্টের সাথে কোনো ইমেইল যুক্ত নেই।' },
      { status: 400 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = ChangePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'পাসওয়ার্ডের তথ্য সঠিক নয়।' },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।' },
        { status: 400 }
      );
    }

    // Verify current password against Supabase Auth using an isolated non-persistent client
    const verifier = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data: verifyData, error: verifyErr } = await verifier.auth.signInWithPassword({
      email: userEmail,
      password: currentPassword,
    });

    if (verifyErr || !verifyData?.user || verifyData.user.id !== auth.user.id) {
      return NextResponse.json(
        { error: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।' },
        { status: 401 }
      );
    }

    const updatedMetadata = {
      ...(auth.user.user_metadata || {}),
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
    };

    if (auth.isServiceRole) {
      const { error: updErr } = await auth.dbClient.auth.admin.updateUserById(auth.user.id, {
        password: newPassword,
        user_metadata: updatedMetadata,
      });
      if (updErr) {
        return NextResponse.json(
          { error: 'পাসওয়ার্ড পরিবর্তন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' },
          { status: 400 }
        );
      }
    } else {
      const { error: updErr } = await verifier.auth.updateUser({
        password: newPassword,
        data: {
          must_change_password: false,
          password_changed_at: updatedMetadata.password_changed_at,
        },
      });
      if (updErr) {
        return NextResponse.json(
          { error: 'পাসওয়ার্ড পরিবর্তন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' },
          { status: 400 }
        );
      }
    }

    await recordAuditLog(auth.dbClient, {
      userId: auth.user.id,
      action: 'USER_PASSWORD_CHANGED',
      entityType: 'auth_users',
      entityId: auth.user.id,
      metadata: { role: auth.primaryRole },
    });

    return NextResponse.json(
      { ok: true, message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!' },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'পাসওয়ার্ড পরিবর্তনের সময় সার্ভার ত্রুটি হয়েছে।' },
      { status: 500 }
    );
  }
}
