'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { MarksheetModal } from './MarksheetModal';
import { AdminExamGradingPanel } from './AdminExamGradingPanel';
import { AdminExamReportsPanel } from './AdminExamReportsPanel';
import {
  erpBtnDanger,
  erpBtnDangerSoft,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpLabel,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTextarea,
  erpTh,
  erpThead,
  erpTr,
} from './ui/erp-styles';
import { EmptyState, StatCard, StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  ClassSection,
  ExamAssessmentComponent,
  ExamMarkRecord,
  ExamRecord,
  ExamResultSummary,
  ExamStatus,
  ExamSubjectConfig,
  ExamType,
  GradingScale,
  ResultAuditLogEntry,
  SchoolClass,
  StudentEnrollment,
  StudentRecord,
  SubjectItem,
} from '@/types/erp';

export type ExamsViewMode =
  | 'all'
  | 'exams'
  | 'marks'
  | 'approval'
  | 'published'
  | 'merit'
  | 'grading'
  | 'audit';

interface AdminErpExamsTabProps {
  onToast: (msg: string) => void;
  view?: ExamsViewMode;
}

const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  class_test: 'শ্রেণি পরীক্ষা (Class Test)',
  monthly: 'মাসিক (Monthly Test)',
  mid_term: 'মিড-টার্ম (Mid-Term)',
  half_yearly: 'অর্ধবার্ষিক (Half-Yearly)',
  pre_test: 'প্রাক-নির্বাচনী (Pre-Test)',
  test: 'নির্বাচনী (Test Exam)',
  final: 'ফাইনাল (Final)',
  annual: 'বার্ষিক (Annual)',
};

const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  draft: 'খসড়া (Draft)',
  marks_entry: 'নম্বর এন্ট্রি',
  submitted_for_approval: 'জমাকৃত (Submitted)',
  reviewed: 'পর্যালোচিত (Reviewed)',
  approved: 'অনুমোদিত (Approved)',
  published: 'প্রকাশিত (Published)',
  withdrawn: 'প্রত্যাহৃত (Withdrawn)',
  archived: 'সংরক্ষিত (Archived)',
};

interface DraftSubjectRow {
  subject_id: string;
  teacher_id: string;
  full_marks: number;
  pass_marks: number;
  is_optional: boolean;
  components: Array<{
    component_type: ExamAssessmentComponent['component_type'];
    title_bn: string;
    title_en: string;
    full_marks: number;
    pass_marks: number;
  }>;
}

