import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES, STAFF_ROLES } from '@/lib/supabase/server-auth';
import { recordResultAudit } from '@/lib/erp/exam-helpers';

export const dynamic = 'force-dynamic';

const RuleSchema = z.object({
  grade_letter: z.string().min(1).max(10),
  min_percentage: z.coerce.number().min(0).max(100),
  max_percentage: z.coerce.number().min(0).max(100),
  grade_point: z.coerce.number().min(0).max(10),
  remarks: z.string().max(120).optional().nullable(),
  is_passing: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

const ScaleSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2).max(160),
  description: z.string().max(400).optional().nullable(),
  max_gpa: z.coerce.number().positive().max(10).default(5.0),
  rounding_mode: z.enum(['half_up', 'floor', 'ceil', 'two_decimal']).default('half_up'),
  marks_rounding: z.enum(['half_up', 'floor', 'ceil', 'none']).default('half_up'),
  optional_subject_rule: z
    .enum(['bise_bonus_above_2', 'exclude_from_gpa', 'include_as_regular'])
    .default('bise_bonus_above_2'),
  optional_bonus_threshold: z.coerce.number().min(0).max(10).default(2.0),
  fail_on_any_compulsory: z.boolean().default(true),
  pass_requires_component_pass: z.boolean().default(false),
  tie_breaker_rule: z
    .enum(['gpa_then_marks_then_roll', 'marks_then_gpa_then_roll', 'dense_rank_gpa_marks'])
    .default('gpa_then_marks_then_roll'),
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
  rules: z.array(RuleSchema).min(2),
});

function validateScaleRules(maxGpa: number, rules: z.infer<typeof RuleSchema>[]): string | null {
  for (const r of rules) {
    if (r.max_percentage < r.min_percentage) {
      return `গ্রেড ${r.grade_letter}: সর্বোচ্চ শতাংশ সর্বনিম্ন শতাংশের চেয়ে কম হতে পারবে না।`;
    }
    if (r.grade_point > maxGpa) {
      return `গ্রেড ${r.grade_letter}: গ্রেড পয়েন্ট (${r.grade_point}) সর্বোচ্চ GPA (${maxGpa})-এর বেশি হতে পারবে না।`;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  const db = auth.dbClient;
  const [{ data: scales }, { data: rules }, { data: policies }] = await Promise.all([
    (db.from('grading_scales') as any).select('*').order('is_default', { ascending: false }),
    (db.from('grade_rules') as any).select('*').order('min_percentage', { ascending: false }),
    (db.from('grading_policies') as any).select('*').order('is_default', { ascending: false }),
  ]);

  const rulesByScale = new Map<string, any[]>();
  for (const r of rules || []) {
    const arr = rulesByScale.get(r.scale_id) || [];
    arr.push(r);
    rulesByScale.set(r.scale_id, arr);
  }

  const enrichedScales = (scales || []).map((s: any) => ({
    ...s,
    rules: rulesByScale.get(s.id) || [],
  }));

  return NextResponse.json(
    {
      scales: enrichedScales,
      policies: policies || [],
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ScaleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'গ্রেডিং স্কেল তথ্য সঠিক নয়।', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const ruleErr = validateScaleRules(input.max_gpa, input.rules);
    if (ruleErr) return NextResponse.json({ error: ruleErr }, { status: 400 });

    const db = auth.dbClient;
    if (input.is_default) {
      await (db.from('grading_scales') as any).update({ is_default: false }).eq('is_default', true);
      await (db.from('grading_policies') as any).update({ is_default: false }).eq('is_default', true);
    }

    const scaleJson = input.rules.map((r) => ({
      grade: r.grade_letter.trim(),
      min_mark: r.min_percentage,
      max_mark: r.max_percentage,
      gpa: r.grade_point,
      remarks: r.remarks || '',
      is_passing: r.is_passing,
    }));

    // Sync grading_policies row first for full backward compatibility
    let policyId: string | null = null;
    if (input.id) {
      const { data: existingScale } = await (db.from('grading_scales') as any)
        .select('policy_id')
        .eq('id', input.id)
        .maybeSingle();
      policyId = existingScale?.policy_id || null;
    }

    const policyPayload = {
      name: input.name.trim(),
      is_default: input.is_default,
      max_gpa: input.max_gpa,
      rounding_mode: input.rounding_mode,
      marks_rounding: input.marks_rounding,
      optional_subject_rule: input.optional_subject_rule,
      optional_bonus_threshold: input.optional_bonus_threshold,
      fail_on_any_compulsory: input.fail_on_any_compulsory,
      pass_requires_component_pass: input.pass_requires_component_pass,
      tie_breaker_rule: input.tie_breaker_rule,
      is_active: input.is_active,
      scale_json: scaleJson,
      updated_at: new Date().toISOString(),
    };

    if (policyId) {
      await (db.from('grading_policies') as any).update(policyPayload).eq('id', policyId);
    } else {
      const { data: createdPolicy } = await (db.from('grading_policies') as any)
        .insert(policyPayload)
        .select('id')
        .single();
      policyId = createdPolicy?.id || null;
    }

    const scalePayload = {
      policy_id: policyId,
      name: input.name.trim(),
      description: input.description || null,
      max_gpa: input.max_gpa,
      rounding_mode: input.rounding_mode,
      marks_rounding: input.marks_rounding,
      optional_subject_rule: input.optional_subject_rule,
      optional_bonus_threshold: input.optional_bonus_threshold,
      fail_on_any_compulsory: input.fail_on_any_compulsory,
      pass_requires_component_pass: input.pass_requires_component_pass,
      tie_breaker_rule: input.tie_breaker_rule,
      is_default: input.is_default,
      is_active: input.is_active,
      updated_at: new Date().toISOString(),
    };

    let savedScale: any;
    if (input.id) {
      const { data, error } = await (db.from('grading_scales') as any)
        .update(scalePayload)
        .eq('id', input.id)
        .select()
        .single();
      if (error) throw error;
      savedScale = data;
    } else {
      const { data, error } = await (db.from('grading_scales') as any)
        .insert({ ...scalePayload, created_by: auth.user.id })
        .select()
        .single();
      if (error) throw error;
      savedScale = data;
    }

    await (db.from('grade_rules') as any).delete().eq('scale_id', savedScale.id);
    const { data: savedRules, error: rulesErr } = await (db.from('grade_rules') as any)
      .insert(
        input.rules.map((r, idx) => ({
          scale_id: savedScale.id,
          grade_letter: r.grade_letter.trim(),
          min_percentage: r.min_percentage,
          max_percentage: r.max_percentage,
          grade_point: r.grade_point,
          remarks: r.remarks || null,
          is_passing: r.is_passing,
          display_order: r.display_order ?? idx,
        }))
      )
      .select();

    if (rulesErr) throw rulesErr;

    await recordResultAudit(db, {
      actorUserId: auth.user.id,
      action: input.id ? 'GRADING_SCALE_UPDATED' : 'GRADING_SCALE_CREATED',
      afterData: { scaleId: savedScale.id, name: savedScale.name, ruleCount: savedRules?.length || 0 },
    });

    return NextResponse.json({ scale: { ...savedScale, rules: savedRules || [] } }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to save grading scale.' }, { status: 500 });
  }
}
