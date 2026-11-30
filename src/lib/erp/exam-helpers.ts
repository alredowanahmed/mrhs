import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_BISE_DHAKA_SCALE,
  DEFAULT_GRADING_CONFIG,
  type GradeScaleTier,
  type GradingScaleConfig,
} from './grading';

export async function resolveExamGradingConfig(
  db: SupabaseClient,
  exam: { grading_scale_id?: string | null; grading_policy_id?: string | null }
): Promise<GradingScaleConfig> {
  // 1. Prefer Phase 3 grading_scales + grade_rules
  if (exam.grading_scale_id) {
    const [{ data: scaleRow }, { data: ruleRows }] = await Promise.all([
      (db.from('grading_scales') as any).select('*').eq('id', exam.grading_scale_id).maybeSingle(),
      (db.from('grade_rules') as any)
        .select('*')
        .eq('scale_id', exam.grading_scale_id)
        .order('min_percentage', { ascending: false }),
    ]);

    if (scaleRow) {
      const tiers: GradeScaleTier[] =
        Array.isArray(ruleRows) && ruleRows.length > 0
          ? ruleRows.map((r: any) => ({
              grade: r.grade_letter,
              min_mark: Number(r.min_percentage),
              max_mark: Number(r.max_percentage),
              gpa: Number(r.grade_point),
              remarks: r.remarks || undefined,
              is_passing: Boolean(r.is_passing),
            }))
          : DEFAULT_BISE_DHAKA_SCALE;

      return {
        id: scaleRow.id,
        name: scaleRow.name,
        max_gpa: Number(scaleRow.max_gpa || 5.0),
        rounding_mode: scaleRow.rounding_mode || 'half_up',
        marks_rounding: scaleRow.marks_rounding || 'half_up',
        optional_subject_rule: scaleRow.optional_subject_rule || 'bise_bonus_above_2',
        optional_bonus_threshold: Number(scaleRow.optional_bonus_threshold ?? 2.0),
        fail_on_any_compulsory: scaleRow.fail_on_any_compulsory !== false,
        pass_requires_component_pass: Boolean(scaleRow.pass_requires_component_pass),
        tie_breaker_rule: scaleRow.tie_breaker_rule || 'gpa_then_marks_then_roll',
        tiers,
      };
    }
  }

  // 2. Fallback to grading_policies (explicit policy or default)
  const policyQuery = exam.grading_policy_id
    ? (db.from('grading_policies') as any).select('*').eq('id', exam.grading_policy_id).maybeSingle()
    : (db.from('grading_policies') as any).select('*').eq('is_default', true).limit(1).maybeSingle();

  const { data: policy } = await policyQuery;
  if (policy) {
    // Also check if grading_scales has a synced scale for this policy
    const { data: syncedScale } = await (db.from('grading_scales') as any)
      .select('*')
      .eq('policy_id', policy.id)
      .maybeSingle();

    let tiers: GradeScaleTier[] = Array.isArray(policy.scale_json)
      ? policy.scale_json.map((t: any) => ({
          grade: t.grade,
          min_mark: Number(t.min_mark),
          max_mark: Number(t.max_mark),
          gpa: Number(t.gpa),
          remarks: t.remarks,
          is_passing: t.is_passing !== undefined ? Boolean(t.is_passing) : Number(t.gpa) > 0,
        }))
      : DEFAULT_BISE_DHAKA_SCALE;

    if (syncedScale?.id) {
      const { data: ruleRows } = await (db.from('grade_rules') as any)
        .select('*')
        .eq('scale_id', syncedScale.id)
        .order('min_percentage', { ascending: false });
      if (Array.isArray(ruleRows) && ruleRows.length > 0) {
        tiers = ruleRows.map((r: any) => ({
          grade: r.grade_letter,
          min_mark: Number(r.min_percentage),
          max_mark: Number(r.max_percentage),
          gpa: Number(r.grade_point),
          remarks: r.remarks || undefined,
          is_passing: Boolean(r.is_passing),
        }));
      }
    }

    const src = syncedScale || policy;
    return {
      id: syncedScale?.id || policy.id,
      name: src.name,
      max_gpa: Number(src.max_gpa || 5.0),
      rounding_mode: src.rounding_mode || 'half_up',
      marks_rounding: src.marks_rounding || 'half_up',
      optional_subject_rule: src.optional_subject_rule || 'bise_bonus_above_2',
      optional_bonus_threshold: Number(src.optional_bonus_threshold ?? 2.0),
      fail_on_any_compulsory: src.fail_on_any_compulsory !== false,
      pass_requires_component_pass: Boolean(src.pass_requires_component_pass),
      tie_breaker_rule: src.tie_breaker_rule || 'gpa_then_marks_then_roll',
      tiers,
    };
  }

  // 3. Default scale if DB has no grading scale rows yet
  const { data: defaultScale } = await (db.from('grading_scales') as any)
    .select('*')
    .eq('is_default', true)
    .limit(1)
    .maybeSingle();

  if (defaultScale) {
    const { data: ruleRows } = await (db.from('grade_rules') as any)
      .select('*')
      .eq('scale_id', defaultScale.id)
      .order('min_percentage', { ascending: false });
    return {
      id: defaultScale.id,
      name: defaultScale.name,
      max_gpa: Number(defaultScale.max_gpa || 5.0),
      rounding_mode: defaultScale.rounding_mode || 'half_up',
      marks_rounding: defaultScale.marks_rounding || 'half_up',
      optional_subject_rule: defaultScale.optional_subject_rule || 'bise_bonus_above_2',
      optional_bonus_threshold: Number(defaultScale.optional_bonus_threshold ?? 2.0),
      fail_on_any_compulsory: defaultScale.fail_on_any_compulsory !== false,
      pass_requires_component_pass: Boolean(defaultScale.pass_requires_component_pass),
      tie_breaker_rule: defaultScale.tie_breaker_rule || 'gpa_then_marks_then_roll',
      tiers:
        Array.isArray(ruleRows) && ruleRows.length > 0
          ? ruleRows.map((r: any) => ({
              grade: r.grade_letter,
              min_mark: Number(r.min_percentage),
              max_mark: Number(r.max_percentage),
              gpa: Number(r.grade_point),
              remarks: r.remarks || undefined,
              is_passing: Boolean(r.is_passing),
            }))
          : DEFAULT_BISE_DHAKA_SCALE,
    };
  }

  return DEFAULT_GRADING_CONFIG;
}

