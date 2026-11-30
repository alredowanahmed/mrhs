import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth } from '@/lib/supabase/server-auth';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

/**
 * Strict schema for student self-service profile updates.
 * Strictly forbids editing student_code, user_id, class, session, section, roll, or status.
 */
const StudentSelfUpdateSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .max(20)
      .regex(/^(01[3-9]\d{8})?$/, 'Valid 11-digit Bangladeshi mobile number required')
      .optional()
      .or(z.literal('')),
    present_address: z.string().trim().max(300).optional().or(z.literal('')),
    permanent_address: z.string().trim().max(300).optional().or(z.literal('')),
    blood_group: z
      .enum(['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
      .optional(),
  })
  .strict();

export async function PATCH(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ['student']);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = StudentSelfUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Only permitted contact fields (phone, present_address, permanent_address, blood_group) can be updated.',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const db = auth.dbClient;

    // Resolve student record owned strictly by auth.user.id
    const { data: ownStudent, error: findErr } = await (db.from('students') as any)
      .select('id, student_code')
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (findErr || !ownStudent) {
      return NextResponse.json(
        { error: 'Linked student profile not found for this user.' },
        { status: 404 }
      );
    }

    const updateFields: Record<string, string | null> = {};
    if (parsed.data.phone !== undefined) updateFields.phone = parsed.data.phone || null;
    if (parsed.data.present_address !== undefined) {
      updateFields.present_address = parsed.data.present_address || null;
    }
    if (parsed.data.permanent_address !== undefined) {
      updateFields.permanent_address = parsed.data.permanent_address || null;
    }
    if (parsed.data.blood_group !== undefined) {
      updateFields.blood_group = parsed.data.blood_group || null;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({ error: 'No permitted fields supplied.' }, { status: 400 });
    }

    const { data: updated, error: updErr } = await (db.from('students') as any)
      .update({
        ...updateFields,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ownStudent.id)
      .eq('user_id', auth.user.id)
      .select('*')
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'STUDENT_SELF_CONTACT_UPDATE',
      entityType: 'students',
      entityId: ownStudent.id,
      metadata: {
        student_code: ownStudent.student_code,
        updated_fields: Object.keys(updateFields),
      },
    });

    return NextResponse.json({ updated: true, student: updated }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Profile update failed.' }, { status: 500 });
  }
}
