import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).max(150),
  phone: z.string().max(30).optional(),
  role: z.enum(['super_admin', 'admin', 'supervisor', 'editor', 'teacher', 'student', 'guardian']),
  linkTeacherId: z.string().uuid().optional(),
  linkStudentId: z.string().uuid().optional(),
  linkGuardianStudentId: z.string().uuid().optional(),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const db = auth.dbClient;
  const [{ data: roles }, { data: profiles }] = await Promise.all([
    (db.from('user_roles') as any).select('*').order('created_at', { ascending: false }),
    (db.from('profiles') as any).select('id, full_name, designation, phone, created_at'),
  ]);

  const profileMap = new Map<string, any>();
  for (const p of profiles || []) {
    profileMap.set(p.id, p);
  }

  const enriched = (roles || []).map((r: any) => ({
    ...r,
    profile: profileMap.get(r.user_id) || null,
  }));

  return NextResponse.json({ roles: enriched }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  if (!auth.isServiceRole) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server to provision portal accounts.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = CreateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid user provisioning payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    // Prevent non-super_admin from creating super_admin accounts
    if (input.role === 'super_admin' && !auth.roles.includes('super_admin')) {
      return NextResponse.json(
        { error: 'Only a Super Admin can grant the super_admin role.' },
        { status: 403 }
      );
    }

    const db = auth.dbClient;
    const { data: created, error: createErr } = await db.auth.admin.createUser({
      email: input.email.trim(),
      password: input.password,
      email_confirm: true,
      app_metadata: { role: input.role },
      user_metadata: {
        full_name: input.fullName.trim(),
        must_change_password: true,
      },
    });

    if (createErr || !created?.user) {
      return NextResponse.json(
        { error: createErr?.message || 'Failed to create auth user.' },
        { status: 400 }
      );
    }

    const userId = created.user.id;

    await (db.from('profiles') as any).upsert({
      id: userId,
      full_name: input.fullName.trim(),
      designation: input.role,
      phone: input.phone || null,
    });

    await (db.from('user_roles') as any).upsert(
      { user_id: userId, role: input.role },
      { onConflict: 'user_id,role' }
    );

    if (input.linkTeacherId) {
      await (db.from('teachers') as any)
        .update({ user_id: userId, email: input.email.trim() })
        .eq('id', input.linkTeacherId);
    }

    if (input.linkStudentId) {
      await (db.from('students') as any)
        .update({ user_id: userId, email: input.email.trim() })
        .eq('id', input.linkStudentId);
    }

    if (input.linkGuardianStudentId) {
      const { data: linkedRows } = await (db.from('student_guardians') as any)
        .update({ guardian_user_id: userId, email: input.email.trim() })
        .eq('student_id', input.linkGuardianStudentId)
        .eq('is_primary', true)
        .select('guardian_id');
      const gId = linkedRows?.[0]?.guardian_id;
      if (gId) {
        try {
          await (db.from('guardians') as any)
            .update({ user_id: userId, email: input.email.trim() })
            .eq('id', gId);
        } catch {
          // ignore if migration 011 not yet applied
        }
      }
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'PROVISION_PORTAL_USER',
      entityType: 'user_roles',
      entityId: userId,
      metadata: {
        role: input.role,
        email: input.email.trim(),
        linkTeacherId: input.linkTeacherId || null,
        linkStudentId: input.linkStudentId || null,
        linkGuardianStudentId: input.linkGuardianStudentId || null,
      },
    });

    return NextResponse.json(
      {
        created: true,
        userId,
        email: input.email.trim(),
        role: input.role,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to provision user.' }, { status: 500 });
  }
}