export function AdminErpExamsTab({ onToast, view = 'all' }: AdminErpExamsTabProps) {
  const [subTab, setSubTab] = useState<'exams' | 'marks' | 'reports' | 'grading' | 'audit'>('exams');
  const effectiveView = view === 'all' ? subTab : view;

  const [loading, setLoading] = useState(true);

  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<Array<{ id: string; name_bn: string }>>([]);
  const [scales, setScales] = useState<GradingScale[]>([]);

  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [allExamSubjects, setAllExamSubjects] = useState<ExamSubjectConfig[]>([]);
  const [allComponents, setAllComponents] = useState<ExamAssessmentComponent[]>([]);
  const [recentAudit, setRecentAudit] = useState<ResultAuditLogEntry[]>([]);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [marks, setMarks] = useState<ExamMarkRecord[]>([]);
  const [summaries, setSummaries] = useState<ExamResultSummary[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterSessionId, setFilterSessionId] = useState('');
  const [filterClassId, setFilterClassId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'status'>('newest');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [draftOverrides, setDraftOverrides] = useState<
    Record<
      string,
      {
        written: string;
        mcq: string;
        practical: string;
        component_scores: Record<string, string>;
        attendance_status: 'present' | 'absent' | 'exempted' | 'withheld';
      }
    >
  >({});
  const [isSavingMarks, setIsSavingMarks] = useState(false);
  const [isProcessingWorkflow, setIsProcessingWorkflow] = useState(false);

  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examForm, setExamForm] = useState({
    session_id: '',
    class_id: '',
    section_id: '',
    name_bn: '',
    name_en: '',
    exam_type: 'half_yearly' as ExamType,
    grading_scale_id: '',
    start_date: '',
    end_date: '',
    result_publication_date: '',
    scheduled_publish_at: '',
    marks_deadline: '',
  });
  const [draftSubjects, setDraftSubjects] = useState<DraftSubjectRow[]>([]);
  const [savingExam, setSavingExam] = useState(false);

  const [reasonModal, setReasonModal] = useState<{
    action: 'withdraw' | 'reopen_subject';
    title: string;
    subjectId?: string;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishSchedule, setPublishSchedule] = useState('');
  const [publishAnnouncement, setPublishAnnouncement] = useState('');

  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionForm, setCorrectionForm] = useState({
    studentId: '',
    subjectId: '',
    written_marks: '0',
    mcq_marks: '0',
    practical_marks: '0',
    attendance_status: 'present' as 'present' | 'absent' | 'exempted' | 'withheld',
    reason: '',
  });

  const [marksheetTarget, setMarksheetTarget] = useState<ExamResultSummary | null>(null);
  const [deletingExam, setDeletingExam] = useState<ExamRecord | null>(null);
  const [isDeletingExam, setIsDeletingExam] = useState(false);

  const fetchAllExamDashboardData = useCallback(async () => {
    const headers = await getAuthHeaders();
    const [ses, cls, sec, sub, tch, st, enr, exApiRes, scaleApiRes] = await Promise.all([
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('class_sections') as any).select('*').order('name_en', { ascending: true }),
      (supabase.from('subjects') as any).select('*').order('code', { ascending: true }),
      (supabase.from('teachers') as any).select('id, name_bn').eq('is_active', true).order('serial_number', { ascending: true }),
      (supabase.from('students') as any).select('*'),
      (supabase.from('student_enrollments') as any).select('*').order('roll_number', { ascending: true }),
      fetch('/api/erp/exams', { headers }).then((r) => r.json()).catch(() => null),
      fetch('/api/erp/exams/grading-scales', { headers }).then((r) => r.json()).catch(() => null),
    ]);

    let exList = (exApiRes?.exams || []) as ExamRecord[];
    if (!exApiRes?.exams) {
      const { data: fallbackEx } = await (supabase.from('exams') as any)
        .select('*')
        .order('created_at', { ascending: false });
      exList = (fallbackEx || []) as ExamRecord[];
    }

    return {
      sesList: (ses.data || []) as AcademicSession[],
      clsList: (cls.data || []) as SchoolClass[],
      secList: (sec.data || []) as ClassSection[],
      subList: (sub.data || []) as SubjectItem[],
      tchList: (tch.data || []) as Array<{ id: string; name_bn: string }>,
      stList: (st.data || []) as StudentRecord[],
      enrList: (enr.data || []) as StudentEnrollment[],
      exList,
      exSubList: (exApiRes?.examSubjects || []) as ExamSubjectConfig[],
      compList: (exApiRes?.components || []) as ExamAssessmentComponent[],
      auditList: (exApiRes?.recentActivity || []) as ResultAuditLogEntry[],
      scaleList: (scaleApiRes?.scales || []) as GradingScale[],
    };
  }, []);

  const applyDashboardData = useCallback(
    (d: Awaited<ReturnType<typeof fetchAllExamDashboardData>>) => {
      setSessions(d.sesList);
      setClasses(d.clsList);
      setSections(d.secList);
      setSubjects(d.subList);
      setTeachers(d.tchList);
      setStudents(d.stList);
      setEnrollments(d.enrList);
      setExams(d.exList);
      setAllExamSubjects(d.exSubList);
      setAllComponents(d.compList);
      setRecentAudit(d.auditList);
      setScales(d.scaleList);

      if (d.exList[0]) {
        const preferred =
          view === 'published'
            ? d.exList.find((e) => e.status === 'published') || d.exList[0]
            : d.exList[0];
        setSelectedExamId((prev) => (prev && d.exList.some((e) => e.id === prev) ? prev : preferred.id));
      }
      if (d.subList[0]) {
        setSelectedSubjectId((prev) => prev || d.subList[0].id);
      }
    },
    [view]
  );

  const reloadDashboard = useCallback(async () => {
    try {
      const d = await fetchAllExamDashboardData();
      applyDashboardData(d);
    } catch (err: any) {
      onToast('পরীক্ষা তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
    }
  }, [fetchAllExamDashboardData, applyDashboardData, onToast]);

  const loadSelectedExamDetails = useCallback(async (examId: string) => {
    if (!examId) return;
    const [mRes, sRes] = await Promise.all([
      (supabase.from('exam_marks') as any).select('*').eq('exam_id', examId),
      (supabase.from('exam_results_summary') as any)
        .select('*')
        .eq('exam_id', examId)
        .order('merit_position', { ascending: true }),
    ]);
    setMarks(mRes.data || []);
    setSummaries(sRes.data || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAllExamDashboardData()
      .then((d) => {
        if (active) applyDashboardData(d);
      })
      .catch((err: any) => {
        if (active) onToast('পরীক্ষা মডিউল লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAllExamDashboardData, applyDashboardData, onToast]);

  useEffect(() => {
    if (!selectedExamId) return;
    let active = true;
    Promise.all([
      (supabase.from('exam_marks') as any).select('*').eq('exam_id', selectedExamId),
      (supabase.from('exam_results_summary') as any)
        .select('*')
        .eq('exam_id', selectedExamId)
        .order('merit_position', { ascending: true }),
    ]).then(([mRes, sRes]) => {
      if (!active) return;
      setMarks(mRes.data || []);
      setSummaries(sRes.data || []);
    });
    return () => {
      active = false;
    };
  }, [selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const selectedExamSubjects = useMemo(() => {
    if (!selectedExamId) return [];
    return allExamSubjects.filter((es) => es.exam_id === selectedExamId);
  }, [allExamSubjects, selectedExamId]);

  const availableSubjectsForSelectedExam = useMemo(() => {
    if (selectedExamSubjects.length > 0) {
      const configuredIds = new Set(selectedExamSubjects.map((es) => es.subject_id));
      return subjects.filter((s) => configuredIds.has(s.id));
    }
    return subjects;
  }, [selectedExamSubjects, subjects]);

  const activeSubjectId = useMemo(() => {
    if (availableSubjectsForSelectedExam.some((s) => s.id === selectedSubjectId)) {
      return selectedSubjectId;
    }
    return availableSubjectsForSelectedExam[0]?.id || selectedSubjectId;
  }, [availableSubjectsForSelectedExam, selectedSubjectId]);

  const activeExamSubjectConfig = useMemo(
    () => selectedExamSubjects.find((es) => es.subject_id === activeSubjectId) || null,
    [selectedExamSubjects, activeSubjectId]
  );

  const activeComponents = useMemo(() => {
    if (!activeExamSubjectConfig) return [];
    return allComponents.filter((c) => c.exam_subject_id === activeExamSubjectConfig.id);
  }, [allComponents, activeExamSubjectConfig]);

  const enrolledInSelectedExam = useMemo(() => {
    if (!selectedExam) return [];
    return enrollments.filter(
      (e) =>
        e.session_id === selectedExam.session_id &&
        e.class_id === selectedExam.class_id &&
        (!selectedExam.section_id || e.section_id === selectedExam.section_id)
    );
  }, [enrollments, selectedExam]);

  const draftMarks = useMemo(() => {
    if (!selectedExamId || !activeSubjectId) return {};
    const next: Record<
      string,
      {
        written: string;
        mcq: string;
        practical: string;
        component_scores: Record<string, string>;
        attendance_status: 'present' | 'absent' | 'exempted' | 'withheld';
      }
    > = {};

    for (const enr of enrolledInSelectedExam) {
      const key = `${selectedExamId}:${activeSubjectId}:${enr.student_id}`;
      if (draftOverrides[key]) {
        next[enr.student_id] = draftOverrides[key];
      } else {
        const existing = marks.find(
          (m) => m.student_id === enr.student_id && m.subject_id === activeSubjectId
        );
        const existingComp: Record<string, string> = {};
        if (existing?.component_scores) {
          for (const [ck, cv] of Object.entries(existing.component_scores)) {
            existingComp[ck] = String(cv);
          }
        }
        next[enr.student_id] = {
          written: existing ? String(existing.written_marks) : '0',
          mcq: existing ? String(existing.mcq_marks) : '0',
          practical: existing ? String(existing.practical_marks) : '0',
          component_scores: existingComp,
          attendance_status:
            existing?.attendance_status ||
            (existing?.is_exempted ? 'exempted' : existing?.is_absent ? 'absent' : 'present'),
        };
      }
    }
    return next;
  }, [selectedExamId, activeSubjectId, enrolledInSelectedExam, marks, draftOverrides]);

  const dashboardKpis = useMemo(() => {
    const activeExams = exams.filter((e) => e.status !== 'archived');
    const ongoing = activeExams.filter((e) => ['draft', 'marks_entry'].includes(e.status)).length;
    const pendingApproval = activeExams.filter((e) =>
      ['submitted_for_approval', 'reviewed', 'approved'].includes(e.status)
    ).length;
    const published = activeExams.filter((e) => e.status === 'published').length;
    const pendingSubjectCount = allExamSubjects.filter((es) =>
      ['pending', 'draft', 'reopened'].includes(es.marks_status)
    ).length;
    return {
      total: activeExams.length,
      ongoing,
      pendingApproval,
      published,
      pendingSubjectCount,
    };
  }, [exams, allExamSubjects]);

  const filteredExams = useMemo(() => {
    let list = [...exams];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (e) => e.name_bn.toLowerCase().includes(q) || e.name_en.toLowerCase().includes(q)
      );
    }
    if (filterSessionId) list = list.filter((e) => e.session_id === filterSessionId);
    if (filterClassId) list = list.filter((e) => e.class_id === filterClassId);
    if (filterStatus) list = list.filter((e) => e.status === filterStatus);

    if (sortBy === 'name') {
      list.sort((a, b) => a.name_bn.localeCompare(b.name_bn));
    } else if (sortBy === 'status') {
      list.sort((a, b) => a.status.localeCompare(b.status));
    } else {
      list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    }
    return list;
  }, [exams, searchQuery, filterSessionId, filterClassId, filterStatus, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredExams.length / PAGE_SIZE));
  const paginatedExams = filteredExams.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateExamModal = () => {
    const curSes = sessions.find((s) => s.is_current) || sessions[0];
    const defScale = scales.find((s) => s.is_default) || scales[0];
    setEditingExamId(null);
    setExamForm({
      session_id: curSes?.id || '',
      class_id: classes[0]?.id || '',
      section_id: '',
      name_bn: '',
      name_en: '',
      exam_type: 'half_yearly',
      grading_scale_id: defScale?.id || '',
      start_date: '',
      end_date: '',
      result_publication_date: '',
      scheduled_publish_at: '',
      marks_deadline: '',
    });
    setDraftSubjects(
      subjects.slice(0, 6).map((s) => ({
        subject_id: s.id,
        teacher_id: '',
        full_marks: s.full_marks || 100,
        pass_marks: s.pass_marks || 33,
        is_optional: Boolean(s.is_optional),
        components: [
          { component_type: 'written', title_bn: 'লিখিত / সৃজনশীল', title_en: 'Written', full_marks: 70, pass_marks: 23 },
          { component_type: 'mcq', title_bn: 'বহুনির্বাচনি (MCQ)', title_en: 'MCQ', full_marks: 30, pass_marks: 10 },
        ],
      }))
    );
    setExamModalOpen(true);
  };

  const openEditExamModal = (ex: ExamRecord) => {
    setEditingExamId(ex.id);
    setExamForm({
      session_id: ex.session_id,
      class_id: ex.class_id,
      section_id: ex.section_id || '',
      name_bn: ex.name_bn,
      name_en: ex.name_en,
      exam_type: ex.exam_type,
      grading_scale_id: ex.grading_scale_id || '',
      start_date: ex.start_date || '',
      end_date: ex.end_date || '',
      result_publication_date: ex.result_publication_date || '',
      scheduled_publish_at: ex.scheduled_publish_at ? ex.scheduled_publish_at.slice(0, 16) : '',
      marks_deadline: ex.marks_deadline ? ex.marks_deadline.slice(0, 16) : '',
    });

    const exSubs = allExamSubjects.filter((es) => es.exam_id === ex.id);
    setDraftSubjects(
      exSubs.map((es) => ({
        subject_id: es.subject_id,
        teacher_id: es.teacher_id || '',
        full_marks: Number(es.full_marks),
        pass_marks: Number(es.pass_marks),
        is_optional: Boolean(es.is_optional),
        components: allComponents
          .filter((c) => c.exam_subject_id === es.id)
          .map((c) => ({
            component_type: c.component_type,
            title_bn: c.title_bn,
            title_en: c.title_en,
            full_marks: Number(c.full_marks),
            pass_marks: Number(c.pass_marks),
          })),
      }))
    );
    setExamModalOpen(true);
  };

  const handleSaveExamConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExam(true);
    try {
      const headers = await getAuthHeaders();
      const payload: Record<string, any> = {
        ...(editingExamId ? { id: editingExamId } : {}),
        session_id: examForm.session_id,
        class_id: examForm.class_id,
        section_id: examForm.section_id || null,
        name_bn: examForm.name_bn.trim(),
        name_en: (examForm.name_en || examForm.name_bn).trim(),
        exam_type: examForm.exam_type,
        grading_scale_id: examForm.grading_scale_id || null,
        start_date: examForm.start_date || null,
        end_date: examForm.end_date || null,
        result_publication_date: examForm.result_publication_date || null,
        scheduled_publish_at: examForm.scheduled_publish_at
          ? new Date(examForm.scheduled_publish_at).toISOString()
          : null,
        marks_deadline: examForm.marks_deadline ? new Date(examForm.marks_deadline).toISOString() : null,
        subjects: draftSubjects.map((s, idx) => ({
          subject_id: s.subject_id,
          teacher_id: s.teacher_id || null,
          full_marks: Number(s.full_marks),
          pass_marks: Number(s.pass_marks),
          is_optional: s.is_optional,
          display_order: idx,
          components: s.components,
        })),
      };

      const res = await fetch('/api/erp/exams', {
        method: editingExamId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save exam');

      onToast(editingExamId ? '✓ পরীক্ষার কনফিগারেশন আপডেট হয়েছে' : '✓ নতুন পরীক্ষা তৈরি হয়েছে');
      setExamModalOpen(false);
      await reloadDashboard();
      if (json.exam?.id) setSelectedExamId(json.exam.id);
    } catch (err: any) {
      onToast('পরীক্ষা সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setSavingExam(false);
    }
  };

  const handleSaveMarks = async (mode: 'draft' | 'submit') => {
    if (!selectedExam || !activeSubjectId || enrolledInSelectedExam.length === 0) return;
    setIsSavingMarks(true);
    try {
      const headers = await getAuthHeaders();
      const entries = enrolledInSelectedExam.map((enr) => {
        const d = draftMarks[enr.student_id] || {
          written: '0',
          mcq: '0',
          practical: '0',
          component_scores: {},
          attendance_status: 'present' as const,
        };
        const compNums: Record<string, number> = {};
        if (activeComponents.length > 0) {
          for (const c of activeComponents) {
            compNums[c.id] =
              d.attendance_status === 'present'
                ? Number(d.component_scores?.[c.id] ?? d.component_scores?.[c.component_type] ?? 0)
                : 0;
          }
        }
        return {
          student_id: enr.student_id,
          enrollment_id: enr.id,
          written_marks: d.attendance_status === 'present' ? Number(d.written || 0) : 0,
          mcq_marks: d.attendance_status === 'present' ? Number(d.mcq || 0) : 0,
          practical_marks: d.attendance_status === 'present' ? Number(d.practical || 0) : 0,
          component_scores: compNums,
          attendance_status: d.attendance_status,
        };
      });

      const res = await fetch('/api/erp/exams/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          examId: selectedExam.id,
          subjectId: activeSubjectId,
          mode,
          entries,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Marks save error');

      onToast(
        mode === 'submit'
          ? `✓ ${json.savedCount} জন শিক্ষার্থীর নম্বর জমা ও লক করা হয়েছে`
          : `✓ ${json.savedCount} জন শিক্ষার্থীর খসড়া নম্বর সংরক্ষিত হয়েছে`
      );
      await reloadDashboard();
      await loadSelectedExamDetails(selectedExam.id);
    } catch (err: any) {
      onToast('নম্বর সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsSavingMarks(false);
    }
  };

  const handleWorkflowAction = async (
    action: string,
    extra: Record<string, unknown> = {}
  ) => {
    if (!selectedExam) return;
    setIsProcessingWorkflow(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/exams/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ examId: selectedExam.id, action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Workflow error');

      onToast(
        `✓ সম্পন্ন (${json.status})${
          json.studentsEvaluated !== undefined ? ` · মূল্যায়িত: ${json.studentsEvaluated} জন` : ''
        }${json.missingMarksCount ? ` · বাকি এন্ট্রি: ${json.missingMarksCount} টি` : ''}`
      );
      await reloadDashboard();
      await loadSelectedExamDetails(selectedExam.id);
    } catch (err: any) {
      onToast('অপারেশন ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsProcessingWorkflow(false);
    }
  };

  const handleExportMarksTemplateCsv = () => {
    if (!selectedExam || !activeSubjectId) return;
    const sub = subjects.find((s) => s.id === activeSubjectId);
    const lines = ['student_code,roll_number,student_name,status,written,mcq,practical'];
    for (const enr of enrolledInSelectedExam) {
      const st = students.find((s) => s.id === enr.student_id);
      const d = draftMarks[enr.student_id];
      lines.push(
        [
          st?.student_code || '',
          enr.roll_number,
          `"${String(st?.full_name_bn || '').replace(/"/g, '""')}"`,
          d?.attendance_status || 'present',
          d?.written || '0',
          d?.mcq || '0',
          d?.practical || '0',
        ].join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marks-${sub?.code || 'subject'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportMarksCsv = async (file: File) => {
    if (!selectedExam || !activeSubjectId) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) return;

      const byCode = new Map<string, string>();
      for (const enr of enrolledInSelectedExam) {
        const st = students.find((s) => s.id === enr.student_id);
        if (st?.student_code) byCode.set(st.student_code.toUpperCase(), enr.student_id);
      }

      const updates: typeof draftOverrides = {};
      let matched = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const code = (cols[0] || '').toUpperCase();
        const studentId = byCode.get(code);
        if (!studentId) continue;
        matched++;
        const stVal = (cols[3] || 'present').toLowerCase();
        const status = ['present', 'absent', 'exempted', 'withheld'].includes(stVal)
          ? (stVal as 'present' | 'absent' | 'exempted' | 'withheld')
          : 'present';
        updates[`${selectedExam.id}:${activeSubjectId}:${studentId}`] = {
          attendance_status: status,
          written: cols[4] || '0',
          mcq: cols[5] || '0',
          practical: cols[6] || '0',
          component_scores: {},
        };
      }
      setDraftOverrides((prev) => ({ ...prev, ...updates }));
      onToast(`✓ CSV থেকে ${matched} জন শিক্ষার্থীর নম্বর লোড হয়েছে — সংরক্ষণ বাটনে ক্লিক করুন`);
    } catch {
      onToast('CSV ফাইল পড়তে সমস্যা হয়েছে।');
    }
  };

  if (loading) {
    return (
      <div className={`${erpCard} py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2`}>
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>পরীক্ষা ও ফলাফল ড্যাশবোর্ড লোড হচ্ছে...</span>
      </div>
    );
  }

  const modalClassSections = sections.filter((s) => s.class_id === examForm.class_id);
  const showExamSelector = ['marks', 'approval', 'published', 'reports', 'merit'].includes(effectiveView);

  return (
    <div className="space-y-5">
      {/* Examination KPI Strip */}
      {(view === 'all' || view === 'exams' || view === 'approval' || view === 'published') && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <StatCard label="মোট পরীক্ষা" value={`${dashboardKpis.total} টি`} icon={Award} />
          <StatCard label="নম্বর এন্ট্রি চলমান" value={`${dashboardKpis.ongoing} টি`} icon={FileSpreadsheet} tone="amber" />
          <StatCard label="বাকি বিষয়-নম্বর" value={`${dashboardKpis.pendingSubjectCount} টি`} icon={AlertTriangle} tone="red" />
          <StatCard label="অনুমোদনের অপেক্ষায়" value={`${dashboardKpis.pendingApproval} টি`} icon={CheckCircle2} tone="slate" />
          <StatCard label="প্রকাশিত ফলাফল" value={`${dashboardKpis.published} টি`} icon={Send} tone="green" />
        </div>
      )}

      {/* Sub-navigation only when view === 'all' */}
      {view === 'all' && (
        <div className={`${erpCard} p-3 flex flex-wrap items-center justify-between gap-2`}>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'exams', label: 'পরীক্ষা কনফিগারেশন', icon: Award },
              { id: 'marks', label: 'নম্বর পর্যালোচনা ও প্রকাশ', icon: FileSpreadsheet },
              { id: 'reports', label: 'মেধাতালিকা ও ট্যাবুলেশন', icon: BarChart3 },
              { id: 'grading', label: 'গ্রেডিং নীতিমালা', icon: SlidersHorizontal },
              { id: 'audit', label: 'ফলাফল অডিট লগ', icon: History },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id as any)}
                  className={subTab === item.id ? erpBtnPrimary : erpBtnSecondary}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button type="button" onClick={openCreateExamModal} className={erpBtnPrimary}>
            <Plus className="w-3.5 h-3.5" />
            <span>নতুন পরীক্ষা তৈরি</span>
          </button>
        </div>
      )}

      {/* Active Exam Selector & Workflow Bar */}
      {showExamSelector && exams.length > 0 && (
        <div className={`${erpCard} p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-[#64748B] font-semibold">নির্বাচিত পরীক্ষা:</span>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className={`${erpSelect} font-semibold`}
            >
              {(effectiveView === 'published'
                ? exams.filter((e) => e.status === 'published' || e.id === selectedExamId)
                : exams
              ).map((ex) => {
                const cls = classes.find((c) => c.id === ex.class_id);
                const ses = sessions.find((s) => s.id === ex.session_id);
                return (
                  <option key={ex.id} value={ex.id}>
                    {ex.name_bn} — {cls?.name_bn} ({ses?.name}) [{ex.status}]
                  </option>
                );
              })}
            </select>
            {selectedExam && (
              <StatusBadge tone={getSemanticTone(selectedExam.status)}>
                {EXAM_STATUS_LABELS[selectedExam.status] || selectedExam.status}
              </StatusBadge>
            )}
          </div>

          {selectedExam && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isProcessingWorkflow || selectedExam.status === 'published'}
                onClick={() => handleWorkflowAction('calculate')}
                className={erpBtnSecondary}
              >
                GPA ও মেধা হিসাব
              </button>
              <button
                type="button"
                disabled={isProcessingWorkflow || selectedExam.status === 'published'}
                onClick={() => handleWorkflowAction('review')}
                className={erpBtnSecondary}
              >
                পর্যালোচনা (Review)
              </button>
              <button
                type="button"
                disabled={isProcessingWorkflow || selectedExam.status === 'published'}
                onClick={() => handleWorkflowAction('approve')}
                className={erpBtnSecondary}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                <span>অনুমোদন</span>
              </button>
              <button
                type="button"
                disabled={isProcessingWorkflow}
                onClick={() => setPublishModalOpen(true)}
                className={erpBtnPrimary}
              >
                <Send className="w-3.5 h-3.5" />
                <span>ফলাফল প্রকাশ</span>
              </button>
              {selectedExam.status === 'published' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCorrectionForm((p) => ({
                        ...p,
                        studentId: summaries[0]?.student_id || '',
                        subjectId: activeSubjectId,
                        reason: '',
                      }));
                      setCorrectionModalOpen(true);
                    }}
                    className={erpBtnSecondary}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>সংশোধন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionReason('');
                      setReasonModal({
                        action: 'withdraw',
                        title: 'প্রকাশিত ফলাফল প্রত্যাহারের কারণ লিখুন',
                      });
                    }}
                    className={erpBtnDangerSoft}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>প্রত্যাহার</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW: EXAMINATION LIST & CONFIGURATION */}
      {effectiveView === 'exams' && (
        <div className="space-y-4">
          <div className={`${erpCard} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="পরীক্ষার নাম দিয়ে খুঁজুন..."
                className={`${erpInput} pl-9`}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={filterSessionId}
                onChange={(e) => {
                  setFilterSessionId(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="">সকল শিক্ষাবর্ষ</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select
                value={filterClassId}
                onChange={(e) => {
                  setFilterClassId(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="">সকল শ্রেণি</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name_bn}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="">সকল অবস্থা</option>
                {Object.entries(EXAM_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className={erpSelect}
              >
                <option value="newest">নতুন থেকে পুরাতন</option>
                <option value="name">নাম অনুসারে</option>
                <option value="status">অবস্থা অনুসারে</option>
              </select>
              <button type="button" onClick={openCreateExamModal} className={erpBtnPrimary}>
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন পরীক্ষা</span>
              </button>
            </div>
          </div>

          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>পরীক্ষা</th>
                  <th className={erpTh}>শ্রেণি ও শিক্ষাবর্ষ</th>
                  <th className={erpTh}>ধরন</th>
                  <th className={`${erpTh} text-center`}>নির্ধারিত বিষয়</th>
                  <th className={erpTh}>তারিখ</th>
                  <th className={erpTh}>অবস্থা</th>
                  <th className={`${erpTh} text-right`}>ব্যবস্থাপনা</th>
                </tr>
              </thead>
              <tbody>
                {paginatedExams.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B] text-xs">
                      কোনো পরীক্ষা পাওয়া যায়নি। &ldquo;নতুন পরীক্ষা&rdquo; বাটনে ক্লিক করে শুরু করুন।
                    </td>
                  </tr>
                ) : (
                  paginatedExams.map((ex) => {
                    const cls = classes.find((c) => c.id === ex.class_id);
                    const ses = sessions.find((s) => s.id === ex.session_id);
                    const sec = ex.section_id ? sections.find((x) => x.id === ex.section_id) : null;
                    const subCount = allExamSubjects.filter((es) => es.exam_id === ex.id).length;
                    const label = EXAM_STATUS_LABELS[ex.status] || ex.status;

                    return (
                      <tr key={ex.id} className={erpTr}>
                        <td className={erpTd}>
                          <div className="font-semibold text-[#172033]">{ex.name_bn}</div>
                          <div className="text-[11px] text-[#64748B]">{ex.name_en}</div>
                        </td>
                        <td className={`${erpTd} text-[#475569] tabular-nums`}>
                          {cls?.name_bn}
                          {sec ? ` (${sec.name_bn})` : ''} · <span className="font-mono">{ses?.name}</span>
                        </td>
                        <td className={`${erpTd} text-[#475569]`}>
                          {EXAM_TYPE_LABELS[ex.exam_type] || ex.exam_type}
                        </td>
                        <td className={`${erpTd} text-center font-mono font-bold text-[#172033] tabular-nums`}>
                          {subCount} টি
                        </td>
                        <td className={`${erpTd} text-[11px] text-[#64748B] font-mono tabular-nums`}>
                          {ex.start_date || '—'} {ex.end_date ? `→ ${ex.end_date}` : ''}
                        </td>
                        <td className={erpTd}>
                          <StatusBadge tone={getSemanticTone(ex.status)}>{label}</StatusBadge>
                        </td>
                        <td className={`${erpTd} text-right`}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditExamModal(ex)}
                              className={`${erpBtnSecondary} min-h-[32px] px-2.5 py-1`}
                              title="সম্পাদনা"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {ex.status !== 'archived' && ex.status !== 'published' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const headers = await getAuthHeaders();
                                  await fetch('/api/erp/exams', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json', ...headers },
                                    body: JSON.stringify({ id: ex.id, archive: true }),
                                  });
                                  onToast('✓ পরীক্ষাটি আর্কাইভ করা হয়েছে');
                                  reloadDashboard();
                                }}
                                className={`${erpBtnSecondary} min-h-[32px] px-2.5 py-1`}
                                title="আর্কাইভ"
                              >
                                <Archive className="w-3.5 h-3.5 text-[#D97706]" />
                              </button>
                            )}
                            {ex.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => setDeletingExam(ex)}
                                className={`${erpBtnDangerSoft} min-h-[32px] px-2.5 py-1`}
                                title="খসড়া মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className={`${erpCard} px-4 py-3 flex items-center justify-between text-xs`}>
              <span className="text-[#64748B] tabular-nums">
                পৃষ্ঠা {page} / {totalPages} · মোট {filteredExams.length} টি
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className={`${erpBtnSecondary} min-h-[34px] px-3 py-1`}
                >
                  পূর্ববর্তী
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className={`${erpBtnSecondary} min-h-[34px] px-3 py-1`}
                >
                  পরবর্তী
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW: MARKS REVIEW / APPROVAL / PUBLISHED */}
      {(effectiveView === 'marks' || effectiveView === 'approval' || effectiveView === 'published') && (
        selectedExam ? (
          <div className="space-y-5">
            {/* Subject Status Strip */}
            {selectedExamSubjects.length > 0 && effectiveView !== 'published' && (
              <div className={`${erpCard} p-4 space-y-2.5`}>
                <div className="text-xs font-bold text-[#172033]">নির্ধারিত বিষয়সমূহের নম্বর জমার অবস্থা</div>
                <div className="flex flex-wrap gap-2">
                  {selectedExamSubjects.map((es) => {
                    const s = subjects.find((x) => x.id === es.subject_id);
                    const isLocked = ['submitted', 'locked', 'approved'].includes(es.marks_status);
                    const isActive = activeSubjectId === es.subject_id;
                    return (
                      <div
                        key={es.id}
                        className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 text-xs ${
                          isActive
                            ? 'bg-[#F0FDF4] border-[#15803D] text-[#172033]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(es.subject_id)}
                          className="font-semibold cursor-pointer"
                        >
                          {s?.name_bn || 'Subject'} ({es.full_marks})
                        </button>
                        <StatusBadge tone={getSemanticTone(es.marks_status)}>
                          {es.marks_status}
                        </StatusBadge>
                        {isLocked && selectedExam.status !== 'published' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionReason('');
                              setReasonModal({
                                action: 'reopen_subject',
                                subjectId: es.subject_id,
                                title: `${s?.name_bn} — নম্বর এন্ট্রি পুনরায় খোলার কারণ লিখুন`,
                              });
                            }}
                            className="text-[#D97706] hover:text-[#B45309] cursor-pointer"
                            title="পুনরায় খুলুন"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Marks Entry / Verification Grid (hidden in 'published' view unless desired, kept focused) */}
            {effectiveView !== 'published' && (
              <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={activeSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className={`${erpSelect} font-semibold`}
                    >
                      {availableSubjectsForSelectedExam.map((s) => (
                        <option key={s.id} value={s.id}>{s.name_bn} ({s.code})</option>
                      ))}
                    </select>
                    <span className="text-xs text-[#64748B] tabular-nums">
                      শিক্ষার্থী: <strong className="text-[#172033]">{enrolledInSelectedExam.length} জন</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={handleExportMarksTemplateCsv} className={erpBtnSecondary}>
                      <Download className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>CSV টেমপ্লেট</span>
                    </button>
                    <label className={`${erpBtnSecondary} cursor-pointer`}>
                      <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>CSV আপলোড</span>
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImportMarksCsv(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveMarks('draft')}
                      disabled={isSavingMarks || enrolledInSelectedExam.length === 0 || selectedExam.status === 'published'}
                      className={erpBtnSecondary}
                    >
                      {isSavingMarks ? 'সংরক্ষণ...' : 'খসড়া সংরক্ষণ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarks('submit')}
                      disabled={isSavingMarks || enrolledInSelectedExam.length === 0 || selectedExam.status === 'published'}
                      className={erpBtnPrimary}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>জমা ও লক</span>
                    </button>
                  </div>
                </div>

                <div className={erpTableWrap}>
                  <table className={erpTable}>
                    <thead className={erpThead}>
                      <tr>
                        <th className={erpTh}>রোল</th>
                        <th className={erpTh}>শিক্ষার্থী</th>
                        <th className={erpTh}>অবস্থা</th>
                        {activeComponents.length > 0 ? (
                          activeComponents.map((c) => (
                            <th key={c.id} className={erpTh}>
                              {c.title_bn} <span className="text-[#15803D]">({c.full_marks})</span>
                            </th>
                          ))
                        ) : (
                          <>
                            <th className={erpTh}>লিখিত</th>
                            <th className={erpTh}>MCQ</th>
                            <th className={erpTh}>ব্যবহারিক</th>
                          </>
                        )}
                        <th className={`${erpTh} text-center`}>মোট / গ্রেড</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledInSelectedExam.map((enr) => {
                        const st = students.find((s) => s.id === enr.student_id);
                        const d = draftMarks[enr.student_id] || {
                          written: '0',
                          mcq: '0',
                          practical: '0',
                          component_scores: {},
                          attendance_status: 'present' as const,
                        };
                        const existingMark = marks.find(
                          (m) => m.student_id === enr.student_id && m.subject_id === activeSubjectId
                        );
                        const isDisabled = d.attendance_status !== 'present' || selectedExam.status === 'published';

                        return (
                          <tr key={enr.id} className={erpTr}>
                            <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                              #{enr.roll_number}
                            </td>
                            <td className={erpTd}>
                              <div className="font-semibold text-[#172033]">{st?.full_name_bn || 'Student'}</div>
                              <div className="text-[11px] text-[#64748B] font-mono tabular-nums">{st?.student_code}</div>
                            </td>
                            <td className={erpTd}>
                              <select
                                disabled={selectedExam.status === 'published'}
                                value={d.attendance_status}
                                onChange={(e: any) =>
                                  setDraftOverrides((prev) => ({
                                    ...prev,
                                    [`${selectedExamId}:${activeSubjectId}:${enr.student_id}`]: {
                                      ...d,
                                      attendance_status: e.target.value,
                                    },
                                  }))
                                }
                                className={`${erpSelect} min-h-[34px] py-1`}
                              >
                                <option value="present">উপস্থিত (Present)</option>
                                <option value="absent">অনুপস্থিত (Absent)</option>
                                <option value="exempted">অব্যাহতি (Exempted)</option>
                                <option value="withheld">স্থগিত (Withheld)</option>
                              </select>
                            </td>

                            {activeComponents.length > 0 ? (
                              activeComponents.map((c) => (
                                <td key={c.id} className={erpTd}>
                                  <input
                                    type="number"
                                    min={0}
                                    max={c.full_marks}
                                    step="0.5"
                                    disabled={isDisabled}
                                    value={d.component_scores?.[c.id] ?? d.component_scores?.[c.component_type] ?? '0'}
                                    onChange={(e) =>
                                      setDraftOverrides((prev) => ({
                                        ...prev,
                                        [`${selectedExamId}:${activeSubjectId}:${enr.student_id}`]: {
                                          ...d,
                                          component_scores: {
                                            ...d.component_scores,
                                            [c.id]: e.target.value,
                                          },
                                        },
                                      }))
                                    }
                                    className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                                  />
                                </td>
                              ))
                            ) : (
                              <>
                                <td className={erpTd}>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    disabled={isDisabled}
                                    value={d.written}
                                    onChange={(e) =>
                                      setDraftOverrides((prev) => ({
                                        ...prev,
                                        [`${selectedExamId}:${activeSubjectId}:${enr.student_id}`]: {
                                          ...d,
                                          written: e.target.value,
                                        },
                                      }))
                                    }
                                    className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                                  />
                                </td>
                                <td className={erpTd}>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    disabled={isDisabled}
                                    value={d.mcq}
                                    onChange={(e) =>
                                      setDraftOverrides((prev) => ({
                                        ...prev,
                                        [`${selectedExamId}:${activeSubjectId}:${enr.student_id}`]: {
                                          ...d,
                                          mcq: e.target.value,
                                        },
                                      }))
                                    }
                                    className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                                  />
                                </td>
                                <td className={erpTd}>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    disabled={isDisabled}
                                    value={d.practical}
                                    onChange={(e) =>
                                      setDraftOverrides((prev) => ({
                                        ...prev,
                                        [`${selectedExamId}:${activeSubjectId}:${enr.student_id}`]: {
                                          ...d,
                                          practical: e.target.value,
                                        },
                                      }))
                                    }
                                    className={`${erpInput} w-20 min-h-[34px] py-1 font-mono tabular-nums`}
                                  />
                                </td>
                              </>
                            )}

                            <td className={`${erpTd} text-center font-mono tabular-nums`}>
                              {existingMark ? (
                                <span className="font-bold text-[#15803D]">
                                  {existingMark.total_marks} ({existingMark.grade_letter || '—'})
                                </span>
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Calculated Summaries with Individual PDF Marksheet Button */}
            {summaries.length === 0 && effectiveView === 'published' ? (
              <EmptyState
                icon={Award}
                title="কোনো প্রকাশিত ফলাফল পাওয়া যায়নি"
                description="প্রথমে ফলাফল অনুমোদন ও প্রকাশ করুন, এরপর শিক্ষার্থীর ব্যক্তিগত মার্কশিট এখান থেকে দেখা যাবে।"
              />
            ) : summaries.length > 0 ? (
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-[#172033]">
                  হিসাবকৃত ফলাফল ও ব্যক্তিগত মার্কশিট ({summaries.length} জন)
                </h4>
                <div className={erpTableWrap}>
                  <table className={erpTable}>
                    <thead className={erpThead}>
                      <tr>
                        <th className={erpTh}>মেধাক্রম</th>
                        <th className={erpTh}>শিক্ষার্থী</th>
                        <th className={erpTh}>প্রাপ্ত / পূর্ণমান</th>
                        <th className={erpTh}>GPA</th>
                        <th className={erpTh}>গ্রেড</th>
                        <th className={erpTh}>অবস্থা</th>
                        <th className={`${erpTh} text-right`}>মার্কশিট</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaries.map((sum) => {
                        const st = students.find((s) => s.id === sum.student_id);
                        return (
                          <tr key={sum.id} className={erpTr}>
                            <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                              {sum.merit_position ? `#${sum.merit_position}` : '—'}
                            </td>
                            <td className={erpTd}>
                              <div className="font-semibold text-[#172033]">{st?.full_name_bn || 'Student'}</div>
                              {sum.correction_reason && (
                                <div className="text-[11px] text-[#D97706]">সংশোধিত: {sum.correction_reason}</div>
                              )}
                            </td>
                            <td className={`${erpTd} font-mono tabular-nums`}>
                              {sum.obtained_marks} / {sum.total_full_marks}
                            </td>
                            <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                              {Number(sum.gpa).toFixed(2)}
                            </td>
                            <td className={`${erpTd} font-bold`}>{sum.grade_letter}</td>
                            <td className={erpTd}>
                              <StatusBadge tone={getSemanticTone(sum.result_status)}>{sum.result_status}</StatusBadge>
                            </td>
                            <td className={`${erpTd} text-right`}>
                              <button
                                type="button"
                                onClick={() => setMarksheetTarget(sum)}
                                className={`${erpBtnSecondary} min-h-[32px] px-3 py-1`}
                              >
                                <Printer className="w-3.5 h-3.5 text-[#15803D]" />
                                <span>PDF মার্কশিট</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            icon={Award}
            title="কোনো পরীক্ষা নির্বাচিত নেই"
            description="প্রথমে পরীক্ষা তৈরি করুন অথবা তালিকা থেকে একটি পরীক্ষা নির্বাচন করুন।"
          />
        )
      )}

      {/* VIEW: REPORTS & MERIT LISTS */}
      {(effectiveView === 'reports' || effectiveView === 'merit') && (
        selectedExamId ? (
          <AdminExamReportsPanel examId={selectedExamId} sections={sections} onToast={onToast} />
        ) : (
          <EmptyState
            icon={BarChart3}
            title="মেধাতালিকা দেখার জন্য পরীক্ষা নির্বাচন করুন"
            description="উপরের ড্রপডাউন থেকে একটি পরীক্ষা বেছে নিন।"
          />
        )
      )}

      {/* VIEW: GRADING SCALES */}
      {effectiveView === 'grading' && (
        <AdminExamGradingPanel onToast={onToast} onScalesUpdated={reloadDashboard} />
      )}

      {/* VIEW: IMMUTABLE RESULT AUDIT LOGS */}
      {effectiveView === 'audit' && (
        <div className={`${erpCard} p-4 sm:p-5 space-y-3.5`}>
          <h4 className="text-sm font-bold text-[#172033] flex items-center gap-2">
            <History className="w-4 h-4 text-[#15803D]" />
            <span>অপরিবর্তনীয় ফলাফল অডিট লগ (Immutable Result Activity)</span>
          </h4>
          {recentAudit.length === 0 ? (
            <EmptyState
              icon={History}
              title="কোনো ফলাফল অডিট লগ নেই"
              description="ফলাফল হিসাব, অনুমোদন, প্রকাশ বা সংশোধন করলে তার অডিট লগ এখানে সংরক্ষিত হবে।"
            />
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl bg-[#F8FAFC] max-h-[520px] overflow-y-auto">
              {recentAudit.map((log) => (
                <div key={log.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#15803D]">{log.action}</span>
                    {log.reason && <div className="text-[#172033] mt-0.5">কারণ: {log.reason}</div>}
                    {log.after_data && (
                      <div className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                        {JSON.stringify(log.after_data)}
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT EXAM MODAL */}
      {examModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-4xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-sm font-bold text-[#172033]">
                {editingExamId ? 'পরীক্ষার কনফিগারেশন সম্পাদনা' : 'নতুন পরীক্ষা ও বিষয়-মূল্যায়ন কনফিগারেশন'}
              </h3>
              <button
                type="button"
                onClick={() => setExamModalOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExamConfig} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={erpLabel}>শিক্ষাবর্ষ *</label>
                  <select
                    required
                    value={examForm.session_id}
                    onChange={(e) => setExamForm((p) => ({ ...p, session_id: e.target.value }))}
                    className={`${erpSelect} w-full`}
                  >
                    {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শ্রেণি *</label>
                  <select
                    required
                    value={examForm.class_id}
                    onChange={(e) => setExamForm((p) => ({ ...p, class_id: e.target.value, section_id: '' }))}
                    className={`${erpSelect} w-full`}
                  >
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শাখা (ঐচ্ছিক)</label>
                  <select
                    value={examForm.section_id}
                    onChange={(e) => setExamForm((p) => ({ ...p, section_id: e.target.value }))}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="">সকল শাখা</option>
                    {modalClassSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>{sec.name_bn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={erpLabel}>পরীক্ষার ধরন *</label>
                  <select
                    value={examForm.exam_type}
                    onChange={(e: any) => setExamForm((p) => ({ ...p, exam_type: e.target.value }))}
                    className={`${erpSelect} w-full`}
                  >
                    {Object.entries(EXAM_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>পরীক্ষার নাম (বাংলা) *</label>
                  <input
                    type="text"
                    required
                    value={examForm.name_bn}
                    onChange={(e) => setExamForm((p) => ({ ...p, name_bn: e.target.value }))}
                    placeholder="উদা: অর্ধবার্ষিক পরীক্ষা ২০২৬"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Exam Name (EN)</label>
                  <input
                    type="text"
                    value={examForm.name_en}
                    onChange={(e) => setExamForm((p) => ({ ...p, name_en: e.target.value }))}
                    placeholder="Half-Yearly Exam 2026"
                    className={erpInput}
                  />
                </div>

                <div>
                  <label className={erpLabel}>গ্রেডিং স্কেল</label>
                  <select
                    value={examForm.grading_scale_id}
                    onChange={(e) => setExamForm((p) => ({ ...p, grading_scale_id: e.target.value }))}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="">ডিফল্ট স্কুল স্কেল</option>
                    {scales.map((sc) => (
                      <option key={sc.id} value={sc.id}>{sc.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শুরুর তারিখ</label>
                  <input
                    type="date"
                    value={examForm.start_date}
                    onChange={(e) => setExamForm((p) => ({ ...p, start_date: e.target.value }))}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>শেষের তারিখ</label>
                  <input
                    type="date"
                    value={examForm.end_date}
                    onChange={(e) => setExamForm((p) => ({ ...p, end_date: e.target.value }))}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>নম্বর জমার শেষ সময়</label>
                  <input
                    type="datetime-local"
                    value={examForm.marks_deadline}
                    onChange={(e) => setExamForm((p) => ({ ...p, marks_deadline: e.target.value }))}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>সম্ভাব্য ফল প্রকাশের তারিখ</label>
                  <input
                    type="date"
                    value={examForm.result_publication_date}
                    onChange={(e) =>
                      setExamForm((p) => ({ ...p, result_publication_date: e.target.value }))
                    }
                    className={erpInput}
                  />
                </div>
              </div>

              {/* Subject & Component Assignments */}
              <div className="space-y-2.5 border-t border-[#E2E8F0] pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#172033]">
                    বিষয়, শিক্ষক, পূর্ণমান ও অ্যাসেসমেন্ট অংশ ({draftSubjects.length} টি)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const unused = subjects.find(
                        (s) => !draftSubjects.some((d) => d.subject_id === s.id)
                      );
                      if (!unused) return;
                      setDraftSubjects((prev) => [
                        ...prev,
                        {
                          subject_id: unused.id,
                          teacher_id: '',
                          full_marks: unused.full_marks || 100,
                          pass_marks: unused.pass_marks || 33,
                          is_optional: Boolean(unused.is_optional),
                          components: [
                            { component_type: 'written', title_bn: 'লিখিত', title_en: 'Written', full_marks: unused.full_marks || 100, pass_marks: unused.pass_marks || 33 },
                          ],
                        },
                      ]);
                    }}
                    className={`${erpBtnSecondary} min-h-[34px] px-3 py-1`}
                  >
                    <Plus className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>বিষয় যোগ</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {draftSubjects.map((ds, idx) => (
                    <div key={idx} className={`${erpSubCard} p-3 space-y-2`}>
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                        <select
                          value={ds.subject_id}
                          onChange={(e) =>
                            setDraftSubjects((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, subject_id: e.target.value } : x))
                            )
                          }
                          className={`${erpSelect} col-span-2 min-h-[36px] py-1`}
                        >
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>{s.name_bn} ({s.code})</option>
                          ))}
                        </select>
                        <select
                          value={ds.teacher_id}
                          onChange={(e) =>
                            setDraftSubjects((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, teacher_id: e.target.value } : x))
                            )
                          }
                          className={`${erpSelect} min-h-[36px] py-1`}
                        >
                          <option value="">অ্যাসাইনমেন্ট অনুযায়ী শিক্ষক</option>
                          {teachers.map((t) => (
                            <option key={t.id} value={t.id}>{t.name_bn}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={ds.full_marks}
                          onChange={(e) =>
                            setDraftSubjects((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, full_marks: Number(e.target.value) } : x
                              )
                            )
                          }
                          placeholder="পূর্ণমান"
                          className={`${erpInput} min-h-[36px] py-1 font-mono tabular-nums`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={ds.pass_marks}
                          onChange={(e) =>
                            setDraftSubjects((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, pass_marks: Number(e.target.value) } : x
                              )
                            )
                          }
                          placeholder="পাস"
                          className={`${erpInput} min-h-[36px] py-1 font-mono tabular-nums`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1 text-[#172033]">
                            <input
                              type="checkbox"
                              checked={ds.is_optional}
                              className="accent-[#15803D]"
                              onChange={(e) =>
                                setDraftSubjects((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, is_optional: e.target.checked } : x
                                  )
                                )
                              }
                            />
                            <span>ঐচ্ছিক</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftSubjects((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-[#DC2626] hover:bg-[#FEF2F2] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="pl-2.5 border-l-2 border-[#CBD5E1] space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ds.components.map((comp, cIdx) => (
                            <div
                              key={cIdx}
                              className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-lg px-2 py-1"
                            >
                              <select
                                value={comp.component_type}
                                onChange={(e: any) =>
                                  setDraftSubjects((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            components: x.components.map((c, j) =>
                                              j === cIdx ? { ...c, component_type: e.target.value } : c
                                            ),
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="bg-transparent text-[#15803D] font-semibold focus:outline-none text-xs"
                              >
                                <option value="written">লিখিত</option>
                                <option value="theory">তত্ত্বীয়</option>
                                <option value="mcq">MCQ</option>
                                <option value="practical">ব্যবহারিক</option>
                                <option value="assignment">অ্যাসাইনমেন্ট</option>
                                <option value="viva">মৌখিক</option>
                                <option value="other">অন্যান্য</option>
                              </select>
                              <input
                                type="number"
                                min={0}
                                value={comp.full_marks}
                                onChange={(e) =>
                                  setDraftSubjects((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            components: x.components.map((c, j) =>
                                              j === cIdx ? { ...c, full_marks: Number(e.target.value) } : c
                                            ),
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="w-12 px-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-[#172033] font-mono text-center tabular-nums"
                                title="পূর্ণমান"
                              />
                              <input
                                type="number"
                                min={0}
                                value={comp.pass_marks}
                                onChange={(e) =>
                                  setDraftSubjects((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            components: x.components.map((c, j) =>
                                              j === cIdx ? { ...c, pass_marks: Number(e.target.value) } : c
                                            ),
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="w-11 px-1 bg-[#F0FDF4] border border-[#BBF7D0] rounded text-[#15803D] font-mono text-center tabular-nums"
                                title="পাস নম্বর"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftSubjects((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            components: x.components.filter((_, j) => j !== cIdx),
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="text-[#DC2626] cursor-pointer px-1"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setDraftSubjects((prev) =>
                                prev.map((x, i) =>
                                  i === idx
                                    ? {
                                        ...x,
                                        components: [
                                          ...x.components,
                                          {
                                            component_type: 'practical',
                                            title_bn: 'ব্যবহারিক',
                                            title_en: 'Practical',
                                            full_marks: 25,
                                            pass_marks: 8,
                                          },
                                        ],
                                      }
                                    : x
                                )
                              )
                            }
                            className="px-2 py-1 bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#15803D] font-semibold rounded text-[11px] cursor-pointer"
                          >
                            + অংশ
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setExamModalOpen(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" disabled={savingExam} className={erpBtnPrimary}>
                  {savingExam ? 'সংরক্ষণ হচ্ছে...' : 'পরীক্ষা সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PUBLISH / SCHEDULE MODAL */}
      {publishModalOpen && selectedExam && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <h4 className="text-sm font-bold text-[#172033]">ফলাফল প্রকাশ (Publish Results)</h4>
            <div>
              <label className={erpLabel}>নির্ধারিত সময় (ঐচ্ছিক — খালি রাখলে এখনই প্রকাশিত হবে)</label>
              <input
                type="datetime-local"
                value={publishSchedule}
                onChange={(e) => setPublishSchedule(e.target.value)}
                className={erpInput}
              />
            </div>
            <div>
              <label className={erpLabel}>প্রকাশনা ঘোষণা (বাংলা)</label>
              <textarea
                rows={2}
                value={publishAnnouncement}
                onChange={(e) => setPublishAnnouncement(e.target.value)}
                placeholder={`${selectedExam.name_bn} — আনুষ্ঠানিক ফলাফল প্রকাশিত হয়েছে।`}
                className={erpTextarea}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button type="button" onClick={() => setPublishModalOpen(false)} className={erpBtnSecondary}>
                বাতিল
              </button>
              <button
                type="button"
                disabled={isProcessingWorkflow}
                onClick={async () => {
                  await handleWorkflowAction('publish', {
                    scheduledPublishAt: publishSchedule ? new Date(publishSchedule).toISOString() : null,
                    announcementBn: publishAnnouncement || undefined,
                  });
                  setPublishModalOpen(false);
                }}
                className={erpBtnPrimary}
              >
                নিশ্চিত ও প্রকাশ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REASON MODAL */}
      {reasonModal && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <h4 className="text-sm font-bold text-[#172033]">{reasonModal.title}</h4>
            <textarea
              rows={3}
              required
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="অনুগ্রহ করে বিস্তারিত কারণ লিখুন (অডিট লগে সংরক্ষিত হবে)..."
              className={erpTextarea}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button type="button" onClick={() => setReasonModal(null)} className={erpBtnSecondary}>
                বাতিল
              </button>
              <button
                type="button"
                disabled={!actionReason.trim() || isProcessingWorkflow}
                onClick={async () => {
                  await handleWorkflowAction(reasonModal.action, {
                    reason: actionReason.trim(),
                    ...(reasonModal.subjectId ? { subjectId: reasonModal.subjectId } : {}),
                  });
                  setReasonModal(null);
                }}
                className={erpBtnDanger}
              >
                নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POST-PUBLISH CONTROLLED CORRECTION MODAL */}
      {correctionModalOpen && selectedExam && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-3`}>
            <h4 className="text-sm font-bold text-[#172033]">প্রকাশিত ফলাফল সংশোধন (Audited Correction)</h4>
            <select
              value={correctionForm.studentId}
              onChange={(e) => setCorrectionForm((p) => ({ ...p, studentId: e.target.value }))}
              className={`${erpSelect} w-full`}
            >
              {enrolledInSelectedExam.map((enr) => {
                const st = students.find((s) => s.id === enr.student_id);
                return (
                  <option key={enr.id} value={enr.student_id}>
                    #{enr.roll_number} — {st?.full_name_bn} ({st?.student_code})
                  </option>
                );
              })}
            </select>
            <select
              value={correctionForm.subjectId}
              onChange={(e) => setCorrectionForm((p) => ({ ...p, subjectId: e.target.value }))}
              className={`${erpSelect} w-full`}
            >
              {availableSubjectsForSelectedExam.map((s) => (
                <option key={s.id} value={s.id}>{s.name_bn} ({s.code})</option>
              ))}
            </select>
            <select
              value={correctionForm.attendance_status}
              onChange={(e: any) =>
                setCorrectionForm((p) => ({ ...p, attendance_status: e.target.value }))
              }
              className={`${erpSelect} w-full`}
            >
              <option value="present">উপস্থিত</option>
              <option value="absent">অনুপস্থিত</option>
              <option value="exempted">অব্যাহতি</option>
              <option value="withheld">স্থগিত</option>
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={correctionForm.written_marks}
                onChange={(e) => setCorrectionForm((p) => ({ ...p, written_marks: e.target.value }))}
                placeholder="লিখিত"
                className={`${erpInput} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={correctionForm.mcq_marks}
                onChange={(e) => setCorrectionForm((p) => ({ ...p, mcq_marks: e.target.value }))}
                placeholder="MCQ"
                className={`${erpInput} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={correctionForm.practical_marks}
                onChange={(e) => setCorrectionForm((p) => ({ ...p, practical_marks: e.target.value }))}
                placeholder="ব্যবহারিক"
                className={`${erpInput} font-mono tabular-nums`}
              />
            </div>
            <textarea
              rows={2}
              required
              value={correctionForm.reason}
              onChange={(e) => setCorrectionForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="সংশোধনের আনুষ্ঠানিক কারণ লিখুন *"
              className={erpTextarea}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button type="button" onClick={() => setCorrectionModalOpen(false)} className={erpBtnSecondary}>
                বাতিল
              </button>
              <button
                type="button"
                disabled={!correctionForm.reason.trim() || !correctionForm.studentId || isProcessingWorkflow}
                onClick={async () => {
                  await handleWorkflowAction('correct_published', {
                    studentId: correctionForm.studentId,
                    subjectId: correctionForm.subjectId,
                    reason: correctionForm.reason.trim(),
                    correction: {
                      written_marks: Number(correctionForm.written_marks || 0),
                      mcq_marks: Number(correctionForm.mcq_marks || 0),
                      practical_marks: Number(correctionForm.practical_marks || 0),
                      attendance_status: correctionForm.attendance_status,
                    },
                  });
                  setCorrectionModalOpen(false);
                }}
                className={erpBtnPrimary}
              >
                সংশোধন ও পুনঃহিসাব
              </button>
            </div>
          </div>
        </div>
      )}

      {marksheetTarget && selectedExam && (
        <MarksheetModal
          student={students.find((s) => s.id === marksheetTarget.student_id)!}
          exam={selectedExam}
          summary={marksheetTarget}
          marks={marks.filter((m) => m.student_id === marksheetTarget.student_id)}
          subjects={subjects}
          examSubjects={selectedExamSubjects}
          sessionName={sessions.find((s) => s.id === selectedExam.session_id)?.name}
          classLabel={classes.find((c) => c.id === selectedExam.class_id)?.name_bn}
          sectionLabel={
            sections.find((sec) => sec.id === marksheetTarget.section_id)?.name_bn
          }
          rollNumber={
            enrollments.find((e) => e.id === marksheetTarget.enrollment_id)?.roll_number ||
            enrollments.find(
              (e) =>
                e.student_id === marksheetTarget.student_id &&
                e.session_id === selectedExam.session_id
            )?.roll_number
          }
          onClose={() => setMarksheetTarget(null)}
        />
      )}

      {deletingExam && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-sm p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2 text-[#DC2626] font-bold text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>পরীক্ষা মুছে ফেলার নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              আপনি কি নিশ্চিতভাবে <strong className="text-[#172033]">&ldquo;{deletingExam.name_bn}&rdquo;</strong> মুছে ফেলতে চান?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingExam(null)}
                disabled={isDeletingExam}
                className={erpBtnSecondary}
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isDeletingExam}
                onClick={async () => {
                  setIsDeletingExam(true);
                  try {
                    const { error } = await (supabase.from('exams') as any)
                      .delete()
                      .eq('id', deletingExam.id);
                    if (error) throw error;
                    onToast('✓ খসড়া পরীক্ষা মুছে ফেলা হয়েছে');
                    setDeletingExam(null);
                    setSelectedExamId('');
                    reloadDashboard();
                  } catch (err: any) {
                    const msg = String(err?.message || '');
                    if (msg.includes('result_audit_logs is immutable')) {
                      onToast(
                        'পরীক্ষা মোছা যায়নি: অনুগ্রহ করে Supabase SQL Editor-এ 014_fix_result_audit_fk_cascade.sql রান করুন।'
                      );
                    } else {
                      onToast('পরীক্ষা মোছা যায়নি: ' + msg);
                    }
                  } finally {
                    setIsDeletingExam(false);
                  }
                }}
                className={erpBtnDanger}
              >
                {isDeletingExam ? 'মুছছে...' : 'হ্যাঁ, মুছুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
