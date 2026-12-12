export interface AcademicSession {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  status: 'upcoming' | 'active' | 'archived';
  created_at?: string;
}

export interface SchoolClass {
  id: string;
  name_bn: string;
  name_en: string;
  numeric_level: number;
  has_streams: boolean;
  display_order: number;
}

export interface ClassSection {
  id: string;
  class_id: string;
  name_bn: string;
  name_en: string;
  shift?: 'morning' | 'day' | 'combined';
  gender_group?: 'boys' | 'girls' | 'combined';
  stream: 'General' | 'Science' | 'Business Studies' | 'Humanities';
  capacity: number;
  class_teacher_id?: string | null;
}

export interface SubjectItem {
  id: string;
  code: string;
  name_bn: string;
  name_en: string;
  stream: 'General' | 'Science' | 'Business Studies' | 'Humanities' | 'All';
  is_optional: boolean;
  full_marks: number;
  pass_marks: number;
}

export interface TeacherAssignment {
  id: string;
  session_id: string;
  teacher_id: string;
  class_id: string;
  section_id?: string | null;
  subject_id: string;
  is_class_teacher: boolean;
}

export interface GradeScaleRuleItem {
  id?: string;
  grade: string;
  min_mark: number;
  max_mark: number;
  gpa: number;
  remarks?: string;
  is_passing?: boolean;
  display_order?: number;
}

export interface GradingPolicy {
  id: string;
  name: string;
  is_default: boolean;
  max_gpa?: number;
  rounding_mode?: 'half_up' | 'floor' | 'ceil' | 'two_decimal';
  marks_rounding?: 'half_up' | 'floor' | 'ceil' | 'none';
  optional_subject_rule?: 'bise_bonus_above_2' | 'exclude_from_gpa' | 'include_as_regular';
  optional_bonus_threshold?: number;
  fail_on_any_compulsory?: boolean;
  pass_requires_component_pass?: boolean;
  tie_breaker_rule?: 'gpa_then_marks_then_roll' | 'marks_then_gpa_then_roll' | 'dense_rank_gpa_marks';
  is_active?: boolean;
  scale_json: GradeScaleRuleItem[];
}

export interface GradingScale {
  id: string;
  policy_id?: string | null;
  name: string;
  description?: string | null;
  max_gpa: number;
  rounding_mode: 'half_up' | 'floor' | 'ceil' | 'two_decimal';
  marks_rounding: 'half_up' | 'floor' | 'ceil' | 'none';
  optional_subject_rule: 'bise_bonus_above_2' | 'exclude_from_gpa' | 'include_as_regular';
  optional_bonus_threshold: number;
  fail_on_any_compulsory: boolean;
  pass_requires_component_pass: boolean;
  tie_breaker_rule: 'gpa_then_marks_then_roll' | 'marks_then_gpa_then_roll' | 'dense_rank_gpa_marks';
  is_default: boolean;
  is_active: boolean;
  rules?: GradeRule[];
}

export interface GradeRule {
  id: string;
  scale_id: string;
  grade_letter: string;
  min_percentage: number;
  max_percentage: number;
  grade_point: number;
  remarks?: string | null;
  is_passing: boolean;
  display_order: number;
}

export interface StudentRecord {
  id: string;
  student_code: string;
  user_id?: string | null;
  admission_id?: string | null;
  full_name_bn: string;
  full_name_en: string;
  gender: 'male' | 'female' | 'other';
  date_of_birth: string;
  birth_registration_no?: string | null;
  blood_group?: string | null;
  religion?: string | null;
  phone?: string | null;
  email?: string | null;
  present_address?: string | null;
  permanent_address?: string | null;
  photo_url?: string | null;
  qr_token: string;
  current_session_id?: string | null;
  current_class_id?: string | null;
  current_section_id?: string | null;
  status: 'active' | 'inactive' | 'promoted' | 'graduated' | 'transferred' | 'suspended';
  created_at?: string;
}

export interface StudentEnrollment {
  id: string;
  student_id: string;
  session_id: string;
  class_id: string;
  section_id?: string | null;
  stream: string;
  roll_number: number;
  enrollment_status: 'active' | 'promoted' | 'retained' | 'completed' | 'transferred';
  promoted_from_enrollment_id?: string | null;
  promoted_at?: string | null;
}

