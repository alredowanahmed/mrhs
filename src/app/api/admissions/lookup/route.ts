import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

/**
 * Safe public admission tracking lookup.
 * Requires matching Application Number AND Guardian Phone or Birth Registration No.
 * Never returns full applicant lists or private NID/address PII publicly.
 */
export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = await checkDistributedRateLimit(`admission-lookup:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many lookup requests. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const appNo = (req.nextUrl.searchParams.get('appNo') || '').trim().toUpperCase();
  const verify = (req.nextUrl.searchParams.get('verify') || '').replace(/[\s-]+/g, '');

  if (!appNo || !verify) {
    return NextResponse.json(
      { error: 'Both application number and guardian phone or birth registration number are required.' },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  try {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await client.rpc('lookup_admission_status', {
      p_application_no: appNo,
      p_phone_or_birth_reg: verify,
    });

    if (error) {
      return NextResponse.json({ error: safeErrorMessage(error, 'Lookup failed') }, { status: 502 });
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      return NextResponse.json({ found: false, data: null }, { status: 404 });
    }

    return NextResponse.json({ found: true, data: row }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: safeErrorMessage(err, 'Lookup failed') }, { status: 500 });
  }
}
