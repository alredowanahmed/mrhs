import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

const CreateOrLinkGuardianSchema = z.object({
  guardianId: z.string().uuid().optional(),
  studentId: z.string().uuid(),
  relation: z.enum(['father', 'mother', 'legal_guardian']).default('father'),
  isPrimary: z.boolean().default(false),
  fullNameBn: z.string().trim().min(2).max(150).optional(),
  fullNameEn: z.string().trim().max(150).optional().or(z.literal('')),
  phone: z.string().trim().min(6).max(25).optional(),
  email: z.string().email().optional().or(z.literal('')),
  nidNumber: z.string().trim().max(40).optional().or(z.literal('')),
  occupation: z.string().trim().max(100).optional().or(z.literal('')),
  presentAddress: z.string().trim().max(300).optional().or(z.literal('')),
});

const UpdateGuardianSchema = z.object({
  guardianId: z.string().uuid(),
  fullNameBn: z.string().trim().min(2).max(150),
  fullNameEn: z.string().trim().max(150).optional().or(z.literal('')),
  phone: z.string().trim().min(6).max(25),
  email: z.string().email().optional().or(z.literal('')),
  nidNumber: z.string().trim().max(40).optional().or(z.literal('')),
  occupation: z.string().trim().max(100).optional().or(z.literal('')),
  presentAddress: z.string().trim().max(300).optional().or(z.literal('')),
});

const UnlinkSchema = z.object({
  linkId: z.string().uuid(),
});

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const db = auth.dbClient;
  const [{ data: guardians, error: gErr }, { data: links, error: lErr }] = await Promise.all([
    (db.from('guardians') as any).select('*').order('created_at', { ascending: false }),
    (db.from('student_guardians') as any).select('*, student:students(id, student_code, full_name_bn, full_name_en, status)'),
  ]);

  if (gErr) return NextResponse.json({ error: gErr.message }, { status: 500 });
  if (lErr) return NextResponse.json({ error: lErr.message }, { status: 500 });

  return NextResponse.json(
    {
      guardians: guardians || [],
      links: links || [],
    },
    { status: 200 }
  );
}

/**
 * Create a new guardian OR link an existing guardian to an additional student
 * (supports multiple guardians per student & multiple students per guardian).
 */
export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = CreateOrLinkGuardianSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid guardian payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient;

    let guardianRow: any = null;

    if (input.guardianId) {
      const { data: existing, error: gErr } = await (db.from('guardians') as any)
        .select('*')
        .eq('id', input.guardianId)
        .single();
      if (gErr || !existing) {
        return NextResponse.json({ error: 'Selected guardian profile not found.' }, { status: 404 });
      }
      guardianRow = existing;
    } else {
      if (!input.fullNameBn || !input.phone) {
        return NextResponse.json(
          { error: 'Guardian name and phone are required when creating a new guardian.' },
          { status: 400 }
        );
      }
      const { data: upserted, error: upErr } = await (db.from('guardians') as any)
        .upsert(
          {
            full_name_bn: input.fullNameBn,
            full_name_en: input.fullNameEn || input.fullNameBn,
            phone: input.phone,
            email: input.email || null,
            nid_number: input.nidNumber || null,
            occupation: input.occupation || null,
            present_address: input.presentAddress || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'phone' }
        )
        .select('*')
        .single();

      if (upErr || !upserted) {
        return NextResponse.json({ error: upErr?.message || 'Failed to save guardian.' }, { status: 500 });
      }
      guardianRow = upserted;
    }

    // Prevent duplicate link for same student + guardian
    const { data: existingLink } = await (db.from('student_guardians') as any)
      .select('id')
      .eq('student_id', input.studentId)
      .eq('guardian_id', guardianRow.id)
      .maybeSingle();

    if (existingLink?.id) {
      return NextResponse.json(
        { error: 'This guardian is already linked to the selected student.' },
        { status: 409 }
      );
    }

    const { data: linkRow, error: linkErr } = await (db.from('student_guardians') as any)
      .insert({
        student_id: input.studentId,
        guardian_id: guardianRow.id,
        guardian_user_id: guardianRow.user_id || null,
        relation: input.relation,
        full_name_bn: guardianRow.full_name_bn,
        full_name_en: guardianRow.full_name_en || null,
        phone: guardianRow.phone,
        email: guardianRow.email || null,
        nid_number: guardianRow.nid_number || null,
        occupation: guardianRow.occupation || null,
        is_primary: input.isPrimary,
      })
      .select('*')
      .single();

    if (linkErr) {
      return NextResponse.json({ error: linkErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'LINK_STUDENT_GUARDIAN',
      entityType: 'student_guardians',
      entityId: linkRow.id,
      metadata: {
        guardianId: guardianRow.id,
        studentId: input.studentId,
        relation: input.relation,
      },
    });

    return NextResponse.json({ guardian: guardianRow, link: linkRow }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to link guardian.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = UpdateGuardianSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid guardian update payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient;

    const { data: updated, error: updErr } = await (db.from('guardians') as any)
      .update({
        full_name_bn: input.fullNameBn,
        full_name_en: input.fullNameEn || input.fullNameBn,
        phone: input.phone,
        email: input.email || null,
        nid_number: input.nidNumber || null,
        occupation: input.occupation || null,
        present_address: input.presentAddress || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.guardianId)
      .select('*')
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Keep denormalized student_guardians copies synchronized
    await (db.from('student_guardians') as any)
      .update({
        full_name_bn: input.fullNameBn,
        full_name_en: input.fullNameEn || input.fullNameBn,
        phone: input.phone,
        email: input.email || null,
        nid_number: input.nidNumber || null,
        occupation: input.occupation || null,
      })
      .eq('guardian_id', input.guardianId);

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'UPDATE_GUARDIAN_PROFILE',
      entityType: 'guardians',
      entityId: input.guardianId,
      metadata: { phone: input.phone },
    });

    return NextResponse.json({ guardian: updated }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Update failed.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = UnlinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'linkId is required.' }, { status: 400 });
    }

    const db = auth.dbClient;
    const { data: existing } = await (db.from('student_guardians') as any)
      .select('id, student_id, guardian_id')
      .eq('id', parsed.data.linkId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Guardian link not found.' }, { status: 404 });
    }

    const { error: delErr } = await (db.from('student_guardians') as any)
      .delete()
      .eq('id', parsed.data.linkId);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'UNLINK_STUDENT_GUARDIAN',
      entityType: 'student_guardians',
      entityId: parsed.data.linkId,
      metadata: {
        studentId: existing.student_id,
        guardianId: existing.guardian_id,
      },
    });

    return NextResponse.json({ unlinked: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Unlink failed.' }, { status: 500 });
  }
}
