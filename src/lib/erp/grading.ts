export interface GradeScaleTier {
  grade: string;
  min_mark: number;
  max_mark: number;
  gpa: number;
  remarks?: string;
  is_passing?: boolean;
}

export interface GradingScaleConfig {
  id?: string;
  name?: string;
  max_gpa: number;
  rounding_mode: 'half_up' | 'floor' | 'ceil' | 'two_decimal';
  marks_rounding: 'half_up' | 'floor' | 'ceil' | 'none';
  optional_subject_rule: 'bise_bonus_above_2' | 'exclude_from_gpa' | 'include_as_regular';
  optional_bonus_threshold: number;
  fail_on_any_compulsory: boolean;
  pass_requires_component_pass: boolean;
  tie_breaker_rule: 'gpa_then_marks_then_roll' | 'marks_then_gpa_then_roll' | 'dense_rank_gpa_marks';
  tiers: GradeScaleTier[];
}

export const DEFAULT_BISE_DHAKA_SCALE: GradeScaleTier[] = [
  { grade: 'A+', min_mark: 80, max_mark: 100, gpa: 5.0, remarks: 'অসাধারণ (Outstanding)', is_passing: true },
  { grade: 'A', min_mark: 70, max_mark: 79, gpa: 4.0, remarks: 'উত্তম (Excellent)', is_passing: true },
  { grade: 'A-', min_mark: 60, max_mark: 69, gpa: 3.5, remarks: 'ভালো (Very Good)', is_passing: true },
  { grade: 'B', min_mark: 50, max_mark: 59, gpa: 3.0, remarks: 'সন্তোষজনক (Good)', is_passing: true },
  { grade: 'C', min_mark: 40, max_mark: 49, gpa: 2.0, remarks: 'মোটামুটি (Satisfactory)', is_passing: true },
  { grade: 'D', min_mark: 33, max_mark: 39, gpa: 1.0, remarks: 'পাস (Pass)', is_passing: true },
  { grade: 'F', min_mark: 0, max_mark: 32, gpa: 0.0, remarks: 'অকৃতকার্য (Fail)', is_passing: false },
];

export const DEFAULT_GRADING_CONFIG: GradingScaleConfig = {
  max_gpa: 5.0,
  rounding_mode: 'half_up',
  marks_rounding: 'half_up',
  optional_subject_rule: 'bise_bonus_above_2',
  optional_bonus_threshold: 2.0,
  fail_on_any_compulsory: true,
  pass_requires_component_pass: false,
  tie_breaker_rule: 'gpa_then_marks_then_roll',
  tiers: DEFAULT_BISE_DHAKA_SCALE,
};

export function roundMarksValue(
  value: number,
  mode: GradingScaleConfig['marks_rounding'] = 'half_up'
): number {
  if (!Number.isFinite(value)) return 0;
  if (mode === 'ceil') return Math.ceil(value);
  if (mode === 'floor') return Math.floor(value);
  if (mode === 'half_up') return Math.round(value);
  return Math.round(value * 100) / 100;
}

export function roundGpaValue(
  value: number,
  mode: GradingScaleConfig['rounding_mode'] = 'two_decimal',
  maxGpa = 5.0
): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const clamped = Math.min(maxGpa, Math.max(0, value));
  if (mode === 'floor') return Math.floor(clamped * 100) / 100;
  if (mode === 'ceil') return Math.min(maxGpa, Math.ceil(clamped * 100) / 100);
  // half_up & two_decimal both round to 2 decimal places accurately
  return Math.min(maxGpa, Math.round((clamped + Number.EPSILON) * 100) / 100);
}

export function evaluateSubjectGrade(
  obtainedMarks: number,
  fullMarks = 100,
  passMarks = 33,
  isAbsent = false,
  scale: GradeScaleTier[] = DEFAULT_BISE_DHAKA_SCALE
): { grade_letter: string; gpa_point: number; passed: boolean } {
  const res = evaluateSubjectGradeV3({
    obtainedMarks,
    fullMarks,
    passMarks,
    attendanceStatus: isAbsent ? 'absent' : 'present',
    scale,
  });
  return {
    grade_letter: res.grade_letter,
    gpa_point: res.gpa_point,
    passed: res.passed,
  };
}

