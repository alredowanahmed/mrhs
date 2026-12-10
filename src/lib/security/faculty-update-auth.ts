import crypto from 'node:crypto';

export const FACULTY_CONFIG_ROW_ID = '00000000-0000-0000-0000-000000000001';
export const FACULTY_SESSION_TTL_SECONDS = 3600; // 1 hour

const SCRYPT_PREFIX = 'scrypt$';
let ephemeralSigningKey: Buffer | null = null;

function getTokenSigningKey(): Buffer {
  const configured =
    process.env.FACULTY_UPDATE_TOKEN_SECRET?.trim() ||
    process.env.SUPABASE_JWT_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (configured) {
    return crypto.createHash('sha256').update(`mrhs-faculty-update:${configured}`).digest();
  }

  if (!ephemeralSigningKey) {
    ephemeralSigningKey = crypto.randomBytes(32);
  }
  return ephemeralSigningKey;
}

export function hashFacultyPin(pin: string): string {
  const normalized = pin.trim();
  if (normalized.length < 4 || normalized.length > 32) {
    throw new Error('Passcode must be between 4 and 32 characters.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(normalized, salt, 64).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function verifyFacultyPinHash(candidatePin: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith(SCRYPT_PREFIX)) {
    return false;
  }
  const parts = storedHash.slice(SCRYPT_PREFIX.length).split('$');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const candidateBuf = crypto.scryptSync(candidatePin.trim(), salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (candidateBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(candidateBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function verifyPlaintextPinTimingSafe(candidatePin: string, expectedPin: string): boolean {
  const a = crypto.createHash('sha256').update(candidatePin.trim()).digest();
  const b = crypto.createHash('sha256').update(expectedPin.trim()).digest();
  return crypto.timingSafeEqual(a, b);
}

interface FacultyTokenPayload {
  scope: 'faculty-update';
  iat: number;
  exp: number;
  jti: string;
}

export function createFacultySessionToken(ttlSeconds: number = FACULTY_SESSION_TTL_SECONDS): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: FacultyTokenPayload = {
    scope: 'faculty-update',
    iat: nowSec,
    exp: nowSec + ttlSeconds,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSigningKey())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifyFacultySessionToken(token: string | null | undefined): FacultyTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getTokenSigningKey())
      .update(encodedPayload)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as FacultyTokenPayload;
    if (!decoded || decoded.scope !== 'faculty-update') return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof decoded.exp !== 'number' || decoded.exp <= nowSec) return null;

    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function sanitizeSafeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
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
