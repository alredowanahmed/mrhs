'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  getCurrentPortalSession,
  getAuthHeaders,
  type PortalSession,
} from '@/lib/supabase/auth';
import { uploadDocumentToStorage } from '@/lib/supabase/storage';
import type {
  DownloadRecord,
  NoticeRecord,
  SchoolSettingsRecord,
} from '@/lib/data/school-store';
import type {
  AcademicSession,
  AttendanceCorrection,
  AttendanceRecord,
  ClassSection,
  ExamAssessmentComponent,
  ExamMarkRecord,
  ExamRecord,
  ExamResultSummary,
  ExamSubjectConfig,
  HomeworkAssignment,
  SchoolClass,
  StudentEnrollment,
  StudentRecord,
  SubjectItem,
  TeacherAssignment,
} from '@/types/erp';

export type MarkAttendanceStatus = 'present' | 'absent' | 'exempted' | 'withheld';

export interface MarkRowDraft {
  written: string;
  mcq: string;
  practical: string;
  componentScores: Record<string, string>;
  attendance_status: MarkAttendanceStatus;
  remarks: string;
}

export interface TeacherProfileRow {
  id: string;
  user_id?: string | null;
  name_bn?: string | null;
  name_en?: string | null;
  designation_bn?: string | null;
  designation_en?: string | null;
  subject_bn?: string | null;
  phone?: string | null;
  email?: string | null;
  photo_url?: string | null;
  index_no?: string | null;
  joining_date?: string | null;
  qualification_bn?: string | null;
}

interface TeacherPortalContextValue {
  session: PortalSession | null;
  checking: boolean;
  isAdminUser: boolean;
  toast: string | null;
  showToast: (m: string) => void;
  reloadTeacherData: () => Promise<void>;
  handleSignOut: () => Promise<void>;

  schoolSettings: Partial<SchoolSettingsRecord> | null;
  teacherProfile: TeacherProfileRow | null;
  assignments: TeacherAssignment[];
  sessions: AcademicSession[];
  classes: SchoolClass[];
  sections: ClassSection[];
  subjects: SubjectItem[];
  students: StudentRecord[];
  enrollments: StudentEnrollment[];
  exams: ExamRecord[];
  examSubjects: ExamSubjectConfig[];
  examComponents: ExamAssessmentComponent[];
  marks: ExamMarkRecord[];
  summaries: ExamResultSummary[];
  attendanceRecords: AttendanceRecord[];
  attendanceCorrections: AttendanceCorrection[];
  homeworks: HomeworkAssignment[];
  notices: NoticeRecord[];
  routines: DownloadRecord[];

  selectedSessionId: string;
  setSelectedSessionId: React.Dispatch<React.SetStateAction<string>>;
  selectedClassId: string;
  setSelectedClassId: React.Dispatch<React.SetStateAction<string>>;
  classEnrollments: StudentEnrollment[];

  attDate: string;
  setAttDate: React.Dispatch<React.SetStateAction<string>>;
  attOverrides: Record<string, 'present' | 'absent' | 'late' | 'excused'>;
  setAttOverrides: React.Dispatch<
    React.SetStateAction<Record<string, 'present' | 'absent' | 'late' | 'excused'>>
  >;
  attDraft: Record<string, 'present' | 'absent' | 'late' | 'excused'>;
  correctionReason: string;
  setCorrectionReason: React.Dispatch<React.SetStateAction<string>>;
  handleSaveAttendance: () => Promise<void>;
  handleRequestCorrection: (
    record: AttendanceRecord,
    requestedStatus: 'present' | 'absent' | 'late' | 'excused'
  ) => Promise<void>;

  accessibleExams: ExamRecord[];
  effectiveExamId: string;
  setSelectedExamId: React.Dispatch<React.SetStateAction<string>>;
  currentExam: ExamRecord | null;
  accessibleSubjectsForExam: SubjectItem[];
  effectiveSubjectId: string;
  setSelectedSubjectId: React.Dispatch<React.SetStateAction<string>>;
  currentExamSubject: ExamSubjectConfig | null;
  activeComponents: ExamAssessmentComponent[];
  subjectFullMarks: number;
  subjectPassMarks: number;
  isMarksLocked: boolean;
  examEnrollments: StudentEnrollment[];
  markDraft: Record<string, MarkRowDraft>;
  markOverrides: Record<string, MarkRowDraft>;
  setMarkOverrides: React.Dispatch<React.SetStateAction<Record<string, MarkRowDraft>>>;
  dirtyScopeKey: string | null;
  setDirtyScopeKey: React.Dispatch<React.SetStateAction<string | null>>;
  currentScopeKey: string;
  savingMarks: boolean;
  autoSaveState: 'idle' | 'saving' | 'saved' | 'error';
  lastSavedAt: string | null;
  confirmSubmitOpen: boolean;
  setConfirmSubmitOpen: React.Dispatch<React.SetStateAction<boolean>>;
  hasValidationErrors: boolean;
  computeRowTotal: (d: MarkRowDraft) => { total: number; invalidReason: string | null };
  persistMarks: (mode: 'draft' | 'submit', isAuto?: boolean) => Promise<void>;
  handleDownloadCsvTemplate: () => void;
  handleCsvImport: (file: File) => Promise<void>;