export interface ComponentScoreEvaluationInput {
  component_type: string;
  obtained: number;
  full_marks: number;
  pass_marks: number;
}

export function evaluateSubjectGradeV3(params: {
  obtainedMarks: number;
  fullMarks?: number;
  passMarks?: number;
  attendanceStatus?: 'present' | 'absent' | 'exempted' | 'withheld';
  scale?: GradeScaleTier[];
  marksRounding?: GradingScaleConfig['marks_rounding'];
  passRequiresComponentPass?: boolean;
  components?: ComponentScoreEvaluationInput[];
}): {
  rounded_marks: number;
  percentage: number;
  grade_letter: string;
  gpa_point: number;
  passed: boolean;
  attendance_status: 'present' | 'absent' | 'exempted' | 'withheld';
} {
  const attendanceStatus = params.attendanceStatus || 'present';
  const safeFull = params.fullMarks && params.fullMarks > 0 ? params.fullMarks : 100;
  const safePass = params.passMarks !== undefined ? Math.max(0, params.passMarks) : 33;
  const scale = params.scale && params.scale.length > 0 ? params.scale : DEFAULT_BISE_DHAKA_SCALE;

  if (attendanceStatus === 'exempted') {
    return {
      rounded_marks: 0,
      percentage: 0,
      grade_letter: 'EX',
      gpa_point: 0,
      passed: true,
      attendance_status: 'exempted',
    };
  }

  if (attendanceStatus === 'absent') {
    return {
      rounded_marks: 0,
      percentage: 0,
      grade_letter: 'F',
      gpa_point: 0,
      passed: false,
      attendance_status: 'absent',
    };
  }

  if (attendanceStatus === 'withheld') {
    return {
      rounded_marks: 0,
      percentage: 0,
      grade_letter: 'WH',
      gpa_point: 0,
      passed: false,
      attendance_status: 'withheld',
    };
  }

  const roundedMarks = roundMarksValue(params.obtainedMarks, params.marksRounding || 'half_up');
  const percentage = Math.min(100, Math.max(0, (roundedMarks / safeFull) * 100));
  const passPercentage = (safePass / safeFull) * 100;

  if (roundedMarks < safePass || percentage < passPercentage) {
    return {
      rounded_marks: roundedMarks,
      percentage,
      grade_letter: 'F',
      gpa_point: 0,
      passed: false,
      attendance_status: 'present',
    };
  }

  if (params.passRequiresComponentPass && params.components && params.components.length > 0) {
    const failedComponent = params.components.some(
      (c) => Number(c.pass_marks || 0) > 0 && Number(c.obtained || 0) < Number(c.pass_marks || 0)
    );
    if (failedComponent) {
      return {
        rounded_marks: roundedMarks,
        percentage,
        grade_letter: 'F',
        gpa_point: 0,
        passed: false,
        attendance_status: 'present',
      };
    }
  }

  const sorted = [...scale].sort((a, b) => b.min_mark - a.min_mark);
  for (const tier of sorted) {
    if (percentage >= tier.min_mark) {
      const passing = tier.is_passing !== undefined ? tier.is_passing : Number(tier.gpa) > 0;
      return {
        rounded_marks: roundedMarks,
        percentage,
        grade_letter: tier.grade,
        gpa_point: Number(tier.gpa),
        passed: passing,
        attendance_status: 'present',
      };
    }
  }

  return {
    rounded_marks: roundedMarks,
    percentage,
    grade_letter: 'F',
    gpa_point: 0,
    passed: false,
    attendance_status: 'present',
  };
}

