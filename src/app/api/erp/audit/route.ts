import { NextRequest, NextResponse } from 'next/server';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const limitParam = Number(req.nextUrl.searchParams.get('limit') || 100);
  const limit = Number.isFinite(limitParam) ? Math.min(250, Math.max(10, limitParam)) : 100;

  const { data, error } = await (auth.dbClient.from('audit_logs') as any)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json(
      { error: safeErrorMessage(error, 'Failed to load audit logs.') },
      { status: 500 }
    );
  }

  return NextResponse.json({ logs: data || [] }, { status: 200 });
}
