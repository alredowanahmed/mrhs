import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { ADMIN_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import { createServiceRoleClient, isSupabaseServiceConfigured } from '@/lib/supabase/admin';
import { buildDynamicBanglaQrPayload } from '@/lib/erp/banglaqr';
import { sanitizeHttpUrl, safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

/**
 * Generates an authoritative Dynamic BanglaQR image (data URL) locked to the exact
 * remaining due amount of the specified fee invoice. Never trusts a client amount.
 */
export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  const invoiceId = req.nextUrl.searchParams.get('invoiceId')?.trim() || '';
  if (!/^[0-9a-f-]{36}$/i.test(invoiceId)) {
    return NextResponse.json({ error: 'Valid invoiceId is required.' }, { status: 400 });
  }

  try {
    const userDb = auth.dbClient;
    const svcDb = isSupabaseServiceConfigured() ? createServiceRoleClient() : userDb;

    const { data: invoice, error: invErr } = await (userDb.from('fee_invoices') as any)
      .select('id, invoice_no, amount, paid_amount, student_id, status, student:students(user_id)')
      .eq('id', invoiceId)
      .maybeSingle();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'চালানটি খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    if (!isAdmin) {
      let allowed = invoice.student?.user_id === auth.user.id;
      if (!allowed && invoice.student_id) {
        const { data: g1 } = await (svcDb.from('student_guardians') as any)
          .select('id')
          .eq('student_id', invoice.student_id)
          .eq('guardian_user_id', auth.user.id)
          .limit(1)
          .maybeSingle();
        if (g1?.id) {
          allowed = true;
        } else {
          const { data: gp } = await (svcDb.from('guardians') as any)
            .select('id')
            .eq('user_id', auth.user.id)
            .limit(1)
            .maybeSingle();
          if (gp?.id) {
            const { data: g2 } = await (svcDb.from('student_guardians') as any)
              .select('id')
              .eq('student_id', invoice.student_id)
              .eq('guardian_id', gp.id)
              .limit(1)
              .maybeSingle();
            if (g2?.id) allowed = true;
          }
        }
      }
      if (!allowed) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const dueAmount =
      Math.round(Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0)) * 100) / 100;

    const { data: settings } = await (svcDb.from('school_settings') as any)
      .select('banglaqr_enabled, banglaqr_merchant_name, banglaqr_bank_name, banglaqr_payload, banglaqr_image_url')
      .limit(1)
      .maybeSingle();

    if (!settings?.banglaqr_enabled) {
      return NextResponse.json({ enabled: false }, { status: 200 });
    }

    const dynamicPayload = settings.banglaqr_payload
      ? buildDynamicBanglaQrPayload(settings.banglaqr_payload, dueAmount, invoice.invoice_no)
      : null;

    let qrDataUrl: string | null = null;
    if (dynamicPayload) {
      qrDataUrl = await QRCode.toDataURL(dynamicPayload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 320,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
    }

    return NextResponse.json(
      {
        enabled: true,
        isDynamic: Boolean(dynamicPayload),
        amount: dueAmount,
        invoiceNo: invoice.invoice_no,
        merchantName: settings.banglaqr_merchant_name || 'Madanpur Rahmania High School',
        bankName: settings.banglaqr_bank_name || null,
        qrDataUrl,
        staticImageUrl: sanitizeHttpUrl(settings.banglaqr_image_url || null),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'BanglaQR তৈরি করা যায়নি।') },
      { status: 500 }
    );
  }
}
