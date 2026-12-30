import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

function createStatelessClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || (!serviceRoleKey && !anonKey) || supabaseUrl.includes('placeholder')) {
    return NextResponse.json(
      {
        configured: false,
        session: null,
        admissionFee: null,
        banglaQrEnabled: false,
        paymentInstructionsBn: null,
        contactPhone: null,
        fees: [],
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const db = createStatelessClient(supabaseUrl, (serviceRoleKey || anonKey)!);

    const [feesRes, classesRes, sessionsRes, settingsRes] = await Promise.all([
      (db.from('fee_structures') as any)
        .select('id, session_id, class_id, fee_type, title_bn, title_en, amount, frequency')
        .eq('is_active', true)
        .order('amount', { ascending: true }),
      (db.from('school_classes') as any)
        .select('id, name_bn, name_en, numeric_level')
        .order('numeric_level', { ascending: true }),
      (db.from('academic_sessions') as any)
        .select('id, name, is_current, status')
        .order('start_date', { ascending: false }),
      (db.from('school_settings') as any)
        .select(
          'admission_fee_enabled, admission_fee_amount, banglaqr_enabled, payment_instructions_bn, contact_phone'
        )
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const classMap = new Map<string, { name_bn: string; name_en: string; numeric_level: number }>();
    for (const c of Array.isArray(classesRes.data) ? classesRes.data : []) {
      classMap.set(c.id, {
        name_bn: c.name_bn,
        name_en: c.name_en,
        numeric_level: Number(c.numeric_level || 99),
      });
    }

    const sessions = Array.isArray(sessionsRes.data) ? sessionsRes.data : [];
    const currentSession = sessions.find((s: any) => s.is_current) || sessions[0] || null;

    const rawFees = Array.isArray(feesRes.data) ? feesRes.data : [];
    const sessionFilteredFees = currentSession
      ? rawFees.filter((f: any) => !f.session_id || f.session_id === currentSession.id)
      : rawFees;
    const activeFees = sessionFilteredFees.length > 0 ? sessionFilteredFees : rawFees;

    const fees = activeFees
      .map((f: any) => {
        const cls = f.class_id ? classMap.get(f.class_id) : null;
        return {
          id: String(f.id),
          fee_type: String(f.fee_type || 'other'),
          title_bn: String(f.title_bn || ''),
          title_en: String(f.title_en || ''),
          amount: Number(f.amount || 0),
          frequency: String(f.frequency || 'one_time'),
          class_id: f.class_id ? String(f.class_id) : null,
          class_name_bn: cls?.name_bn || null,
          class_name_en: cls?.name_en || null,
          class_level: cls?.numeric_level ?? 0,
        };
      })
      .sort((a: any, b: any) => {
        if (a.class_level !== b.class_level) return a.class_level - b.class_level;
        return a.amount - b.amount;
      });

    const settings = settingsRes.data || null;
    const admissionFee =
      settings?.admission_fee_enabled && Number(settings?.admission_fee_amount) > 0
        ? Number(settings.admission_fee_amount)
        : null;

    return NextResponse.json(
      {
        configured: true,
        session: currentSession ? { name: String(currentSession.name || '') } : null,
        admissionFee,
        banglaQrEnabled: Boolean(settings?.banglaqr_enabled),
        paymentInstructionsBn: settings?.payment_instructions_bn || null,
        contactPhone: settings?.contact_phone || null,
        fees,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to load public fee structure') },
      { status: 500 }
    );
  }
}
