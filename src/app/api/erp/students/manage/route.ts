import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const STUDENT_STATUSES = [
  'active',
  'inactive',
  'promoted',
  'graduated',
  'transferred',
  'suspended',
] as const;

const CreateStudentSchema = z.object({
  full_name_bn: z.string().trim().min(2, 'শিক্ষার্থীর বাংলা নাম আবশ্যক').max(150),
  full_name_en: z.string().trim().max(150).optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).default('male'),
  date_of_birth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'সঠিক জন্ম তারিখ দিন (YYYY-MM-DD)'),
  birth_registration_no: z.string().trim().max(50).optional().or(z.literal('')),
  blood_group: z.string().trim().max(10).optional().or(z.literal('')),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
  email: z.string().trim().email('সঠিক ইমেইল দিন').optional().or(z.literal('')),
  present_address: z.string().trim().max(300).optional().or(z.literal('')),
  session_id: z.string().uuid('সঠিক শিক্ষাবর্ষ নির্বাচন করুন'),
  class_id: z.string().uuid('সঠিক শ্রেণি নির্বাচন করুন'),
  section_id: z.string().uuid().nullable().optional().or(z.literal('')),
  stream: z
    .enum(['General', 'Science', 'Business Studies', 'Humanities'])
    .default('General'),
  roll_number: z.coerce.number().int().min(1).max(9999),
  guardian_name_bn: z.string().trim().max(150).optional().or(z.literal('')),
  guardian_phone: z.string().trim().max(25).optional().or(z.literal('')),
  guardian_relation: z
    .enum(['father', 'mother', 'legal_guardian'])
    .default('father'),
});

const UpdateStudentSchema = z.object({
  id: z.string().uuid(),
  full_name_bn: z.string().trim().min(2, 'শিক্ষার্থীর বাংলা নাম আবশ্যক').max(150),
  full_name_en: z.string().trim().max(150).optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).default('male'),
  date_of_birth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'সঠিক জন্ম তারিখ দিন (YYYY-MM-DD)'),
  birth_registration_no: z.string().trim().max(50).optional().or(z.literal('')),
  blood_group: z.string().trim().max(10).optional().or(z.literal('')),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
  email: z.string().trim().email('সঠিক ইমেইল দিন').optional().or(z.literal('')),
  present_address: z.string().trim().max(300).optional().or(z.literal('')),
  status: z.enum(STUDENT_STATUSES).default('active'),
  current_class_id: z.string().uuid().nullable().optional().or(z.literal('')),
  current_section_id: z.string().uuid().nullable().optional().or(z.literal('')),
  enrollment_id: z.string().uuid().nullable().optional().or(z.literal('')),
  roll_number: z.coerce.number().int().min(1).max(9999).optional(),
  stream: z
    .enum(['General', 'Science', 'Business Studies', 'Humanities'])
    .optional(),
});

function isUniqueConstraintError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes('unique') || lower.includes('duplicate');
}

/**
 * Staff SIS endpoint (Admins + Teachers):
 * GET   - Fetch student directory & related lookup tables
 * POST  - Register a new student with permanent Student ID (MRHS-YYYY-XXXX)
 * PATCH - Update student profile, class/section, roll & status
 */
