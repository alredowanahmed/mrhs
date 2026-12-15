import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const PUBLIC_TABLES = new Set([
  'teachers',
  'notices',
  'gallery_media',
  'public_downloads',
  'news_articles',
  'events',
  'school_settings',
]);

export async function GET(req: NextRequest) {
  const table = req.nextUrl.searchParams.get('table') || '';
  const bypassCache = req.nextUrl.searchParams.get('fresh') === '1';
  if (!PUBLIC_TABLES.has(table)) {
    return NextResponse.json({ error: 'Invalid public table requested' }, { status: 400 });
  }

  const cacheHeaders = bypassCache
    ? { 'Cache-Control': 'no-store' }
    : { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return NextResponse.json({ data: [], configured: false }, { status: 200 });
  }

  try {
    const client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    let query = (client.from(table) as any).select('*');

    if (table === 'teachers') {
      query = query
        .eq('is_active', true)
        .or('is_published.eq.true,is_published.is.null')
        .order('display_order', { ascending: true })
        .order('serial_number', { ascending: true });
    } else if (table === 'notices') {
      query = query
        .eq('status', 'published')
        .order('is_pinned', { ascending: false })
        .order('published_at', { ascending: false });
    } else if (table === 'gallery_media') {
      query = query
        .eq('is_published', true)
        .eq('approval_status', 'approved')
        .order('is_hero', { ascending: false })
        .order('uploaded_at', { ascending: false });
    } else if (table === 'public_downloads') {
      query = query.order('created_at', { ascending: false });
    } else if (table === 'news_articles') {
      query = query.eq('status', 'published').order('published_at', { ascending: false });
    } else if (table === 'events') {
      query = query.order('start_date', { ascending: true });
    } else if (table === 'school_settings') {
      query = query.order('updated_at', { ascending: false }).limit(1);
    }

    const { data, error } = await query;

    if (error) {
      const isMissingSettings =
        table === 'school_settings' &&
        (error.code === '42P01' ||
          error.code === 'PGRST205' ||
          error.message?.includes('school_settings'));
      if (isMissingSettings) {
        return NextResponse.json(
          { data: [], configured: true },
          { status: 200, headers: cacheHeaders }
        );
      }
      return NextResponse.json(
        { error: safeErrorMessage(error, `Failed to fetch ${table}`) },
        { status: 502 }
      );
    }

    let assignedMap = new Map<
      string,
      Array<{
        class_name_bn: string;
        class_name_en: string;
        section_name_bn?: string | null;
        subject_name_bn?: string | null;
        subject_name_en?: string | null;
      }>
    >();

    if (table === 'teachers' && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const serviceClient = createClient<Database>(
          supabaseUrl,
          process.env.SUPABASE_SERVICE_ROLE_KEY,
          {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          }
        );

        const [sesRes, assignRes, clsRes, secRes, subRes] = await Promise.all([
          (serviceClient.from('academic_sessions') as any)
            .select('id, is_current')
            .order('start_date', { ascending: false }),
          (serviceClient.from('teacher_assignments') as any)
            .select('teacher_id, session_id, class_id, section_id, subject_id'),
          (serviceClient.from('school_classes') as any)
            .select('id, name_bn, name_en'),
          (serviceClient.from('class_sections') as any)
            .select('id, name_bn'),
          (serviceClient.from('subjects') as any)
            .select('id, name_bn, name_en'),
        ]);

        const currentSes =
          (sesRes.data || []).find((s: any) => s.is_current)?.id ||
          (sesRes.data || [])[0]?.id ||
          null;

        const clsMap = new Map<string, any>((clsRes.data || []).map((c: any) => [c.id, c]));
        const secMap = new Map<string, any>((secRes.data || []).map((s: any) => [s.id, s]));
        const subMap = new Map<string, any>((subRes.data || []).map((s: any) => [s.id, s]));

        for (const row of assignRes.data || []) {
          if (currentSes && row.session_id && row.session_id !== currentSes) continue;
          const cls = clsMap.get(row.class_id);
          if (!cls) continue;
          const sec = row.section_id ? secMap.get(row.section_id) : null;
          const sub = row.subject_id ? subMap.get(row.subject_id) : null;
          const list = assignedMap.get(row.teacher_id) || [];
          const duplicate = list.some(
            (item) =>
              item.class_name_bn === cls.name_bn &&
              (item.section_name_bn || null) === (sec?.name_bn || null) &&
              (item.subject_name_bn || null) === (sub?.name_bn || null)
          );
          if (!duplicate) {
            list.push({
              class_name_bn: cls.name_bn,
              class_name_en: cls.name_en || cls.name_bn,
              section_name_bn: sec?.name_bn || null,
              subject_name_bn: sub?.name_bn || null,
              subject_name_en: sub?.name_en || null,
            });
          }
          assignedMap.set(row.teacher_id, list);
        }
      } catch {
        assignedMap = new Map();
      }
    }

    const sanitizedData = Array.isArray(data)
      ? table === 'teachers'
        ? data.map((row: Record<string, any>) => {
            const {
              phone: _phone,
              mobile_number: _mobile,
              user_id: _userId,
              ...publicRow
            } = row;
            const assigned = assignedMap.get(row.id) || [];
            return {
              ...publicRow,
              ...(assigned.length > 0 ? { assigned_classes: assigned } : {}),
            };
          })
        : data
      : [];

    return NextResponse.json(
      { data: sanitizedData, configured: true },
      { status: 200, headers: cacheHeaders }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Unexpected database error') },
      { status: 500 }
    );
  }
}
