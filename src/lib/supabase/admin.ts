import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-ONLY Supabase Admin Client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this file into any 'use client' component or expose service keys to the browser.
 */
export function isSupabaseServiceConfigured(): boolean {
  if (typeof window !== 'undefined') return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      serviceKey &&
      !url.includes('placeholder') &&
      !serviceKey.includes('your-service-role')
  );
}

export function createServiceRoleClient(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error('Security violation: Service role client cannot run in the browser.');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes('placeholder') || serviceKey.includes('your-service-role')) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it to your environment secrets.'
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Returns an authenticated Supabase client using the caller's Bearer JWT token
 * so RLS policies run as the authenticated caller when service role is optional.
 */
export function createUserScopedClient(accessToken: string): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || url.includes('placeholder')) {
    throw new Error('Supabase URL/Anon Key is not configured.');
  }

  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
