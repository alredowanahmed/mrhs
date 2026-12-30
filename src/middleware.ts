import { NextRequest, NextResponse } from 'next/server';
import { verifySameOrigin } from '@/lib/security/csrf';

const WEBHOOK_BYPASS_PATHS = new Set(['/api/payments/ipn', '/api/payments/sms-webhook']);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/') && !WEBHOOK_BYPASS_PATHS.has(pathname)) {
    const csrfCheck = verifySameOrigin(req);
    if (!csrfCheck.ok) {
      return NextResponse.json(
        { error: csrfCheck.reason || 'Forbidden: Invalid request origin.' },
        { status: 403 }
      );
    }
  }

  const res = NextResponse.next();
  res.headers.set('X-Content-Type-Options', 'nosniff');
  return res;
}

export const config = {
  matcher: ['/api/:path*'],
};
