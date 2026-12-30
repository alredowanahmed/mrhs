import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const AddGuardianSchema = z.object({
  student_id: z.string().uuid(),
  relation: z.enum(['father', 'mother', 'legal_guardian']).default('father'),
  full_name_bn: z.string().trim().min(2, 'অভিভাবকের নাম আবশ্যক').max(150),
  full_name_en: z.string().trim().max(150).optional().or(z.literal('')),
  phone: z.string().trim().min(6, 'সঠিক মোবাইল নম্বর দিন').max(25),
  email: z.string().trim().email('সঠিক ইমেইল দিন').optional().or(z.literal('')),
  nid_number: z.string().trim().max(40).optional().or(z.literal('')),
});

/**
 * Staff endpoint allowing teachers and admins to add a guardian record
 * to an existing student profile inside the SIS directory.
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = AddGuardianSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid guardian data.';
      return NextResponse.json(
        { error: firstIssue, details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient as any;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));

    const { data: studentRow } = await db
      .from('students')
      .select('id')
      .eq('id', input.student_id)
      .maybeSingle();

    if (!studentRow) {
      return NextResponse.json({ error: 'শিক্ষার্থী পাওয়া যায়নি।' }, { status: 404 });
    }

    const { count: existingCount } = await db
      .from('student_guardians')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', input.student_id);

    let guardianMasterId: string | null = null;
    try {
      const { data: gMaster } = await db
        .from('guardians')
        .upsert(
          {
            full_name_bn: input.full_name_bn,
            full_name_en: input.full_name_en || input.full_name_bn,
            phone: input.phone,
            email: input.email || null,
            nid_number: input.nid_number || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'phone' }
        )
        .select('id')
        .single();
      guardianMasterId = gMaster?.id || null;
    } catch {
      // Best-effort sync with guardians master table
    }

    const { data: inserted, error: insErr } = await db
      .from('student_guardians')
      .insert({
        student_id: input.student_id,
        guardian_id: guardianMasterId,
        relation: input.relation,
        full_name_bn: input.full_name_bn,
        full_name_en: input.full_name_en || null,
        phone: input.phone,
        email: input.email || null,
        nid_number: input.nid_number || null,
        is_primary: (existingCount || 0) === 0,
      })
      .select('*')
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: isAdmin ? 'ADMIN_STUDENT_GUARDIAN_ADD' : 'TEACHER_STUDENT_GUARDIAN_ADD',
      entityType: 'student_guardians',
      entityId: inserted.id,
      metadata: {
        student_id: input.student_id,
        relation: input.relation,
        actor_role: auth.primaryRole,
      },
    });

    return NextResponse.json({ guardian: inserted }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to add guardian.' }, { status: 500 });
  }
}
