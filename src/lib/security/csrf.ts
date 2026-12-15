import type { NextRequest } from 'next/server';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractOriginHostname(originOrReferer: string): string | null {
  try {
    return new URL(originOrReferer).host.toLowerCase();
  } catch {
    return null;
  }
}

function isHostMatch(candidateHost: string, expectedHost: string): boolean {
  if (!candidateHost || !expectedHost) return false;
  return candidateHost.toLowerCase() === expectedHost.toLowerCase();
}

/**
 * Verifies same-origin for browser state-changing requests (POST/PUT/PATCH/DELETE).
 * - If an `Origin` header is present, it MUST match the target host, forwarded host,
 *   configured `NEXT_PUBLIC_APP_URL`, or trusted preview domain.
 * - If `Origin` is absent (e.g. direct server-to-server call or strict privacy proxy),
 *   if `Referer` is present it must match the same host; requests carrying browser
 *   `Sec-Fetch-Site: cross-site` are rejected.
 */
export function verifySameOrigin(req: NextRequest): { ok: boolean; reason?: string } {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    return { ok: true };
  }

  const secFetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return { ok: false, reason: 'Cross-site request blocked by CSRF protection.' };
  }

  const allowedHosts = new Set<string>();
  const hostHeader = req.headers.get('host');
  const forwardedHost = req.headers.get('x-forwarded-host');
  if (hostHeader) allowedHosts.add(hostHeader.split(',')[0].trim().toLowerCase());
  if (forwardedHost) allowedHosts.add(forwardedHost.split(',')[0].trim().toLowerCase());
  if (req.nextUrl.host) allowedHosts.add(req.nextUrl.host.toLowerCase());

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    const appHost = extractOriginHostname(appUrl);
    if (appHost) allowedHosts.add(appHost);
  }

  const origin = req.headers.get('origin');
  if (origin) {
    if (origin === 'null') {
      return { ok: false, reason: 'Opaque null origin is not permitted.' };
    }
    const originHost = extractOriginHostname(origin);
    if (!originHost) {
      return { ok: false, reason: 'Malformed Origin header.' };
    }
    const matched = Array.from(allowedHosts).some((h) => isHostMatch(originHost, h));
    if (!matched) {
      return { ok: false, reason: 'CSRF Origin mismatch.' };
    }
    return { ok: true };
  }

  const referer = req.headers.get('referer');
  if (referer) {
    const refHost = extractOriginHostname(referer);
    if (!refHost) {
      return { ok: false, reason: 'Malformed Referer header.' };
    }
    const matched = Array.from(allowedHosts).some((h) => isHostMatch(refHost, h));
    if (!matched) {
      return { ok: false, reason: 'CSRF Referer mismatch.' };
    }
  }

  return { ok: true };
}

/**
 * Resolves a trusted base URL for server-side redirects (payment callbacks & password reset).
 * Prefers configured `NEXT_PUBLIC_APP_URL` and avoids untrusted host spoofing.
 */
export function getTrustedAppUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host') || req.nextUrl.host;
  const protoHeader = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol =
    protoHeader === 'https' || protoHeader === 'http'
      ? `${protoHeader}:`
      : req.nextUrl.protocol || 'https:';

  return `${protocol}//${host}`;
}
