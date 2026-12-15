import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore cookie clear errors when no session exists
  }

  return NextResponse.json(
    { signedOut: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