export interface OverallResultSubjectRow {
  gpa_point: number;
  grade_letter: string;
  is_optional?: boolean;
  obtained_marks: number;
  full_marks: number;
  attendance_status?: 'present' | 'absent' | 'exempted' | 'withheld';
  passed?: boolean;
}

export function evaluateOverallGpa(
  subjectResults: OverallResultSubjectRow[],
  scale: GradeScaleTier[] = DEFAULT_BISE_DHAKA_SCALE
): {
  gpa: number;
  grade_letter: string;
  result_status: 'pass' | 'fail';
  total_full_marks: number;
  obtained_marks: number;
} {
  const v3 = evaluateOverallResultV3(subjectResults, {
    ...DEFAULT_GRADING_CONFIG,
    tiers: scale,
  });
  return {
    gpa: v3.gpa,
    grade_letter: v3.grade_letter,
    result_status: v3.result_status === 'pass' ? 'pass' : 'fail',
    total_full_marks: v3.total_full_marks,
    obtained_marks: v3.obtained_marks,
  };
}

export function evaluateOverallResultV3(
  subjectResults: OverallResultSubjectRow[],
  config: GradingScaleConfig = DEFAULT_GRADING_CONFIG
): {
  gpa: number;
  optional_bonus_gpa: number;
  grade_letter: string;
  result_status: 'pass' | 'fail' | 'withheld' | 'absent';
  total_full_marks: number;
  obtained_marks: number;
  passed_subject_count: number;
  failed_subject_count: number;
  absent_subject_count: number;
  exempted_subject_count: number;
} {
  const scale = config.tiers && config.tiers.length > 0 ? config.tiers : DEFAULT_BISE_DHAKA_SCALE;
  if (subjectResults.length === 0) {
    return {
      gpa: 0,
      optional_bonus_gpa: 0,
      grade_letter: 'F',
      result_status: 'fail',
      total_full_marks: 0,
      obtained_marks: 0,
      passed_subject_count: 0,
      failed_subject_count: 0,
      absent_subject_count: 0,
      exempted_subject_count: 0,
    };
  }

  const exemptedRows = subjectResults.filter((s) => s.attendance_status === 'exempted');
  const activeRows = subjectResults.filter((s) => s.attendance_status !== 'exempted');
  const absentRows = activeRows.filter((s) => s.attendance_status === 'absent');
  const withheldRows = activeRows.filter((s) => s.attendance_status === 'withheld');

  const totalFull = activeRows.reduce((acc, s) => acc + Number(s.full_marks || 100), 0);
  const totalObtained = activeRows.reduce((acc, s) => acc + Number(s.obtained_marks || 0), 0);

  if (withheldRows.length > 0) {
    return {
      gpa: 0,
      optional_bonus_gpa: 0,
      grade_letter: 'WH',
      result_status: 'withheld',
      total_full_marks: totalFull,
      obtained_marks: totalObtained,
      passed_subject_count: activeRows.filter((s) => s.passed ?? s.gpa_point > 0).length,
      failed_subject_count: activeRows.filter((s) => !(s.passed ?? s.gpa_point > 0)).length,
      absent_subject_count: absentRows.length,
      exempted_subject_count: exemptedRows.length,
    };
  }

  const isOptionalIncludedAsRegular = config.optional_subject_rule === 'include_as_regular';
  const compulsory = isOptionalIncludedAsRegular
    ? activeRows
    : activeRows.filter((s) => !s.is_optional);
  const optional = isOptionalIncludedAsRegular
    ? []
    : activeRows.filter((s) => s.is_optional);

  const passedCount = activeRows.filter(
    (s) => s.passed ?? (s.grade_letter !== 'F' && s.gpa_point > 0)
  ).length;
  const failedCount = activeRows.length - passedCount;

  if (activeRows.length > 0 && absentRows.length === activeRows.length) {
    return {
      gpa: 0,
      optional_bonus_gpa: 0,
      grade_letter: 'F',
      result_status: 'absent',
      total_full_marks: totalFull,
      obtained_marks: totalObtained,
      passed_subject_count: 0,
      failed_subject_count: failedCount,
      absent_subject_count: absentRows.length,
      exempted_subject_count: exemptedRows.length,
    };
  }

  const hasCompulsoryFail = compulsory.some(
    (s) => s.grade_letter === 'F' || Number(s.gpa_point) <= 0 || s.passed === false
  );

  if ((config.fail_on_any_compulsory && hasCompulsoryFail) || compulsory.length === 0) {
    return {
      gpa: 0,
      optional_bonus_gpa: 0,
      grade_letter: 'F',
      result_status: 'fail',
      total_full_marks: totalFull,
      obtained_marks: totalObtained,
      passed_subject_count: passedCount,
      failed_subject_count: failedCount,
      absent_subject_count: absentRows.length,
      exempted_subject_count: exemptedRows.length,
    };
  }

  const compulsorySum = compulsory.reduce((sum, s) => sum + Number(s.gpa_point || 0), 0);
  let optionalBonus = 0;

  if (config.optional_subject_rule === 'bise_bonus_above_2') {
    const threshold = Number(config.optional_bonus_threshold ?? 2.0);
    optionalBonus = optional.reduce(
      (sum, s) => sum + Math.max(0, Number(s.gpa_point || 0) - threshold),
      0
    );
  }

  const rawGpa = (compulsorySum + optionalBonus) / compulsory.length;
  const maxGpa = Number(config.max_gpa || 5.0);
  const finalGpa = roundGpaValue(rawGpa, config.rounding_mode, maxGpa);

  const sortedByGpa = [...scale].sort((a, b) => Number(b.gpa) - Number(a.gpa));
  let gradeLetter = 'D';
  for (const tier of sortedByGpa) {
    if (finalGpa >= Number(tier.gpa)) {
      gradeLetter = tier.grade;
      break;
    }
  }

  return {
    gpa: finalGpa,
    optional_bonus_gpa: roundGpaValue(optionalBonus / compulsory.length, config.rounding_mode, maxGpa),
    grade_letter: gradeLetter,
    result_status: 'pass',
    total_full_marks: totalFull,
    obtained_marks: totalObtained,
    passed_subject_count: passedCount,
    failed_subject_count: failedCount,
    absent_subject_count: absentRows.length,
    exempted_subject_count: exemptedRows.length,
  };
}

