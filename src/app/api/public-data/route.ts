import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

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
  if (!PUBLIC_TABLES.has(table)) {
    return NextResponse.json({ error: 'Invalid public table requested' }, { status: 400 });
  }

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
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }
      return NextResponse.json(
        { error: error.message || `Failed to fetch ${table}` },
        { status: 502 }
      );
    }

    const sanitizedData = Array.isArray(data)
      ? table === 'teachers'
        ? data.map((row: Record<string, any>) => {
            const { phone: _phone, mobile_number: _mobile, ...publicRow } = row;
            return publicRow;
          })
        : data
      : [];

    return NextResponse.json(
      { data: sanitizedData, configured: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected database error' },
      { status: 500 }
    );
  }
}
