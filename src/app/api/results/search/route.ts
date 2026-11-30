import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const SearchSchema = z.object({
  sessionId: z.string().uuid(),
  classId: z.string().uuid(),
  examId: z.string().uuid(),
  identifier: z.string().trim().min(1).max(60),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function getPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * GET /api/results/search
 * Returns only public academic sessions, classes, and published exam metadata for search dropdowns.
 * Never returns student records or unpublished exams.
 */
export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`public-result-meta:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const client = getPublicClient();
  if (!client) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  const nowIso = new Date().toISOString();
  const [{ data: sessions }, { data: classes }, { data: exams }] = await Promise.all([
    client.from('academic_sessions').select('id, name, is_current').order('start_date', { ascending: false }),
    client.from('school_classes').select('id, name_bn, name_en, display_order').order('display_order', { ascending: true }),
    client
      .from('exams')
      .select('id, session_id, class_id, name_bn, name_en, exam_type, published_at')
      .eq('status', 'published')
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .order('published_at', { ascending: false }),
  ]);

  return NextResponse.json(
    {
      sessions: sessions || [],
      classes: classes || [],
      exams: exams || [],
    },
    { status: 200 }
  );
}

/**
 * POST /api/results/search
 * Rate-limited verified search for approved & published individual exam result.
 * Requires Session + Class + Exam + (Roll or Permanent Student ID) + Date of Birth
 * to prevent bulk enumeration/scraping of student records.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`public-result-lookup:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অতিরিক্ত অনুসন্ধান অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const client = getPublicClient();
  if (!client) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const parsed = SearchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            'অনুগ্রহ করে শিক্ষাবর্ষ, শ্রেণি, পরীক্ষা, রোল/স্টুডেন্ট আইডি এবং জন্ম তারিখ সঠিকভাবে প্রদান করুন।',
        },
        { status: 400 }
      );
    }

    const { sessionId, classId, examId, identifier, dateOfBirth } = parsed.data;

    const { data, error } = await client.rpc('lookup_published_result', {
      p_session_id: sessionId,
      p_class_id: classId,
      p_exam_id: examId,
      p_identifier: identifier,
      p_date_of_birth: dateOfBirth,
    });

    if (error) {
      return NextResponse.json({ error: 'ফলাফল অনুসন্ধানে সমস্যা হয়েছে।' }, { status: 502 });
    }

    if (!data) {
      return NextResponse.json(
        {
          found: false,
          error:
            'প্রদত্ত তথ্যের সাথে মিলে এমন কোনো প্রকাশিত ফলাফল পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ found: true, result: data }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Result search request failed.' }, { status: 500 });
  }
}