export interface RankableStudentSummary {
  student_id: string;
  gpa: number;
  obtained_marks: number;
  roll_number: number | null;
  result_status: 'pass' | 'fail' | 'withheld' | 'absent';
}

export function rankMeritPositions(
  rows: RankableStudentSummary[],
  tieBreakerRule: GradingScaleConfig['tie_breaker_rule'] = 'gpa_then_marks_then_roll'
): Map<string, number> {
  const passed = rows.filter((r) => r.result_status === 'pass');

  passed.sort((a, b) => {
    if (tieBreakerRule === 'marks_then_gpa_then_roll') {
      return (
        b.obtained_marks - a.obtained_marks ||
        b.gpa - a.gpa ||
        (a.roll_number ?? 999999) - (b.roll_number ?? 999999)
      );
    }
    return (
      b.gpa - a.gpa ||
      b.obtained_marks - a.obtained_marks ||
      (a.roll_number ?? 999999) - (b.roll_number ?? 999999)
    );
  });

  const positions = new Map<string, number>();
  let prevRank = 0;
  for (let i = 0; i < passed.length; i++) {
    const cur = passed[i];
    if (tieBreakerRule === 'dense_rank_gpa_marks' && i > 0) {
      const prev = passed[i - 1];
      if (prev.gpa === cur.gpa && prev.obtained_marks === cur.obtained_marks) {
        positions.set(cur.student_id, prevRank);
        continue;
      }
      prevRank = prevRank + 1;
      positions.set(cur.student_id, prevRank);
    } else {
      const rank = i + 1;
      prevRank = rank;
      positions.set(cur.student_id, rank);
    }
  }
  return positions;
}
