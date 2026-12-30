import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import {
  normalizeMfsPhone,
  normalizeTrxId,
  parseMfsSms,
  tryMatchIncomingSms,
  verifySmsWebhookSecret,
  type MfsSmsProvider,
} from '@/lib/erp/mfs-sms';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

async function readIncomingPayload(req: NextRequest): Promise<Record<string, unknown>> {
  const contentType = (req.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const json = await req.json();
    return json && typeof json === 'object' ? (json as Record<string, unknown>) : {};
  }
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const out: Record<string, unknown> = {};
    form.forEach((v, k) => {
      if (typeof v === 'string') out[k] = v;
    });
    return out;
  }
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
  } catch {
    // Plain-text SMS body fallback
  }
  return { message: text };
}

/**
 * Authenticated Android SMS Forwarder webhook for direct bKash / Nagad / Upay / Rocket
 * payment auto-verification. Requires server-only SMS_WEBHOOK_SECRET via
 * `x-webhook-secret` header or `Authorization: Bearer <secret>`.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`sms-webhook:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many webhook requests.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const secretCheck = verifySmsWebhookSecret(req);
  if (!secretCheck.ok) {
    if (secretCheck.reason === 'not_configured') {
      return NextResponse.json(
        { error: 'SMS_WEBHOOK_SECRET is not configured on the server.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Unauthorized webhook request.' }, { status: 401 });
  }

  if (!isSupabaseServiceConfigured()) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server.' },
      { status: 503 }
    );
  }

  try {
    const payload = await readIncomingPayload(req);

    // Accept common SMS forwarder field names (SMS Forwarder, Tasker, MacroDroid, custom apps)
    const rawMessage = String(
      payload.message ?? payload.text ?? payload.body ?? payload.sms ?? payload.content ?? ''
    )
      .trim()
      .slice(0, 2000);

    const smsSender = String(payload.sender ?? payload.from ?? payload.address ?? '')
      .trim()
      .slice(0, 80);

    const hintProvider = String(payload.provider ?? payload.gateway ?? '').trim().toLowerCase();

    if (!rawMessage) {
      return NextResponse.json({ error: 'Missing SMS message text.' }, { status: 400 });
    }

    const parsed = parseMfsSms(rawMessage, smsSender || null, hintProvider || null);

    // Allow optional pre-parsed structured fields only when consistent
    const structuredTrx = normalizeTrxId(
      typeof payload.trxId === 'string'
        ? payload.trxId
        : typeof payload.trx_id === 'string'
          ? payload.trx_id
          : null
    );
    const structuredAmountRaw = Number(payload.amount);
    const structuredAmount =
      Number.isFinite(structuredAmountRaw) && structuredAmountRaw > 0 && structuredAmountRaw <= 5_000_000
        ? Math.round(structuredAmountRaw * 100) / 100
        : null;
    const structuredPhone = normalizeMfsPhone(
      typeof payload.senderPhone === 'string'
        ? payload.senderPhone
        : typeof payload.sender_phone === 'string'
          ? payload.sender_phone
          : null
    );

    const provider: MfsSmsProvider =
      parsed.provider !== 'unknown'
        ? parsed.provider
        : hintProvider === 'bkash' || hintProvider === 'nagad' || hintProvider === 'upay' || hintProvider === 'rocket'
          ? hintProvider
          : 'unknown';
    const trxId = parsed.trxId || structuredTrx;
    const amount = parsed.amount ?? structuredAmount;
    const senderPhone = parsed.senderPhone || structuredPhone;

    const db = createServiceRoleClient();

    // Non-MFS or non-incoming SMS (e.g. OTP, promo, outgoing alert) — safely ignore without storing sensitive OTPs
    if (provider === 'unknown' || !trxId || !(amount && amount > 0)) {
      return NextResponse.json(
        { ok: true, status: 'ignored', reason: 'not_an_incoming_mfs_payment_sms' },
        { status: 200 }
      );
    }

    // Deduplicate replay of the same provider + TrxID
    const { data: existing } = await (db.from('incoming_mfs_sms') as any)
      .select('id, match_status')
      .eq('provider', provider)
      .ilike('trx_id', trxId)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      return NextResponse.json(
        { ok: true, status: 'duplicate', id: existing.id, matchStatus: existing.match_status },
        { status: 200 }
      );
    }

    const { data: inserted, error: insertErr } = await (db.from('incoming_mfs_sms') as any)
      .insert({
        provider,
        sms_sender: smsSender || null,
        trx_id: trxId,
        amount,
        sender_phone: senderPhone || null,
        raw_message: rawMessage,
        match_status: 'unmatched',
        source_ip: ip,
        metadata: {
          parsed_by: parsed.trxId ? 'sms_regex' : 'structured_fields',
        },
      })
      .select('*')
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        return NextResponse.json({ ok: true, status: 'duplicate' }, { status: 200 });
      }
      return NextResponse.json(
        { error: safeErrorMessage(insertErr, 'Failed to store SMS log.') },
        { status: 500 }
      );
    }

    const match = await tryMatchIncomingSms(db, inserted);

    return NextResponse.json(
      {
        ok: true,
        status: match.matchStatus,
        matched: match.matched,
        provider,
        trxId,
        amount,
        receiptNo: match.receiptNo || null,
        referenceCode: match.referenceCode || null,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'SMS webhook processing failed.') },
      { status: 500 }
    );
  }
}