  hwForm: {
    class_id: string;
    subject_id: string;
    title_bn: string;
    description: string;
    due_date: string;
    attachment_url: string;
  };
  setHwForm: React.Dispatch<
    React.SetStateAction<{
      class_id: string;
      subject_id: string;
      title_bn: string;
      description: string;
      due_date: string;
      attachment_url: string;
    }>
  >;
  isUploadingHw: boolean;
  handleUploadHwAttachment: (file: File) => Promise<void>;
  handleCreateHomework: (e: React.FormEvent) => Promise<void>;
  handleCloseHomework: (hw: HomeworkAssignment) => Promise<void>;
}

const TeacherPortalContext = createContext<TeacherPortalContextValue | null>(null);

export function useTeacherPortal() {
  const ctx = useContext(TeacherPortalContext);
  if (!ctx) throw new Error('useTeacherPortal must be used within TeacherPortalProvider');
  return ctx;
}

export function TeacherPortalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [schoolSettings, setSchoolSettings] = useState<Partial<SchoolSettingsRecord> | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfileRow | null>(null);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [examSubjects, setExamSubjects] = useState<ExamSubjectConfig[]>([]);
  const [examComponents, setExamComponents] = useState<ExamAssessmentComponent[]>([]);
  const [marks, setMarks] = useState<ExamMarkRecord[]>([]);
  const [summaries, setSummaries] = useState<ExamResultSummary[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceCorrections, setAttendanceCorrections] = useState<AttendanceCorrection[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkAssignment[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [routines, setRoutines] = useState<DownloadRecord[]>([]);

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [attDate, setAttDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attOverrides, setAttOverrides] = useState<
    Record<string, 'present' | 'absent' | 'late' | 'excused'>
  >({});
  const [correctionReason, setCorrectionReason] = useState('');

  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [markOverrides, setMarkOverrides] = useState<Record<string, MarkRowDraft>>({});
  const [dirtyScopeKey, setDirtyScopeKey] = useState<string | null>(null);
  const [savingMarks, setSavingMarks] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const [hwForm, setHwForm] = useState(() => ({
    class_id: '',
    subject_id: '',
    title_bn: '',
    description: '',
    due_date: new Date(Date.now() + 3 * 86400_000).toISOString().split('T')[0],
    attachment_url: '',
  }));
  const [isUploadingHw, setIsUploadingHw] = useState(false);

  const showToast = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4500);
  }, []);

  const isAdminUser = useMemo(
    () => Boolean(session?.roles.some((r) => ['super_admin', 'admin', 'supervisor', 'editor'].includes(r))),
    [session]
  );

  const loadTeacherData = useCallback(async (userId: string) => {
    const authHeaders = await getAuthHeaders();
    const [
      { data: tRow },
      ses,
      cls,
      sec,
      sub,
      asg,
      st,
      enr,
      hw,
      sumRes,
      corrRes,
      noticeRes,
      dlRes,
      settingsRes,
      examsApiRes,
    ] = await Promise.all([
      (supabase.from('teachers') as any).select('*').eq('user_id', userId).maybeSingle(),
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('class_sections') as any).select('*').order('name_bn', { ascending: true }),
      (supabase.from('subjects') as any).select('*').order('code', { ascending: true }),
      (supabase.from('teacher_assignments') as any).select('*'),
      (supabase.from('students') as any).select('*').order('full_name_bn', { ascending: true }),
      (supabase.from('student_enrollments') as any).select('*').order('roll_number', { ascending: true }),
      (supabase.from('homework_assignments') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('exam_results_summary') as any).select('*'),
      (supabase.from('attendance_corrections') as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60),
      (supabase.from('notices') as any)
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(12),
      (supabase.from('public_downloads') as any)
        .select('*')
        .in('category', ['routine', 'syllabus', 'calendar'])
        .order('created_at', { ascending: false }),
      (supabase.from('school_settings') as any).select('*').limit(1).maybeSingle(),
      fetch('/api/erp/exams', { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);

    setTeacherProfile(tRow || null);
    const sesList = (ses.data || []) as AcademicSession[];
    const clsList = (cls.data || []) as SchoolClass[];
    const subList = (sub.data || []) as SubjectItem[];
    const allAsg = (asg.data || []) as TeacherAssignment[];

    let exList: ExamRecord[] = [];
    let exSubList: ExamSubjectConfig[] = [];
    let compList: ExamAssessmentComponent[] = [];

    if (examsApiRes && Array.isArray(examsApiRes.exams)) {
      exList = examsApiRes.exams;
      exSubList = examsApiRes.examSubjects || [];
      compList = examsApiRes.components || [];
    } else {
      const { data: fallbackEx } = await (supabase.from('exams') as any)
        .select('*')
        .order('created_at', { ascending: false });
      exList = fallbackEx || [];
    }

    setSessions(sesList);
    setClasses(clsList);
    setSections((sec.data || []) as ClassSection[]);
    setSubjects(subList);
    setAssignments(tRow ? allAsg.filter((a) => a.teacher_id === tRow.id) : allAsg);
    setStudents(st.data || []);
    setEnrollments(enr.data || []);
    setExams(exList.filter((e) => e.status !== 'archived'));
    setExamSubjects(exSubList);
    setExamComponents(compList);
    setHomeworks(hw.data || []);
    setSummaries(sumRes.data || []);
    setAttendanceCorrections(corrRes.data || []);
    setNotices(noticeRes.data || []);
    setRoutines(dlRes.data || []);
    if (settingsRes.data) setSchoolSettings(settingsRes.data);

    const curSes = sesList.find((s) => s.is_current) || sesList[0];
    if (curSes) setSelectedSessionId((p) => p || curSes.id);
    if (clsList[0]) {
      setSelectedClassId((p) => p || clsList[0].id);
      setHwForm((p) => ({ ...p, class_id: p.class_id || clsList[0].id }));
    }
    if (subList[0]) {
      setHwForm((p) => ({ ...p, subject_id: p.subject_id || subList[0].id }));
    }
  }, []);

  const reloadTeacherData = useCallback(async () => {
    try {
      const ses = await getCurrentPortalSession();
      if (ses) {
        setSession(ses);
        await loadTeacherData(ses.user.id);
        return;
      }
      if (session?.user?.id) {
        await loadTeacherData(session.user.id);
      }
    } catch {
      if (session?.user?.id) {
        await loadTeacherData(session.user.id);
      }
    }
  }, [session, loadTeacherData]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!isSupabaseConfigured) {
          return;
        }
        const ses = await getCurrentPortalSession();
        if (!active) return;
        if (
          !ses ||
          (ses.role !== 'teacher' &&
            !ses.roles.some((r) => ['super_admin', 'admin', 'supervisor', 'editor'].includes(r)))
        ) {
          router.replace('/portal/login');
          return;
        }
        setSession(ses);
        await loadTeacherData(ses.user.id);
      } catch {
        if (active) router.replace('/portal/login');
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router, loadTeacherData]);

  const authorizedExamSubjectMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const ex of exams) {
      const allowedSubIds = new Set<string>();
      const exSubs = examSubjects.filter((es) => es.exam_id === ex.id);

      if (isAdminUser) {
        if (exSubs.length > 0) {
          exSubs.forEach((es) => allowedSubIds.add(es.subject_id));
        } else {
          subjects.forEach((s) => allowedSubIds.add(s.id));
        }
      } else if (teacherProfile) {
        for (const es of exSubs) {
          if (es.teacher_id === teacherProfile.id) {
            allowedSubIds.add(es.subject_id);
          }
        }
        for (const a of assignments) {
          if (
            a.teacher_id === teacherProfile.id &&
            a.session_id === ex.session_id &&
            a.class_id === ex.class_id &&
            (!ex.section_id || !a.section_id || a.section_id === ex.section_id)
          ) {
            if (exSubs.length === 0 || exSubs.some((es) => es.subject_id === a.subject_id)) {
              allowedSubIds.add(a.subject_id);
            }
          }
        }
      }
      if (allowedSubIds.size > 0) {
        map.set(ex.id, allowedSubIds);
      }
    }
    return map;
  }, [exams, examSubjects, assignments, subjects, teacherProfile, isAdminUser]);

  const accessibleExams = useMemo(
    () => exams.filter((ex) => authorizedExamSubjectMap.has(ex.id)),
    [exams, authorizedExamSubjectMap]
  );

  const effectiveExamId = useMemo(() => {
    if (selectedExamId && accessibleExams.some((e) => e.id === selectedExamId)) {
      return selectedExamId;
    }
    return accessibleExams[0]?.id || '';
  }, [selectedExamId, accessibleExams]);

  const currentExam = useMemo(
    () => accessibleExams.find((e) => e.id === effectiveExamId) || null,
    [accessibleExams, effectiveExamId]
  );

  const accessibleSubjectsForExam = useMemo(() => {
    if (!currentExam) return [];
    const allowed = authorizedExamSubjectMap.get(currentExam.id);
    if (!allowed) return [];
    return subjects.filter((s) => allowed.has(s.id));
  }, [currentExam, authorizedExamSubjectMap, subjects]);

  const effectiveSubjectId = useMemo(() => {
    if (selectedSubjectId && accessibleSubjectsForExam.some((s) => s.id === selectedSubjectId)) {
      return selectedSubjectId;
    }
    return accessibleSubjectsForExam[0]?.id || '';
  }, [selectedSubjectId, accessibleSubjectsForExam]);

  const currentExamSubject = useMemo(
    () =>
      examSubjects.find(
        (es) => es.exam_id === effectiveExamId && es.subject_id === effectiveSubjectId
      ) || null,
    [examSubjects, effectiveExamId, effectiveSubjectId]
  );

  const activeComponents = useMemo(() => {
    if (!currentExamSubject) return [];
    return examComponents
      .filter((c) => c.exam_subject_id === currentExamSubject.id)
      .sort((a, b) => a.display_order - b.display_order);
  }, [examComponents, currentExamSubject]);

  const subjectFullMarks = useMemo(() => {
    const sub = subjects.find((s) => s.id === effectiveSubjectId);
    return Number(currentExamSubject?.full_marks ?? sub?.full_marks ?? 100);
  }, [currentExamSubject, subjects, effectiveSubjectId]);

  const subjectPassMarks = useMemo(() => {
    const sub = subjects.find((s) => s.id === effectiveSubjectId);
    return Number(currentExamSubject?.pass_marks ?? sub?.pass_marks ?? 33);
  }, [currentExamSubject, subjects, effectiveSubjectId]);

  const isMarksLocked = useMemo(() => {
    if (!currentExam) return true;
    if (isAdminUser) return false;
    if (currentExamSubject?.marks_status === 'reopened') return false;
    if (
      currentExam.is_locked ||
      ['approved', 'published', 'archived', 'withdrawn'].includes(currentExam.status)
    ) {
      return true;
    }
    if (
      currentExamSubject &&
      ['submitted', 'locked', 'approved'].includes(currentExamSubject.marks_status)
    ) {
      return true;
    }
    return false;
  }, [currentExam, currentExamSubject, isAdminUser]);

  const classEnrollments = useMemo(
    () =>
      enrollments
        .filter((e) => e.session_id === selectedSessionId && e.class_id === selectedClassId)
        .sort((a, b) => a.roll_number - b.roll_number),
    [enrollments, selectedSessionId, selectedClassId]
  );

  useEffect(() => {
    if (!selectedSessionId || !selectedClassId) return;
    let active = true;
    (async () => {
      const { data } = await (supabase.from('attendance_records') as any)
        .select('*')
        .eq('session_id', selectedSessionId)
        .eq('class_id', selectedClassId)
        .order('attendance_date', { ascending: false });
      if (active) setAttendanceRecords(data || []);
    })();
    return () => {
      active = false;
    };
  }, [selectedSessionId, selectedClassId]);

  const attDraft = useMemo(() => {
    const next: Record<string, 'present' | 'absent' | 'late' | 'excused'> = {};
    for (const enr of classEnrollments) {
      const overrideKey = `${attDate}:${enr.student_id}`;
      if (attOverrides[overrideKey]) {
        next[enr.student_id] = attOverrides[overrideKey];
      } else {
        const existing = attendanceRecords.find(
          (r) => r.student_id === enr.student_id && r.attendance_date === attDate
        );
        next[enr.student_id] = existing?.status || 'present';
      }
    }
    return next;
  }, [classEnrollments, attendanceRecords, attDate, attOverrides]);

  const refreshExamMarks = useCallback(async (examId: string, subjectId: string) => {
    if (!examId || !subjectId) return;
    const headers = await getAuthHeaders();
    const res = await fetch(
      `/api/erp/exams/marks?examId=${encodeURIComponent(examId)}&subjectId=${encodeURIComponent(subjectId)}`,
      { headers }
    );
    if (!res.ok) return;
    const json = await res.json();
    setMarks(json.marks || []);
    if (Array.isArray(json.examSubjects)) {
      setExamSubjects((prev) => {
        const others = prev.filter((es) => es.exam_id !== examId);
        return [...others, ...json.examSubjects];
      });
    }
    if (Array.isArray(json.components)) {
      setExamComponents((prev) => {
        const newIds = new Set((json.examSubjects || []).map((s: any) => s.id));
        const others = prev.filter((c) => !newIds.has(c.exam_subject_id));
        return [...others, ...json.components];
      });
    }
  }, []);

  useEffect(() => {
    if (!effectiveExamId || !effectiveSubjectId) return;
    let active = true;
    (async () => {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/erp/exams/marks?examId=${encodeURIComponent(effectiveExamId)}&subjectId=${encodeURIComponent(effectiveSubjectId)}`,
        { headers }
      );
      if (!active || !res.ok) return;
      const json = await res.json();
      if (!active) return;
      setMarks(json.marks || []);
    })();
    return () => {
      active = false;
    };
  }, [effectiveExamId, effectiveSubjectId]);

  const examEnrollments = useMemo(() => {
    if (!currentExam) return [];
    return enrollments
      .filter(
        (e) =>
          e.session_id === currentExam.session_id &&
          e.class_id === currentExam.class_id &&
          (!currentExam.section_id || e.section_id === currentExam.section_id)
      )
      .sort((a, b) => a.roll_number - b.roll_number);
  }, [enrollments, currentExam]);

  const markDraft = useMemo(() => {
    if (!currentExam || !effectiveSubjectId) return {};
    const next: Record<string, MarkRowDraft> = {};
    for (const enr of examEnrollments) {
      const overrideKey = `${effectiveExamId}:${effectiveSubjectId}:${enr.student_id}`;
      if (markOverrides[overrideKey]) {
        next[enr.student_id] = markOverrides[overrideKey];
      } else {
        const existing = marks.find(
          (m) => m.student_id === enr.student_id && m.subject_id === effectiveSubjectId
        );
        const compMap: Record<string, string> = {};
        if (activeComponents.length > 0) {
          for (const comp of activeComponents) {
            const rawVal =
              existing?.component_scores?.[comp.id] ??
              existing?.component_scores?.[comp.component_type] ??
              (comp.component_type === 'written' || comp.component_type === 'theory'
                ? existing?.written_marks
                : comp.component_type === 'mcq'
                ? existing?.mcq_marks
                : comp.component_type === 'practical'
                ? existing?.practical_marks
                : 0);
            compMap[comp.id] = String(rawVal ?? 0);
          }
        }
        const attStatus: MarkAttendanceStatus =
          existing?.attendance_status || (existing?.is_absent ? 'absent' : 'present');
        next[enr.student_id] = {
          written: existing ? String(existing.written_marks) : '0',
          mcq: existing ? String(existing.mcq_marks) : '0',
          practical: existing ? String(existing.practical_marks) : '0',
          componentScores: compMap,
          attendance_status: attStatus,
          remarks: existing?.remarks || '',
        };
      }
    }
    return next;
  }, [
    currentExam,
    effectiveExamId,
    effectiveSubjectId,
    examEnrollments,
    marks,
    markOverrides,
    activeComponents,
  ]);

  const computeRowTotal = useCallback(
    (d: MarkRowDraft): { total: number; invalidReason: string | null } => {
      if (d.attendance_status !== 'present') {
        return { total: 0, invalidReason: null };
      }
      if (activeComponents.length > 0) {
        let sum = 0;
        for (const comp of activeComponents) {
          const val = Number(d.componentScores[comp.id] || 0);
          if (Number.isNaN(val) || val < 0 || val > Number(comp.full_marks)) {
            return {
              total: sum,
              invalidReason: `${comp.title_bn} (0–${comp.full_marks})`,
            };
          }
          sum += val;
        }
        if (sum > subjectFullMarks) {
          return { total: sum, invalidReason: `মোট > ${subjectFullMarks}` };
        }
        return { total: sum, invalidReason: null };
      }
      const w = Number(d.written || 0);
      const m = Number(d.mcq || 0);
      const p = Number(d.practical || 0);
      if (w < 0 || m < 0 || p < 0) {
        return { total: 0, invalidReason: 'ঋণাত্মক নম্বর অনুমোদিত নয়' };
      }
      const sum = w + m + p;
      if (sum > subjectFullMarks) {
        return { total: sum, invalidReason: `মোট > ${subjectFullMarks}` };
      }
      return { total: sum, invalidReason: null };
    },
    [activeComponents, subjectFullMarks]
  );

  const hasValidationErrors = useMemo(() => {
    return examEnrollments.some((enr) => {
      const d = markDraft[enr.student_id];
      return d ? Boolean(computeRowTotal(d).invalidReason) : false;
    });
  }, [examEnrollments, markDraft, computeRowTotal]);

  const persistMarks = useCallback(
    async (mode: 'draft' | 'submit', isAuto = false) => {
      if (!effectiveExamId || !effectiveSubjectId || examEnrollments.length === 0) return;
      if (isMarksLocked) {
        if (!isAuto) showToast('এই বিষয়ের নম্বর লক করা আছে।');
        return;
      }
      if (hasValidationErrors) {
        if (!isAuto) showToast('কিছু শিক্ষার্থীর নম্বর অনুমোদিত পূর্ণমানের বাইরে রয়েছে।');
        return;
      }

      if (isAuto) setAutoSaveState('saving');
      else setSavingMarks(true);

      try {
        const entries = examEnrollments.map((enr) => {
          const d = markDraft[enr.student_id] || {
            written: '0',
            mcq: '0',
            practical: '0',
            componentScores: {},
            attendance_status: 'present' as MarkAttendanceStatus,
            remarks: '',
          };
          const isPresent = d.attendance_status === 'present';
          const compScoresPayload: Record<string, number> = {};
          if (activeComponents.length > 0) {
            for (const comp of activeComponents) {
              compScoresPayload[comp.id] = isPresent ? Number(d.componentScores[comp.id] || 0) : 0;
            }
          }
          return {
            student_id: enr.student_id,
            enrollment_id: enr.id,
            written_marks: isPresent ? Number(d.written || 0) : 0,
            mcq_marks: isPresent ? Number(d.mcq || 0) : 0,
            practical_marks: isPresent ? Number(d.practical || 0) : 0,
            component_scores: activeComponents.length > 0 ? compScoresPayload : undefined,
            attendance_status: d.attendance_status,
            remarks: d.remarks?.trim() || null,
          };
        });

        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/exams/marks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            examId: effectiveExamId,
            subjectId: effectiveSubjectId,
            mode,
            entries,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to save marks');

        setDirtyScopeKey(null);
        setLastSavedAt(new Date().toLocaleTimeString('en-GB', { hour12: false }));
        setAutoSaveState('saved');

        await refreshExamMarks(effectiveExamId, effectiveSubjectId);
        if (mode === 'submit') {
          setConfirmSubmitOpen(false);
          showToast('নম্বর চূড়ান্তভাবে জমা ও লক করা হয়েছে। ফলাফল অনুমোদনের জন্য প্রস্তুত।');
          if (session) await loadTeacherData(session.user.id);
        } else if (!isAuto) {
          showToast('খসড়া নম্বর সংরক্ষণ সম্পন্ন হয়েছে।');
        }
      } catch (err: any) {
        if (isAuto) {
          setAutoSaveState('error');
        } else {
          showToast('নম্বর সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
        }
      } finally {
        if (!isAuto) setSavingMarks(false);
      }
    },
    [
      effectiveExamId,
      effectiveSubjectId,
      examEnrollments,
      isMarksLocked,
      hasValidationErrors,
      markDraft,
      activeComponents,
      refreshExamMarks,
      showToast,
      session,
      loadTeacherData,
    ]
  );

  const currentScopeKey = `${effectiveExamId}:${effectiveSubjectId}`;

  useEffect(() => {
    if (
      isMarksLocked ||
      dirtyScopeKey !== currentScopeKey ||
      hasValidationErrors ||
      examEnrollments.length === 0
    ) {
      return;
    }
    const timer = setTimeout(() => {
      persistMarks('draft', true);
    }, 2500);
    return () => clearTimeout(timer);
  }, [
    isMarksLocked,
    dirtyScopeKey,
    currentScopeKey,
    hasValidationErrors,
    examEnrollments.length,
    persistMarks,
  ]);

  const handleDownloadCsvTemplate = useCallback(() => {
    if (!currentExam || !effectiveSubjectId || examEnrollments.length === 0) return;
    const sub = subjects.find((s) => s.id === effectiveSubjectId);
    const compHeaders =
      activeComponents.length > 0
        ? activeComponents.map((c) => `${c.title_en} (Max ${c.full_marks})`)
        : ['Written', 'MCQ', 'Practical'];

    const headerRow = [
      'Roll',
      'Student_ID',
      'Student_Name',
      'Attendance_Status(present/absent/exempted/withheld)',
      ...compHeaders,
      'Remarks',
    ];

    const dataRows = examEnrollments.map((enr) => {
      const st = students.find((s) => s.id === enr.student_id);
      const d = markDraft[enr.student_id];
      const scores =
        activeComponents.length > 0
          ? activeComponents.map((c) => d?.componentScores[c.id] ?? '0')
          : [d?.written ?? '0', d?.mcq ?? '0', d?.practical ?? '0'];
      return [
        String(enr.roll_number),
        st?.student_code || '',
        `"${(st?.full_name_en || st?.full_name_bn || '').replace(/"/g, '""')}"`,
        d?.attendance_status || 'present',
        ...scores,
        `"${(d?.remarks || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csv = [headerRow.join(','), ...dataRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marks_${sub?.code || 'subject'}_${currentExam.name_en.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [currentExam, effectiveSubjectId, examEnrollments, subjects, activeComponents, students, markDraft]);

  const handleCsvImport = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 2) {
          showToast('CSV ফাইলে কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি।');
          return;
        }

        const rollMap = new Map<number, StudentEnrollment>(
          examEnrollments.map((e) => [e.roll_number, e])
        );
        const codeMap = new Map<string, StudentEnrollment>();
        for (const enr of examEnrollments) {
          const st = students.find((s) => s.id === enr.student_id);
          if (st?.student_code) codeMap.set(st.student_code.toUpperCase(), enr);
        }

        const nextOverrides: Record<string, MarkRowDraft> = {};
        let matched = 0;

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
          const rollNum = Number(cols[0]);
          const code = (cols[1] || '').toUpperCase();
          const enr = (code ? codeMap.get(code) : undefined) || rollMap.get(rollNum);
          if (!enr) continue;
          matched++;

          const rawAtt = (cols[3] || 'present').toLowerCase();
          const att: MarkAttendanceStatus =
            rawAtt === 'absent' || rawAtt === 'exempted' || rawAtt === 'withheld'
              ? rawAtt
              : 'present';

          const overrideKey = `${effectiveExamId}:${effectiveSubjectId}:${enr.student_id}`;
          if (activeComponents.length > 0) {
            const compScores: Record<string, string> = {};
            activeComponents.forEach((comp, idx) => {
              compScores[comp.id] = cols[4 + idx] || '0';
            });
            nextOverrides[overrideKey] = {
              written: '0',
              mcq: '0',
              practical: '0',
              componentScores: compScores,
              attendance_status: att,
              remarks: cols[4 + activeComponents.length] || '',
            };
          } else {
            nextOverrides[overrideKey] = {
              written: cols[4] || '0',
              mcq: cols[5] || '0',
              practical: cols[6] || '0',
              componentScores: {},
              attendance_status: att,
              remarks: cols[7] || '',
            };
          }
        }

        if (matched === 0) {
          showToast('CSV-এর রোল বা স্টুডেন্ট আইডি এই পরীক্ষার তালিকাভুক্ত শিক্ষার্থীদের সাথে মেলেনি।');
          return;
        }

        setMarkOverrides((prev) => ({ ...prev, ...nextOverrides }));
        setDirtyScopeKey(currentScopeKey);
        showToast(`CSV থেকে ${matched} জন শিক্ষার্থীর নম্বর লোড হয়েছে (স্বয়ংক্রিয় খসড়া সংরক্ষিত হচ্ছে)।`);
      } catch {
        showToast('CSV ফাইল পড়তে সমস্যা হয়েছে।');
      }
    },
    [examEnrollments, students, effectiveExamId, effectiveSubjectId, activeComponents, currentScopeKey, showToast]
  );

  const handleSaveAttendance = useCallback(async () => {
    if (!selectedSessionId || !selectedClassId || classEnrollments.length === 0) return;
    try {
      const rows = classEnrollments.map((enr) => ({
        session_id: selectedSessionId,
        class_id: selectedClassId,
        section_id: enr.section_id || null,
        student_id: enr.student_id,
        enrollment_id: enr.id,
        attendance_date: attDate,
        status: attDraft[enr.student_id] || 'present',
        marked_by: session?.user.id || null,
        updated_at: new Date().toISOString(),
      }));
      const { error } = await (supabase.from('attendance_records') as any).upsert(rows, {
        onConflict: 'student_id,attendance_date',
      });
      if (error) throw error;
      showToast('উপস্থিতি সংরক্ষণ সম্পন্ন হয়েছে।');
      const absentStudentIds = rows
        .filter((r) => r.status === 'absent')
        .map((r) => r.student_id);
      if (absentStudentIds.length > 0) {
        void (async () => {
          try {
            const headers = await getAuthHeaders();
            const clsLabel = classes.find((c) => c.id === selectedClassId)?.name_bn;
            await fetch('/api/erp/alerts/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...headers },
              body: JSON.stringify({
                eventType: 'absence',
                date: attDate,
                studentIds: absentStudentIds,
                classLabel: clsLabel,
              }),
            });
          } catch {
            // Non-blocking alert dispatch
          }
        })();
      }
      const { data } = await (supabase.from('attendance_records') as any)
        .select('*')
        .eq('session_id', selectedSessionId)
        .eq('class_id', selectedClassId)
        .order('attendance_date', { ascending: false });
      setAttendanceRecords(data || []);
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || ''));
    }
  }, [selectedSessionId, selectedClassId, classEnrollments, attDate, attDraft, session, classes, showToast]);

  const handleRequestCorrection = useCallback(
    async (
      record: AttendanceRecord,
      requestedStatus: 'present' | 'absent' | 'late' | 'excused'
    ) => {
      if (!correctionReason.trim()) {
        showToast('উপস্থিতি সংশোধনের কারণ লিখুন।');
        return;
      }
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/attendance/correction', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            attendanceId: record.id,
            requestedStatus,
            reason: correctionReason.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed');
        showToast('সংশোধন অনুরোধ অ্যাডমিনের কাছে পাঠানো হয়েছে।');
        setCorrectionReason('');
        await reloadTeacherData();
      } catch (err: any) {
        showToast('অনুরোধ ব্যর্থ: ' + (err?.message || ''));
      }
    },
    [correctionReason, showToast, reloadTeacherData]
  );

  const handleUploadHwAttachment = useCallback(
    async (file: File) => {
      setIsUploadingHw(true);
      try {
        const res = await uploadDocumentToStorage(file, 'homework');
        setHwForm((p) => ({ ...p, attachment_url: res.publicUrl }));
        showToast('ফাইল যুক্ত হয়েছে।');
      } catch (err: any) {
        showToast(err?.message || 'Upload error');
      } finally {
        setIsUploadingHw(false);
      }
    },
    [showToast]
  );

  const handleCreateHomework = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedSessionId || !hwForm.class_id || !hwForm.title_bn) return;
      try {
        const { error } = await (supabase.from('homework_assignments') as any).insert({
          session_id: selectedSessionId,
          class_id: hwForm.class_id,
          subject_id: hwForm.subject_id || null,
          teacher_id: teacherProfile?.id || null,
          title_bn: hwForm.title_bn.trim(),
          title_en: hwForm.title_bn.trim(),
          description: hwForm.description.trim() || hwForm.title_bn.trim(),
          due_date: hwForm.due_date,
          attachment_url: hwForm.attachment_url || null,
          status: 'published',
        });
        if (error) throw error;
        showToast('বাড়ির কাজ প্রকাশিত হয়েছে।');
        const createdHwTitle = hwForm.title_bn.trim();
        const createdHwClassId = hwForm.class_id;
        const createdHwDue = hwForm.due_date;
        void (async () => {
          try {
            const headers = await getAuthHeaders();
            const clsLabel = classes.find((c) => c.id === createdHwClassId)?.name_bn;
            await fetch('/api/erp/alerts/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...headers },
              body: JSON.stringify({
                eventType: 'homework',
                classId: createdHwClassId,
                classLabel: clsLabel,
                titleBn: createdHwTitle,
                dueDate: createdHwDue || undefined,
              }),
            });
          } catch {
            // Non-blocking alert dispatch
          }
        })();
        setHwForm((p) => ({ ...p, title_bn: '', description: '', attachment_url: '' }));
        await reloadTeacherData();
      } catch (err: any) {
        showToast('ত্রুটি: ' + (err?.message || ''));
      }
    },
    [selectedSessionId, hwForm, teacherProfile, classes, showToast, reloadTeacherData]
  );

  const handleCloseHomework = useCallback(
    async (hw: HomeworkAssignment) => {
      try {
        const nextStatus = hw.status === 'published' ? 'closed' : 'published';
        const { error } = await (supabase.from('homework_assignments') as any)
          .update({ status: nextStatus })
          .eq('id', hw.id);
        if (error) throw error;
        showToast(nextStatus === 'closed' ? 'বাড়ির কাজ বন্ধ করা হয়েছে।' : 'পুনরায় প্রকাশিত হয়েছে।');
        await reloadTeacherData();
      } catch (err: any) {
        showToast('ত্রুটি: ' + (err?.message || ''));
      }
    },
    [showToast, reloadTeacherData]
  );

  const handleSignOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    await supabase.auth.signOut();
    router.push('/portal/login');
  }, [router]);

  const value = useMemo<TeacherPortalContextValue>(
    () => ({
      session,
      checking,
      isAdminUser,
      toast,
      showToast,
      reloadTeacherData,
      handleSignOut,
      schoolSettings,
      teacherProfile,
      assignments,
      sessions,
      classes,
      sections,
      subjects,
      students,
      enrollments,
      exams,
      examSubjects,
      examComponents,
      marks,
      summaries,
      attendanceRecords,
      attendanceCorrections,
      homeworks,
      notices,
      routines,
      selectedSessionId,
      setSelectedSessionId,
      selectedClassId,
      setSelectedClassId,
      classEnrollments,
      attDate,
      setAttDate,
      attOverrides,
      setAttOverrides,
      attDraft,
      correctionReason,
      setCorrectionReason,
      handleSaveAttendance,
      handleRequestCorrection,
      accessibleExams,
      effectiveExamId,
      setSelectedExamId,
      currentExam,
      accessibleSubjectsForExam,
      effectiveSubjectId,
      setSelectedSubjectId,
      currentExamSubject,
      activeComponents,
      subjectFullMarks,
      subjectPassMarks,
      isMarksLocked,
      examEnrollments,
      markDraft,
      markOverrides,
      setMarkOverrides,
      dirtyScopeKey,
      setDirtyScopeKey,
      currentScopeKey,
      savingMarks,
      autoSaveState,
      lastSavedAt,
      confirmSubmitOpen,
      setConfirmSubmitOpen,
      hasValidationErrors,
      computeRowTotal,
      persistMarks,
      handleDownloadCsvTemplate,
      handleCsvImport,
      hwForm,
      setHwForm,
      isUploadingHw,
      handleUploadHwAttachment,
      handleCreateHomework,
      handleCloseHomework,
    }),
    [
      session,
      checking,
      isAdminUser,
      toast,
      showToast,
      reloadTeacherData,
      handleSignOut,
      schoolSettings,
      teacherProfile,
      assignments,
      sessions,
      classes,
      sections,
      subjects,
      students,
      enrollments,
      exams,
      examSubjects,
      examComponents,
      marks,
      summaries,
      attendanceRecords,
      attendanceCorrections,
      homeworks,
      notices,
      routines,
      selectedSessionId,
      selectedClassId,
      classEnrollments,
      attDate,
      attOverrides,
      attDraft,
      correctionReason,
      handleSaveAttendance,
      handleRequestCorrection,
      accessibleExams,
      effectiveExamId,
      currentExam,
      accessibleSubjectsForExam,
      effectiveSubjectId,
      currentExamSubject,
      activeComponents,
      subjectFullMarks,
      subjectPassMarks,
      isMarksLocked,
      examEnrollments,
      markDraft,
      markOverrides,
      dirtyScopeKey,
      currentScopeKey,
      savingMarks,
      autoSaveState,
      lastSavedAt,
      confirmSubmitOpen,
      hasValidationErrors,
      computeRowTotal,
      persistMarks,
      handleDownloadCsvTemplate,
      handleCsvImport,
      hwForm,
      isUploadingHw,
      handleUploadHwAttachment,
      handleCreateHomework,
      handleCloseHomework,
    ]
  );

  if (checking) {
    return (
      <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex items-center justify-center gap-2.5 text-xs font-medium">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>টিচার পোর্টাল লোড হচ্ছে...</span>
      </div>
    );
  }

  return <TeacherPortalContext.Provider value={value}>{children}</TeacherPortalContext.Provider>;
}
