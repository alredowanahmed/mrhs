import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';
import { ADMIN_ROLES, type ErpRole } from '@/lib/supabase/server-auth';

export const dynamic = 'force-dynamic';

const LoginSchema = z.object({
  identifier: z.string().trim().min(3, 'ইমেইল বা শিক্ষার্থী আইডি দিন।').max(150),
  password: z.string().min(1, 'পাসওয়ার্ড দিন।').max(200),
  portalType: z.enum(['admin', 'portal']).default('portal'),
});

const ROLE_PRIORITY: ErpRole[] = [
  'super_admin',
  'admin',
  'supervisor',
  'editor',
  'teacher',
  'guardian',
  'student',
];

function resolveLoginEmail(rawIdentifier: string): string {
  const trimmed = rawIdentifier.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  if (/^MRHS-\d{4}-\d+$/i.test(trimmed)) {
    return `${trimmed.toLowerCase()}@student.mrhs.edu.bd`;
  }
  return trimmed;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = await checkDistributedRateLimit(`auth-login-ip:${ip}`, 15, 5 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `অনেকবার ভুল লগইন চেষ্টা হয়েছে। অনুগ্রহ করে ${ipLimit.retryAfterSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'সঠিক ইমেইল ও পাসওয়ার্ড প্রদান করুন।' },
        { status: 400 }
      );
    }

    const resolvedEmail = resolveLoginEmail(parsed.data.identifier);
    if (!resolvedEmail.includes('@')) {
      return NextResponse.json(
        { error: 'সঠিক ইমেইল ঠিকানা বা শিক্ষার্থী আইডি (যেমন: MRHS-2026-1001) দিন।' },
        { status: 400 }
      );
    }

    const accountLimit = await checkDistributedRateLimit(
      `auth-login-id:${resolvedEmail}`,
      8,
      10 * 60_000
    );
    if (!accountLimit.allowed) {
      return NextResponse.json(
        {
          error: `এই অ্যাকাউন্টের জন্য সাময়িকভাবে লগইন সীমিত করা হয়েছে। ${accountLimit.retryAfterSeconds} সেকেন্ড পর চেষ্টা করুন।`,
        },
        { status: 429, headers: { 'Retry-After': String(accountLimit.retryAfterSeconds) } }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: parsed.data.password,
    });

    if (error || !data?.user || !data?.session) {
      return NextResponse.json(
        { error: 'ইমেইল / শিক্ষার্থী আইডি অথবা পাসওয়ার্ড সঠিক নয়।' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const roleClient = isSupabaseServiceConfigured() ? createServiceRoleClient() : supabase;
    const { data: roleRows } = await (roleClient.from('user_roles') as any)
      .select('role')
      .eq('user_id', data.user.id);

    const roleSet = new Set<ErpRole>();
    if (Array.isArray(roleRows)) {
      for (const row of roleRows) {
        if (row?.role && ROLE_PRIORITY.includes(row.role as ErpRole)) {
          roleSet.add(row.role as ErpRole);
        }
      }
    }
    const metaRole = data.user.app_metadata?.role as ErpRole | undefined;
    if (metaRole && ROLE_PRIORITY.includes(metaRole)) {
      roleSet.add(metaRole);
    }

    const roles = ROLE_PRIORITY.filter((r) => roleSet.has(r));
    const primaryRole = roles[0] || null;

    if (!primaryRole) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: 'আপনার অ্যাকাউন্টে কোনো সক্রিয় প্রাতিষ্ঠানিক ভূমিকা (Role) বরাদ্দ নেই।' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (
      parsed.data.portalType === 'admin' &&
      !roles.some((r) => ADMIN_ROLES.includes(r))
    ) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: 'এই অ্যাকাউন্টে অ্যাডমিন বা সুপারভাইজার অনুমতি নির্ধারিত নেই।' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        user: { id: data.user.id, email: data.user.email },
        role: primaryRole,
        roles,
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'লগইন প্রক্রিয়া সম্পন্ন করা সম্ভব হয়নি।') },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