export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const db = auth.dbClient as any;
    const [stRes, sesRes, clsRes, secRes, enrRes, grdRes, docRes] = await Promise.all([
      db.from('students').select('*').order('created_at', { ascending: false }),
      db.from('academic_sessions').select('*').order('start_date', { ascending: false }),
      db.from('school_classes').select('*').order('display_order', { ascending: true }),
      db.from('class_sections').select('*').order('name_en', { ascending: true }),
      db.from('student_enrollments').select('*').order('created_at', { ascending: false }),
      db.from('student_guardians').select('*'),
      db.from('student_documents').select('*').order('created_at', { ascending: false }),
    ]);

    const firstErr =
      stRes.error ||
      sesRes.error ||
      clsRes.error ||
      secRes.error ||
      enrRes.error ||
      grdRes.error ||
      docRes.error;

    if (firstErr) {
      return NextResponse.json({ error: firstErr.message || 'Database read failed.' }, { status: 500 });
    }

    return NextResponse.json(
      {
        students: stRes.data || [],
        sessions: sesRes.data || [],
        classes: clsRes.data || [],
        sections: secRes.data || [],
        enrollments: enrRes.data || [],
        guardians: grdRes.data || [],
        documents: docRes.data || [],
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load student directory.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = CreateStudentSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid student registration data.';
      return NextResponse.json(
        { error: firstIssue, details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient as any;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));

    const { data: ses } = await db
      .from('academic_sessions')
      .select('id, name')
      .eq('id', input.session_id)
      .maybeSingle();

    if (!ses) {
      return NextResponse.json({ error: 'নির্বাচিত শিক্ষাবর্ষ পাওয়া যায়নি।' }, { status: 404 });
    }

    const { data: cls } = await db
      .from('school_classes')
      .select('id')
      .eq('id', input.class_id)
      .maybeSingle();

    if (!cls) {
      return NextResponse.json({ error: 'নির্বাচিত শ্রেণি পাওয়া যায়নি।' }, { status: 404 });
    }

    const sectionId = input.section_id || null;
    if (sectionId) {
      const { data: sec } = await db
        .from('class_sections')
        .select('id, class_id')
        .eq('id', sectionId)
        .maybeSingle();
      if (!sec || sec.class_id !== input.class_id) {
        return NextResponse.json(
          { error: 'নির্বাচিত শাখা উক্ত শ্রেণির সাথে মেলে না।' },
          { status: 400 }
        );
      }
    }

    const yearNum = Number(String(ses.name || '').match(/\d{4}/)?.[0]) || new Date().getFullYear();

    let studentCode = '';
    try {
      const { data: rpcCode } = await db.rpc('generate_student_code', { p_year: yearNum });
      if (typeof rpcCode === 'string' && rpcCode.startsWith('MRHS-')) {
        studentCode = rpcCode;
      }
    } catch {
      // Fallback if sequence RPC is not applied
    }

    if (!studentCode) {
      const { data: latestStudents } = await db
        .from('students')
        .select('student_code')
        .ilike('student_code', `MRHS-${yearNum}-%`)
        .order('student_code', { ascending: false })
        .limit(1);
      const lastNum = Number(String(latestStudents?.[0]?.student_code || '').split('-')[2]) || 1000;
      studentCode = `MRHS-${yearNum}-${String(lastNum + 1).padStart(4, '0')}`;
    }

    const { data: created, error: stErr } = await db
      .from('students')
      .insert({
        student_code: studentCode,
        full_name_bn: input.full_name_bn,
        full_name_en: input.full_name_en || input.full_name_bn,
        gender: input.gender,
        date_of_birth: input.date_of_birth,
        birth_registration_no: input.birth_registration_no || null,
        blood_group: input.blood_group || null,
        phone: input.phone || input.guardian_phone || null,
        email: input.email || null,
        present_address: input.present_address || null,
        current_session_id: input.session_id,
        current_class_id: input.class_id,
        current_section_id: sectionId,
        status: 'active',
      })
      .select('*')
      .single();

    if (stErr || !created) {
      const status = isUniqueConstraintError(stErr?.message) ? 409 : 500;
      return NextResponse.json(
        { error: stErr?.message || 'Student insert failed.' },
        { status }
      );
    }

    const { error: enrErr } = await db.from('student_enrollments').insert({
      student_id: created.id,
      session_id: input.session_id,
      class_id: input.class_id,
      section_id: sectionId,
      stream: input.stream || 'General',
      roll_number: input.roll_number,
      enrollment_status: 'active',
    });

    if (enrErr) {
      await db.from('students').delete().eq('id', created.id);
      if (isUniqueConstraintError(enrErr.message)) {
        return NextResponse.json(
          { error: 'এই শ্রেণি ও শাখায় উক্ত রোল নম্বর ইতিমধ্যেই ব্যবহৃত হয়েছে।' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: enrErr.message }, { status: 500 });
    }

    if (input.guardian_name_bn && input.guardian_phone) {
      let guardianMasterId: string | null = null;
      try {
        const { data: gMaster } = await db
          .from('guardians')
          .upsert(
            {
              full_name_bn: input.guardian_name_bn,
              full_name_en: input.guardian_name_bn,
              phone: input.guardian_phone,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'phone' }
          )
          .select('id')
          .single();
        guardianMasterId = gMaster?.id || null;
      } catch {
        // Best-effort sync
      }

      const { error: grdErr } = await db.from('student_guardians').insert({
        student_id: created.id,
        guardian_id: guardianMasterId,
        relation: input.guardian_relation,
        full_name_bn: input.guardian_name_bn,
        phone: input.guardian_phone,
        is_primary: true,
      });
      if (grdErr) {
        console.warn('Guardian link insert warning during student create:', grdErr.message);
      }
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: isAdmin ? 'ADMIN_STUDENT_CREATE' : 'TEACHER_STUDENT_CREATE',
      entityType: 'students',
      entityId: created.id,
      metadata: {
        student_code: studentCode,
        session_id: input.session_id,
        class_id: input.class_id,
        section_id: sectionId,
        roll_number: input.roll_number,
        actor_role: auth.primaryRole,
      },
    });

    return NextResponse.json({ student: created, studentCode }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Student registration failed.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = UpdateStudentSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid student update data.';
      return NextResponse.json(
        { error: firstIssue, details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient as any;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));

    const { data: existing } = await db
      .from('students')
      .select('id, student_code')
      .eq('id', input.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'শিক্ষার্থী পাওয়া যায়নি।' }, { status: 404 });
    }

    const classId = input.current_class_id || null;
    const sectionId = input.current_section_id || null;

    if (sectionId && classId) {
      const { data: sec } = await db
        .from('class_sections')
        .select('id, class_id')
        .eq('id', sectionId)
        .maybeSingle();
      if (!sec || sec.class_id !== classId) {
        return NextResponse.json(
          { error: 'নির্বাচিত শাখা উক্ত শ্রেণির সাথে মেলে না।' },
          { status: 400 }
        );
      }
    }

    const { data: updated, error: stErr } = await db
      .from('students')
      .update({
        full_name_bn: input.full_name_bn,
        full_name_en: input.full_name_en || input.full_name_bn,
        gender: input.gender,
        date_of_birth: input.date_of_birth,
        birth_registration_no: input.birth_registration_no || null,
        blood_group: input.blood_group || null,
        phone: input.phone || null,
        email: input.email || null,
        present_address: input.present_address || null,
        status: input.status,
        current_class_id: classId,
        current_section_id: sectionId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.id)
      .select('*')
      .single();

    if (stErr) {
      return NextResponse.json({ error: stErr.message }, { status: 500 });
    }

    if (input.enrollment_id) {
      const enrUpdate: Record<string, unknown> = {
        section_id: sectionId,
      };
      if (classId) enrUpdate.class_id = classId;
      if (input.roll_number !== undefined) enrUpdate.roll_number = input.roll_number;
      if (input.stream) enrUpdate.stream = input.stream;

      const { error: enrErr } = await db
        .from('student_enrollments')
        .update(enrUpdate)
        .eq('id', input.enrollment_id)
        .eq('student_id', input.id);

      if (enrErr) {
        if (isUniqueConstraintError(enrErr.message)) {
          return NextResponse.json(
            { error: 'উক্ত শ্রেণি/শাখায় এই রোল নম্বর ইতিমধ্যেই অন্য শিক্ষার্থীর নামে রয়েছে।' },
            { status: 409 }
          );
        }
        return NextResponse.json({ error: enrErr.message }, { status: 500 });
      }
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: isAdmin ? 'ADMIN_STUDENT_UPDATE' : 'TEACHER_STUDENT_UPDATE',
      entityType: 'students',
      entityId: input.id,
      metadata: {
        student_code: existing.student_code,
        status: input.status,
        class_id: classId,
        section_id: sectionId,
        roll_number: input.roll_number,
        actor_role: auth.primaryRole,
      },
    });

    return NextResponse.json({ student: updated }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Student update failed.' }, { status: 500 });
  }
}
