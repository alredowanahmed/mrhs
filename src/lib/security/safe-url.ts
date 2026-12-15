/**
 * Central URL & Error sanitization helpers to prevent XSS (`javascript:`, `data:text/html`)
 * and prevent leaking internal stack traces / SQL error details in production responses.
 */

export function sanitizeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Allow safe app-relative paths (e.g. /assets/logo.png) but block protocol-relative //evil.com
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Strictly permit safe raster data URIs only (never data:image/svg+xml or data:text/html)
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  return sanitizeHttpUrl(trimmed);
}

export function safeErrorMessage(err: unknown, fallback: string): string {
  if (process.env.NODE_ENV !== 'production' && err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
