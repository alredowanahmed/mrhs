/**
 * Official bKash Tokenized Checkout v1.2.0-beta Server Client
 * All credentials remain strictly server-side in process.env.
 * Parents enter phone, real OTP, and PIN exclusively on bKash's hosted checkout page.
 */

export interface BkashConfig {
  baseUrl: string;
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  isSandbox: boolean;
}

export function getBkashConfig(): BkashConfig | null {
  const appKey = process.env.BKASH_APP_KEY?.trim();
  const appSecret = process.env.BKASH_APP_SECRET?.trim();
  const username = process.env.BKASH_USERNAME?.trim();
  const password = process.env.BKASH_PASSWORD?.trim();
  if (!appKey || !appSecret || !username || !password) return null;

  const isSandbox = process.env.BKASH_IS_SANDBOX !== 'false';
  const baseUrl = isSandbox
    ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized'
    : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized';

  return { baseUrl, appKey, appSecret, username, password, isSandbox };
}

export function isBkashTokenizedConfigured(): boolean {
  return getBkashConfig() !== null;
}

export function isSslcommerzConfigured(): boolean {
  return Boolean(process.env.SSLCZ_STORE_ID?.trim() && process.env.SSLCZ_STORE_PASSWORD?.trim());
}

export async function bkashGrantToken(cfg: BkashConfig): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: cfg.username,
      password: cfg.password,
    },
    body: JSON.stringify({
      app_key: cfg.appKey,
      app_secret: cfg.appSecret,
    }),
    cache: 'no-store',
  });

  const data = await res.json();
  if (!res.ok || !data?.id_token) {
    throw new Error(data?.statusMessage || 'Failed to obtain bKash auth token.');
  }
  return String(data.id_token);
}

export async function bkashCreatePayment(
  cfg: BkashConfig,
  idToken: string,
  params: {
    amount: number;
    merchantInvoiceNumber: string;
    callbackURL: string;
    payerReference: string;
  }
): Promise<{ paymentID: string; bkashURL: string; raw: Record<string, unknown> }> {
  const res = await fetch(`${cfg.baseUrl}/checkout/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      authorization: idToken,
      'x-app-key': cfg.appKey,
    },
    body: JSON.stringify({
      mode: '0011',
      payerReference: params.payerReference.slice(0, 40) || 'MRHS',
      callbackURL: params.callbackURL,
      amount: params.amount.toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: params.merchantInvoiceNumber.slice(0, 50),
    }),
    cache: 'no-store',
  });

  const data = await res.json();
  if (!res.ok || !data?.paymentID || !data?.bkashURL) {
    throw new Error(data?.statusMessage || 'bKash rejected payment session creation.');
  }

  // Ensure redirect target strictly uses HTTPS on bKash domains
  const parsedUrl = new URL(String(data.bkashURL));
  const allowedHost =
    parsedUrl.protocol === 'https:' &&
    (parsedUrl.hostname.endsWith('.bka.sh') || parsedUrl.hostname.endsWith('.bkash.com'));
  if (!allowedHost) {
    throw new Error('Unexpected bKash checkout redirect host.');
  }

  return {
    paymentID: String(data.paymentID),
    bkashURL: parsedUrl.toString(),
    raw: data as Record<string, unknown>,
  };
}

export async function bkashExecutePayment(
  cfg: BkashConfig,
  idToken: string,
  paymentID: string
): Promise<Record<string, any>> {
  const res = await fetch(`${cfg.baseUrl}/checkout/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      authorization: idToken,
      'x-app-key': cfg.appKey,
    },
    body: JSON.stringify({ paymentID }),
    cache: 'no-store',
  });

  const data = await res.json();
  return data && typeof data === 'object' ? (data as Record<string, any>) : {};
}

export async function bkashQueryPayment(
  cfg: BkashConfig,
  idToken: string,
  paymentID: string
): Promise<Record<string, any>> {
  const res = await fetch(`${cfg.baseUrl}/checkout/payment/status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      authorization: idToken,
      'x-app-key': cfg.appKey,
    },
    body: JSON.stringify({ paymentID }),
    cache: 'no-store',
  });

  const data = await res.json();
  return data && typeof data === 'object' ? (data as Record<string, any>) : {};
}