export async function verifyTeacherSubjectAccess(
  db: SupabaseClient,
  userId: string,
  exam: { id: string; session_id: string; class_id: string; section_id?: string | null },
  subjectId: string
): Promise<{ allowed: boolean; teacherId: string | null }> {
  const { data: teacherRow } = await (db.from('teachers') as any)
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (!teacherRow?.id) {
    return { allowed: false, teacherId: null };
  }

  const { data: examSub } = await (db.from('exam_subjects') as any)
    .select('id, teacher_id')
    .eq('exam_id', exam.id)
    .eq('subject_id', subjectId)
    .maybeSingle();

  if (examSub?.teacher_id && examSub.teacher_id === teacherRow.id) {
    return { allowed: true, teacherId: teacherRow.id };
  }

  const { data: asgRows } = await (db.from('teacher_assignments') as any)
    .select('id, section_id')
    .eq('teacher_id', teacherRow.id)
    .eq('session_id', exam.session_id)
    .eq('class_id', exam.class_id)
    .eq('subject_id', subjectId);

  const matched = Array.isArray(asgRows)
    ? asgRows.some(
        (a: any) => !exam.section_id || !a.section_id || a.section_id === exam.section_id
      )
    : false;

  return { allowed: matched, teacherId: teacherRow.id };
}

export async function recordResultAudit(
  db: SupabaseClient,
  entry: {
    examId?: string | null;
    studentId?: string | null;
    subjectId?: string | null;
    actorUserId: string | null;
    action: string;
    reason?: string | null;
    beforeData?: Record<string, unknown> | null;
    afterData?: Record<string, unknown> | null;
  }
): Promise<void> {
  try {
    await (db.from('result_audit_logs') as any).insert({
      exam_id: entry.examId || null,
      student_id: entry.studentId || null,
      subject_id: entry.subjectId || null,
      actor_user_id: entry.actorUserId,
      action: entry.action,
      reason: entry.reason || null,
      before_data: entry.beforeData || null,
      after_data: entry.afterData || null,
    });
  } catch (err) {
    console.warn('Result audit log note:', err);
  }
}
