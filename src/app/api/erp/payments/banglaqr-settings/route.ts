import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';
import { normalizeBanglaQrPayload, validateEmvBanglaQrPayload } from '@/lib/erp/banglaqr';
import { safeErrorMessage, sanitizeHttpUrl } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const BanglaQrSettingsSchema = z.object({
  banglaqr_enabled: z.boolean(),
  banglaqr_merchant_name: z.string().trim().max(150).optional().nullable(),
  banglaqr_bank_name: z.string().trim().max(120).optional().nullable(),
  banglaqr_payload: z.string().trim().max(1000).optional().nullable(),
  banglaqr_image_url: z.string().trim().max(500).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const db = auth.dbClient;
    const { data, error } = await (db.from('school_settings') as any)
      .select('id, banglaqr_enabled, banglaqr_merchant_name, banglaqr_bank_name, banglaqr_payload, banglaqr_image_url')
      .limit(1)
      .maybeSingle();

    if (error) {
      if (error.code === '42703' || error.code === 'PGRST204') {
        return NextResponse.json(
          {
            migrationReady: false,
            settings: {
              banglaqr_enabled: false,
              banglaqr_merchant_name: '',
              banglaqr_bank_name: '',
              banglaqr_payload: '',
              banglaqr_image_url: '',
            },
          },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, 'Failed to load BanglaQR settings.') },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        migrationReady: true,
        settings: data || {
          banglaqr_enabled: false,
          banglaqr_merchant_name: '',
          banglaqr_bank_name: '',
          banglaqr_payload: '',
          banglaqr_image_url: '',
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to load BanglaQR settings.') },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = BanglaQrSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid BanglaQR settings.' },
        { status: 400 }
      );
    }

    const cleanPayload = normalizeBanglaQrPayload(parsed.data.banglaqr_payload);
    if (cleanPayload) {
      const check = validateEmvBanglaQrPayload(cleanPayload);
      if (!check.valid) {
        return NextResponse.json({ error: check.reason || 'Invalid EMVCo BanglaQR string.' }, { status: 400 });
      }
    }

    const rawImage = parsed.data.banglaqr_image_url?.trim() || '';
    const safeImageUrl = rawImage ? sanitizeHttpUrl(rawImage) : null;
    if (rawImage && !safeImageUrl) {
      return NextResponse.json(
        { error: 'সঠিক https:// QR ছবির লিংক দিন।' },
        { status: 400 }
      );
    }

    if (parsed.data.banglaqr_enabled && !cleanPayload && !safeImageUrl) {
      return NextResponse.json(
        { error: 'BanglaQR চালু করতে EMVCo QR স্ট্রিং অথবা ব্যাংকের QR ছবির লিংক দিন।' },
        { status: 400 }
      );
    }

    const db = auth.dbClient;
    const { data: existing, error: findErr } = await (db.from('school_settings') as any)
      .select('id')
      .limit(1)
      .maybeSingle();

    if (findErr || !existing?.id) {
      return NextResponse.json({ error: 'school_settings row not found.' }, { status: 404 });
    }

    const { data: updated, error: updErr } = await (db.from('school_settings') as any)
      .update({
        banglaqr_enabled: parsed.data.banglaqr_enabled,
        banglaqr_merchant_name: parsed.data.banglaqr_merchant_name?.trim() || null,
        banglaqr_bank_name: parsed.data.banglaqr_bank_name?.trim() || null,
        banglaqr_payload: cleanPayload || null,
        banglaqr_image_url: safeImageUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('id, banglaqr_enabled, banglaqr_merchant_name, banglaqr_bank_name, banglaqr_payload, banglaqr_image_url')
      .single();

    if (updErr) {
      if (updErr.code === '42703' || updErr.code === 'PGRST204') {
        return NextResponse.json(
          { error: 'প্রথমে Supabase SQL Editor-এ 024_banglaqr_payment_option.sql রান করুন।' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(updErr, 'Failed to save BanglaQR settings.') },
        { status: 500 }
      );
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'UPDATE_BANGLAQR_SETTINGS',
      entityType: 'school_settings',
      entityId: existing.id,
      metadata: {
        banglaqr_enabled: parsed.data.banglaqr_enabled,
        banglaqr_bank_name: parsed.data.banglaqr_bank_name || null,
        has_emv_payload: Boolean(cleanPayload),
        has_image_url: Boolean(safeImageUrl),
      },
    });

    return NextResponse.json({ ok: true, settings: updated }, { status: 200 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to save BanglaQR settings.') },
      { status: 500 }
    );
  }
}