export interface GuardianRecord {
  id: string;
  user_id?: string | null;
  full_name_bn: string;
  full_name_en?: string | null;
  phone: string;
  email?: string | null;
  nid_number?: string | null;
  occupation?: string | null;
  present_address?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface StudentGuardian {
  id: string;
  student_id: string;
  guardian_id?: string | null;
  guardian_user_id?: string | null;
  relation: 'father' | 'mother' | 'legal_guardian';
  full_name_bn: string;
  full_name_en?: string | null;
  phone: string;
  email?: string | null;
  nid_number?: string | null;
  occupation?: string | null;
  is_primary: boolean;
}

export interface AdmissionApplicationRecord {
  id: string;
  application_no: string;
  academic_year?: number;
  session_id?: string | null;
  student_name_bn: string;
  student_name_en: string;
  gender: 'male' | 'female' | 'other';
  date_of_birth: string;
  birth_registration_no?: string | null;
  applying_for_class: string;
  desired_stream?: string | null;
  guardian_name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  guardian_phone: string;
  guardian_email?: string | null;
  present_address?: string | null;
  previous_school_name?: string | null;
  previous_exam_gpa?: string | null;
  student_photo_url?: string | null;
  birth_certificate_url?: string | null;
  extra_documents?: Array<{ title: string; ref: string; fileName?: string }>;
  status:
    | 'submitted'
    | 'under_review'
    | 'verified'
    | 'payment_pending'
    | 'approved'
    | 'rejected'
    | 'enrolled';
  payment_status?: string;
  payment_amount?: number;
  payment_method?: string | null;
  transaction_id?: string | null;
  payment_sender_number?: string | null;
  paid_at?: string | null;
  review_notes?: string | null;
  student_id?: string | null;
  submission_date?: string;
}

export type ExamType =
  | 'class_test'
  | 'monthly'
  | 'mid_term'
  | 'half_yearly'
  | 'pre_test'
  | 'test'
  | 'final'
  | 'annual';

export type ExamStatus =
  | 'draft'
  | 'marks_entry'
  | 'submitted_for_approval'
  | 'reviewed'
  | 'approved'
  | 'published'
  | 'withdrawn'
  | 'archived';

export interface ExamRecord {
  id: string;
  session_id: string;
  class_id: string;
  section_id?: string | null;
  name_bn: string;
  name_en: string;
  exam_type: ExamType;
  grading_policy_id?: string | null;
  grading_scale_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  result_publication_date?: string | null;
  scheduled_publish_at?: string | null;
  marks_deadline?: string | null;
  is_locked?: boolean;
  status: ExamStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  approved_by?: string | null;
  published_at?: string | null;
  withdrawn_at?: string | null;
  withdrawal_reason?: string | null;
  created_at?: string;
}

export interface ExamSubjectConfig {
  id: string;
  exam_id: string;
  subject_id: string;
  teacher_id?: string | null;
  full_marks: number;
  pass_marks: number;
  is_optional: boolean;
  marks_status: 'pending' | 'draft' | 'submitted' | 'locked' | 'reopened' | 'approved';
  submitted_by?: string | null;
  submitted_at?: string | null;
  display_order: number;
}

export interface ExamAssessmentComponent {
  id: string;
  exam_subject_id: string;
  component_type: 'written' | 'theory' | 'mcq' | 'practical' | 'assignment' | 'viva' | 'other';
  title_bn: string;
  title_en: string;
  full_marks: number;
  pass_marks: number;
  weight_percentage: number;
  display_order: number;
}

export interface ExamMarkRecord {
  id: string;
  exam_id: string;
  student_id: string;
  enrollment_id?: string | null;
  subject_id: string;
  exam_subject_id?: string | null;
  written_marks: number;
  mcq_marks: number;
  practical_marks: number;
  component_scores?: Record<string, number>;
  total_marks: number;
  grade_letter?: string | null;
  gpa_point?: number | null;
  attendance_status?: 'present' | 'absent' | 'exempted' | 'withheld';
  is_absent: boolean;
  is_exempted?: boolean;
  is_locked?: boolean;
  is_draft?: boolean;
  submitted_at?: string | null;
  remarks?: string | null;
}

export interface ExamResultSummary {
  id: string;
  exam_id: string;
  student_id: string;
  enrollment_id?: string | null;
  section_id?: string | null;
  total_full_marks: number;
  obtained_marks: number;
  gpa: number;
  optional_bonus_gpa?: number;
  grade_letter: string;
  merit_position?: number | null;
  passed_subject_count?: number;
  failed_subject_count?: number;
  absent_subject_count?: number;
  exempted_subject_count?: number;
  result_status: 'pass' | 'fail' | 'withheld' | 'absent';
  approval_status: 'pending' | 'submitted' | 'reviewed' | 'approved' | 'published' | 'withdrawn';
  published_at?: string | null;
  correction_reason?: string | null;
  corrected_at?: string | null;
}

export interface ResultPublication {
  id: string;
  exam_id: string;
  session_id: string;
  class_id: string;
  section_id?: string | null;
  status: 'draft' | 'scheduled' | 'published' | 'withdrawn';
  scheduled_at?: string | null;
  published_at?: string | null;
  withdrawn_at?: string | null;
  withdrawal_reason?: string | null;
  announcement_bn?: string | null;
  announcement_en?: string | null;
  created_at: string;
}

export interface ResultAuditLogEntry {
  id: string;
  exam_id?: string | null;
  student_id?: string | null;
  subject_id?: string | null;
  actor_user_id?: string | null;
  action: string;
  reason?: string | null;
  before_data?: Record<string, unknown> | null;
  after_data?: Record<string, unknown> | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  class_id: string;
  section_id?: string | null;
  student_id: string;
  enrollment_id?: string | null;
  attendance_date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks?: string | null;
}

export interface AttendanceCorrection {
  id: string;
  attendance_id: string;
  student_id: string;
  requested_by?: string | null;
  previous_status: string;
  requested_status: 'present' | 'absent' | 'late' | 'excused';
  reason: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  review_note?: string | null;
  created_at: string;
}

export interface FeeStructure {
  id: string;
  session_id: string;
  class_id?: string | null;
  fee_type: 'admission' | 'tuition' | 'exam' | 'session' | 'library' | 'lab' | 'other';
  title_bn: string;
  title_en: string;
  amount: number;
  frequency: 'one_time' | 'monthly' | 'annual' | 'per_exam';
  is_active: boolean;
}

export interface FeeInvoice {
  id: string;
  invoice_no: string;
  student_id?: string | null;
  admission_id?: string | null;
  session_id?: string | null;
  fee_structure_id?: string | null;
  title_bn: string;
  title_en: string;
  billing_month?: string | null;
  due_date?: string | null;
  amount: number;
  paid_amount: number;
  status: 'unpaid' | 'partial' | 'pending_verification' | 'paid' | 'cancelled' | 'refunded';
  created_at: string;
}

export interface PaymentTransaction {
  id: string;
  invoice_id: string;
  student_id?: string | null;
  admission_id?: string | null;
  gateway: 'sslcommerz' | 'bkash' | 'nagad' | 'upay' | 'rocket' | 'shurjopay' | 'bank_counter';
  tran_id: string;
  val_id?: string | null;
  amount: number;
  currency: string;
  status: 'initiated' | 'pending' | 'verified_paid' | 'failed' | 'cancelled' | 'refunded';
  verified_server_side: boolean;
  receipt_no?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface HomeworkAssignment {
  id: string;
  session_id: string;
  class_id: string;
  section_id?: string | null;
  subject_id?: string | null;
  teacher_id?: string | null;
  title_bn: string;
  title_en?: string | null;
  description: string;
  due_date: string;
  attachment_url?: string | null;
  status: 'published' | 'closed';
  created_at: string;
}

export interface StudentCertificate {
  id: string;
  certificate_no: string;
  student_id: string;
  enrollment_id?: string | null;
  cert_type: 'testimonial' | 'transfer_certificate' | 'character' | 'studentship' | 'merit';
  issue_date: string;
  remarks?: string | null;
  verification_code: string;
  status: 'issued' | 'revoked';
}

export interface PortalNotification {
  id: string;
  recipient_user_id?: string | null;
  target_role: 'all' | 'student' | 'guardian' | 'teacher' | 'admin';
  student_id?: string | null;
  title_bn: string;
  title_en?: string | null;
  body: string;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  user_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
