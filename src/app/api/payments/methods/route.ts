import { NextResponse } from 'next/server';
import { isBkashTokenizedConfigured, isSslcommerzConfigured } from '@/lib/erp/bkash';
import { isSmsWebhookConfigured } from '@/lib/erp/mfs-sms';
import { createClient } from '@supabase/supabase-js';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * Returns non-sensitive boolean capability flags indicating which payment engines
 * are currently enabled. Never exposes credentials, secrets, or raw EMV strings.
 */
export async function GET() {
  let banglaqrEnabled = false;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const db = isSupabaseServiceConfigured()
      ? createServiceRoleClient()
      : url && anonKey && !url.includes('placeholder')
        ? createClient(url, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          })
        : null;
    if (db) {
      const { data } = await (db.from('school_settings') as any)
        .select('banglaqr_enabled, banglaqr_payload, banglaqr_image_url')
        .limit(1)
        .maybeSingle();
      banglaqrEnabled = Boolean(
        data?.banglaqr_enabled && (data?.banglaqr_payload || data?.banglaqr_image_url)
      );
    }
  } catch {
    // Gracefully stay false before migration 024 is applied
  }

  return NextResponse.json(
    {
      bkashTokenized: isBkashTokenizedConfigured(),
      bkashSandbox: process.env.BKASH_IS_SANDBOX !== 'false',
      sslcommerz: isSslcommerzConfigured(),
      sslcommerzSandbox: process.env.SSLCZ_IS_SANDBOX !== 'false',
      smsAutoVerify: isSmsWebhookConfigured(),
      banglaqrEnabled,
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
