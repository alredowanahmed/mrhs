'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Edit3,
  KeyRound,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpInput,
  erpLabel,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpSubCard,
} from './ui/erp-styles';
import { SectionCard, StatusBadge } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  ClassSection,
  GradingPolicy,
  SchoolClass,
  SubjectItem,
  TeacherAssignment,
} from '@/types/erp';
import type { TeacherRecord } from '@/lib/data/school-store';

interface AdminErpAcademicsTabProps {
  teachers: TeacherRecord[];
  onToast: (msg: string) => void;
  viewMode?: 'all' | 'sessions' | 'classes' | 'subjects' | 'teachers';
  view?: 'all' | 'sessions' | 'classes' | 'subjects' | 'teachers' | 'assignments' | 'teacher_accounts';
}

const SHIFT_LABELS: Record<'morning' | 'day' | 'combined', string> = {
  morning: 'প্রভাতি (Morning)',
  day: 'দিবা (Day)',
  combined: 'সম্মিলিত (Combined)',
};

const SHIFT_SHORT: Record<'morning' | 'day' | 'combined', string> = {
  morning: 'প্রভাতি',
  day: 'দিবা',
  combined: 'সম্মিলিত',
};

const GENDER_GROUP_LABELS: Record<'boys' | 'girls' | 'combined', string> = {
  boys: 'ছাত্র শাখা (Boys)',
  girls: 'ছাত্রী শাখা (Girls)',
  combined: 'সম্মিলিত (Combined)',
};

const GENDER_GROUP_SHORT: Record<'boys' | 'girls' | 'combined', string> = {
  boys: 'ছাত্র',
  girls: 'ছাত্রী',
  combined: 'সম্মিলিত',
};

const BN_SECTION_TOKEN_MAP: Record<string, string> = {
  ক: 'A',
  খ: 'B',
  গ: 'C',
  ঘ: 'D',
  ঙ: 'E',
  চ: 'F',
  ছ: 'G',
  জ: 'H',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  পদ্মা: 'Padma',
  মেঘনা: 'Meghna',
  যমুনা: 'Jamuna',
  সুরমা: 'Surma',
  গোলাপ: 'Rose',
  শাপলা: 'Shapla',
  জবা: 'Joba',
  বকুল: 'Bokul',
};

function deriveSectionNameEn(nameBn: string): string {
  const cleaned = nameBn.replace(/শাখা|section/gi, '').trim();
  if (!cleaned) return 'Section A';
  if (BN_SECTION_TOKEN_MAP[cleaned]) {
    const mapped = BN_SECTION_TOKEN_MAP[cleaned];
    return mapped.length <= 2 ? `Section ${mapped}` : mapped;
  }
  const asciiOnly = cleaned.replace(/[^\x20-\x7E]/g, '').trim();
  if (asciiOnly.length > 0) {
    return asciiOnly.length <= 2 ? `Section ${asciiOnly.toUpperCase()}` : asciiOnly;
  }
  return cleaned;
}

export function AdminErpAcademicsTab({
  teachers,
  onToast,
  viewMode = 'all',
  view,
}: AdminErpAcademicsTabProps) {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [policies, setPolicies] = useState<GradingPolicy[]>([]);

  const [sessionForm, setSessionForm] = useState({
    name: '2026',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    is_current: true,
  });

  const [sectionForm, setSectionForm] = useState({
    class_id: '',
    shift: 'day' as 'morning' | 'day' | 'combined',
    gender_group: 'boys' as 'boys' | 'girls' | 'combined',
    name_bn: 'শাখা ক',
    name_en: 'Section A',
    stream: 'General',
    capacity: 60,
  });
  const [sectionNameEnTouched, setSectionNameEnTouched] = useState(false);

  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name_bn: '',
    name_en: '',
    stream: 'All',
    is_optional: false,
    full_marks: 100,
    pass_marks: 33,
  });

  const [assignForm, setAssignForm] = useState({
    session_id: '',
    teacher_id: '',
    class_id: '',
    section_id: '',
    subject_id: '',
    is_class_teacher: false,
  });

  const [teacherAuthForm, setTeacherAuthForm] = useState({
    teacherId: '',
    email: '',
    password: '',
  });
  const [teacherCreatedSlip, setTeacherCreatedSlip] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [editingSection, setEditingSection] = useState<ClassSection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    table: 'class_sections' | 'subjects' | 'teacher_assignments';
    id: string;
    label: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAcademicsData = useCallback(async () => {
    const [ses, cls, sec, sub, asg, pol] = await Promise.all([
      (supabase.from('academic_sessions') as any)
        .select('*')
        .order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any)
        .select('*')
        .order('display_order', { ascending: true }),
      (supabase.from('class_sections') as any).select('*').order('name_en', { ascending: true }),
      (supabase.from('subjects') as any).select('*').order('code', { ascending: true }),
      (supabase.from('teacher_assignments') as any)
        .select('*')
        .order('created_at', { ascending: false }),
      (supabase.from('grading_policies') as any).select('*'),
    ]);
    return {
      sesList: (ses.data || []) as AcademicSession[],
      clsList: (cls.data || []) as SchoolClass[],
      secList: (sec.data || []) as ClassSection[],
      subList: (sub.data || []) as SubjectItem[],
      asgList: (asg.data || []) as TeacherAssignment[],
      polList: (pol.data || []) as GradingPolicy[],
    };
  }, []);

  const applyAcademicsData = useCallback(
    (data: Awaited<ReturnType<typeof fetchAcademicsData>>) => {
      setSessions(data.sesList);
      setClasses(data.clsList);
      setSections(data.secList);
      setSubjects(data.subList);
      setAssignments(data.asgList);
      setPolicies(data.polList);

      if (data.clsList[0]) {
        setSectionForm((p) => ({ ...p, class_id: p.class_id || data.clsList[0].id }));
        setAssignForm((p) => ({ ...p, class_id: p.class_id || data.clsList[0].id }));
      }
      if (data.sesList[0]) {
        const cur = data.sesList.find((s) => s.is_current) || data.sesList[0];
        setAssignForm((p) => ({ ...p, session_id: p.session_id || cur.id }));
      }
      if (teachers[0]) {
        setAssignForm((p) => ({ ...p, teacher_id: p.teacher_id || teachers[0].id }));
        setTeacherAuthForm((p) => ({ ...p, teacherId: p.teacherId || teachers[0].id }));
      }
      if (data.subList[0]) {
        setAssignForm((p) => ({ ...p, subject_id: p.subject_id || data.subList[0].id }));
      }
    },
    [teachers]
  );

  const loadAcademics = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAcademicsData();
      applyAcademicsData(data);
    } catch (err: any) {
      onToast('একাডেমিক তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchAcademicsData, applyAcademicsData, onToast]);

  useEffect(() => {
    let active = true;
    fetchAcademicsData()
      .then((data) => {
        if (!active) return;
        applyAcademicsData(data);
      })
      .catch((err: any) => {
        if (active) onToast('একাডেমিক তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAcademicsData, applyAcademicsData, onToast]);

  const handleUpdateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      const resolvedNameEn = (editingSection.name_en || deriveSectionNameEn(editingSection.name_bn)).trim();
      const { error } = await (supabase.from('class_sections') as any)
        .update({
          shift: editingSection.shift || 'day',
          gender_group: editingSection.gender_group || 'combined',
          name_bn: editingSection.name_bn.trim(),
          name_en: resolvedNameEn,
          stream: editingSection.stream,
          capacity: Number(editingSection.capacity) || 60,
        })
        .eq('id', editingSection.id);
      if (error) throw error;
      onToast('শাখার তথ্য আপডেট হয়েছে।');
      setEditingSection(null);
      loadAcademics();
    } catch (err: any) {
      if (err?.code === '23505') {
        onToast('একই শ্রেণি, শিফট, ছাত্র/ছাত্রী শাখা ও নামে ইতিমধ্যে একটি শাখা রয়েছে।');
      } else if (err?.code === 'PGRST204' || err?.code === '42703') {
        onToast('শিফট ও ছাত্র/ছাত্রী শাখা আপডেটের আগে Supabase SQL Editor-এ 017_shifts_upay_rocket_and_fee_updates.sql মাইগ্রেশনটি রান করুন।');
      } else {
        onToast('শাখা আপডেট ব্যর্থ: ' + (err?.message || ''));
      }
    }
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    try {
      const { error } = await (supabase.from('subjects') as any)
        .update({
          code: editingSubject.code.trim().toUpperCase(),
          name_bn: editingSubject.name_bn.trim(),
          name_en: (editingSubject.name_en || editingSubject.name_bn).trim(),
          stream: editingSubject.stream,
          full_marks: Number(editingSubject.full_marks) || 100,
          pass_marks: Number(editingSubject.pass_marks) || 33,
          is_optional: editingSubject.is_optional,
        })
        .eq('id', editingSubject.id);
      if (error) throw error;
      onToast('বিষয়ের তথ্য আপডেট হয়েছে।');
      setEditingSubject(null);
      loadAcademics();
    } catch (err: any) {
      onToast('বিষয় আপডেট ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const { error } = await (supabase.from(deleteTarget.table) as any)
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;
      onToast(`"${deleteTarget.label}" সফলভাবে মুছে ফেলা হয়েছে।`);
      setDeleteTarget(null);
      loadAcademics();
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('result_audit_logs is immutable')) {
        onToast(
          'মুছে ফেলা যায়নি: ডাটাবেজে অডিট লগ ট্রিগার আপডেট প্রয়োজন। অনুগ্রহ করে Supabase SQL Editor-এ 014_fix_result_audit_fk_cascade.sql রান করুন।'
        );
      } else {
        onToast('মুছে ফেলা যায়নি: ' + (msg || 'সম্পর্কিত রেকর্ড থাকতে পারে'));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (sessionForm.is_current) {
        await (supabase.from('academic_sessions') as any)
          .update({ is_current: false })
          .eq('is_current', true);
      }
      const { error } = await (supabase.from('academic_sessions') as any).insert({
        name: sessionForm.name.trim(),
        start_date: sessionForm.start_date,
        end_date: sessionForm.end_date,
        is_current: sessionForm.is_current,
        status: sessionForm.is_current ? 'active' : 'upcoming',
      });
      if (error) throw error;
      onToast('শিক্ষাবর্ষ যুক্ত হয়েছে।');
      loadAcademics();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionForm.class_id || !sectionForm.name_bn.trim()) return;
    try {
      const resolvedNameEn = (
        sectionForm.name_en.trim() || deriveSectionNameEn(sectionForm.name_bn)
      ).trim();
      const { error } = await (supabase.from('class_sections') as any).insert({
        class_id: sectionForm.class_id,
        shift: sectionForm.shift,
        gender_group: sectionForm.gender_group,
        name_bn: sectionForm.name_bn.trim(),
        name_en: resolvedNameEn,
        stream: sectionForm.stream,
        capacity: Number(sectionForm.capacity) || 60,
      });
      if (error) throw error;
      onToast('নতুন শাখা যুক্ত হয়েছে।');
      setSectionNameEnTouched(false);
      loadAcademics();
    } catch (err: any) {
      if (err?.code === '23505') {
        onToast(
          'এই শ্রেণিতে একই শিফট (দিবা/প্রভাতি), ছাত্র/ছাত্রী বিভাগ ও নামে ইতিমধ্যে একটি শাখা আছে। শাখার নাম বা শিফট/বিভাগ পরিবর্তন করুন।'
        );
      } else if (err?.code === 'PGRST204' || err?.code === '42703') {
        onToast(
          'শিফট ও ছাত্র/ছাত্রী শাখা যুক্ত করার আগে Supabase SQL Editor-এ 017_shifts_upay_rocket_and_fee_updates.sql মাইগ্রেশনটি রান করুন।'
        );
      } else {
        onToast('ত্রুটি: ' + (err?.message || ''));
      }
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.code || !subjectForm.name_bn) return;
    try {
      const { error } = await (supabase.from('subjects') as any).insert({
        code: subjectForm.code.trim().toUpperCase(),
        name_bn: subjectForm.name_bn.trim(),
        name_en: (subjectForm.name_en || subjectForm.name_bn).trim(),
        stream: subjectForm.stream,
        is_optional: subjectForm.is_optional,
        full_marks: Number(subjectForm.full_marks) || 100,
        pass_marks: Number(subjectForm.pass_marks) || 33,
      });
      if (error) throw error;
      onToast('নতুন বিষয় যুক্ত হয়েছে।');
      setSubjectForm({
        code: '',
        name_bn: '',
        name_en: '',
        stream: 'All',
        is_optional: false,
        full_marks: 100,
        pass_marks: 33,
      });
      loadAcademics();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.session_id || !assignForm.teacher_id || !assignForm.class_id || !assignForm.subject_id)
      return;
    try {
      const { error } = await (supabase.from('teacher_assignments') as any).insert({
        session_id: assignForm.session_id,
        teacher_id: assignForm.teacher_id,
        class_id: assignForm.class_id,
        section_id: assignForm.section_id || null,
        subject_id: assignForm.subject_id,
        is_class_teacher: assignForm.is_class_teacher,
      });
      if (error) throw error;
      onToast('শিক্ষকের শ্রেণি ও বিষয় বণ্টন সংরক্ষিত হয়েছে।');
      loadAcademics();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const generateTeacherPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(10);
    if (typeof window !== 'undefined' && window.crypto) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    const pwd = Array.from(arr, (b) => chars[b % chars.length]).join('') + '@1';
    setTeacherAuthForm((p) => ({ ...p, password: pwd }));
  };

  const copyTeacherSlip = () => {
    if (!teacherCreatedSlip) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const txt = [
      'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় — টিচার পোর্টাল লগইন তথ্য',
      `শিক্ষক: ${teacherCreatedSlip.name}`,
      `লগইন লিংক: ${origin}/portal/login`,
      `ইমেইল: ${teacherCreatedSlip.email}`,
      `অস্থায়ী পাসওয়ার্ড: ${teacherCreatedSlip.password}`,
      '(প্রথম লগইনের পর টিচার পোর্টালের প্রোফাইল থেকে নিজের নতুন পাসওয়ার্ড সেট করুন।)',
    ].join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(() =>
        onToast('শিক্ষকের লগইন তথ্য কপি হয়েছে — WhatsApp বা SMS-এ পাঠান।')
      );
    }
  };

  const handleProvisionTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = teachers.find((x) => x.id === teacherAuthForm.teacherId);
    if (!t || !teacherAuthForm.email || !teacherAuthForm.password) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          email: teacherAuthForm.email.trim(),
          password: teacherAuthForm.password,
          fullName: t.name_en || t.name_bn,
          phone: t.mobile_number || t.phone || undefined,
          role: 'teacher',
          linkTeacherId: t.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setTeacherCreatedSlip({
        name: t.name_bn,
        email: json.email || teacherAuthForm.email.trim(),
        password: teacherAuthForm.password,
      });
      onToast(`${t.name_bn}-এর টিচার পোর্টাল অ্যাকাউন্ট তৈরি হয়েছে।`);
      setTeacherAuthForm((p) => ({ ...p, email: '', password: '' }));
    } catch (err: any) {
      onToast('শিক্ষক অ্যাকাউন্ট ব্যর্থ: ' + (err?.message || ''));
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>একাডেমিক কাঠামো লোড হচ্ছে...</span>
      </div>
    );
  }

  const effectiveView = view ?? viewMode;
  const showSessions = effectiveView === 'all' || effectiveView === 'sessions';
  const showClasses = effectiveView === 'all' || effectiveView === 'classes';
  const showSubjects = effectiveView === 'all' || effectiveView === 'subjects';
  const showAssignments =
    effectiveView === 'all' || effectiveView === 'teachers' || effectiveView === 'assignments';
  const showTeacherAccounts =
    effectiveView === 'all' || effectiveView === 'teachers' || effectiveView === 'teacher_accounts';

  return (
    <div className="space-y-6 text-xs">
      {(showSessions || showClasses) && (
        <div
          className={`grid grid-cols-1 ${
            showSessions && showClasses ? 'lg:grid-cols-2' : ''
          } gap-6`}
        >
          {showSessions && (
            <SectionCard
              title="শিক্ষাবর্ষসমূহ (Academic Sessions)"
              subtitle="সক্রিয় ও আসন্ন শিক্ষাবর্ষ পরিচালনা"
              actions={<Calendar className="w-4 h-4 text-[#15803D]" />}
            >
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-2`}
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#172033] tabular-nums">{s.name}</span>
                      <span className="ml-2 text-[#64748B] font-mono text-[11px] tabular-nums">
                        {s.start_date} → {s.end_date}
                      </span>
                    </div>
                    {s.is_current ? (
                      <StatusBadge tone="success">বর্তমান সক্রিয়</StatusBadge>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const { error: clrErr } = await (supabase.from('academic_sessions') as any)
                              .update({ is_current: false })
                              .eq('is_current', true);
                            if (clrErr) throw clrErr;
                            const { error: setErr } = await (supabase.from('academic_sessions') as any)
                              .update({ is_current: true, status: 'active' })
                              .eq('id', s.id);
                            if (setErr) throw setErr;
                            onToast(`${s.name} বর্তমান শিক্ষাবর্ষ হিসেবে সক্রিয় হয়েছে।`);
                            loadAcademics();
                          } catch (err: any) {
                            onToast('সেশন পরিবর্তন ব্যর্থ: ' + (err?.message || ''));
                          }
                        }}
                        className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        বর্তমান সেট করুন
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateSession}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-4 border-t border-[#E2E8F0]"
              >
                <input
                  type="text"
                  required
                  placeholder="2027"
                  value={sessionForm.name}
                  onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
                  className={`${erpInput} font-mono`}
                />
                <input
                  type="date"
                  required
                  value={sessionForm.start_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, start_date: e.target.value })}
                  className={erpInput}
                />
                <input
                  type="date"
                  required
                  value={sessionForm.end_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, end_date: e.target.value })}
                  className={erpInput}
                />
                <button type="submit" className={erpBtnPrimary}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>সেশন যুক্ত</span>
                </button>
              </form>
            </SectionCard>
          )}

          {showClasses && (
            <SectionCard
              title="শ্রেণি, শিফট ও শাখা (Classes, Shifts & Sections)"
              subtitle="দিবা/প্রভাতি শিফট ও ছাত্র/ছাত্রী শাখাভিত্তিক আসন পরিচালনা"
              actions={<Layers className="w-4 h-4 text-[#15803D]" />}
            >
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {sections.length === 0 ? (
                  <div className="py-4 text-center text-[#64748B]">কোনো শাখা এখনো যুক্ত হয়নি।</div>
                ) : (
                  sections.map((sec) => {
                    const cls = classes.find((c) => c.id === sec.class_id);
                    const shiftKey = sec.shift || 'day';
                    const genderKey = sec.gender_group || 'combined';
                    return (
                      <div
                        key={sec.id}
                        className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-2`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#172033]">
                              {cls?.name_bn || 'Class'}
                            </span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#15803D] font-bold">{sec.name_bn}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] text-[10px] font-semibold">
                              {SHIFT_SHORT[shiftKey]}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] text-[10px] font-semibold">
                              {GENDER_GROUP_SHORT[genderKey]}
                            </span>
                          </div>
                          <div className="text-[#64748B] text-[11px] mt-0.5">
                            {sec.name_en} · {sec.stream} · আসন {sec.capacity}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSection({
                                ...sec,
                                shift: sec.shift || 'day',
                                gender_group: sec.gender_group || 'combined',
                              })
                            }
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#15803D] hover:bg-white transition-colors cursor-pointer"
                            title="শাখা সম্পাদনা"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                table: 'class_sections',
                                id: sec.id,
                                label: `${cls?.name_bn || ''} - ${sec.name_bn} (${SHIFT_SHORT[shiftKey]} · ${GENDER_GROUP_SHORT[genderKey]})`,
                              })
                            }
                            className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            title="শাখা মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleCreateSection}
                className="space-y-2.5 pt-4 border-t border-[#E2E8F0]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className={erpLabel}>শ্রেণি *</label>
                    <select
                      value={sectionForm.class_id}
                      onChange={(e) => setSectionForm({ ...sectionForm, class_id: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_bn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={erpLabel}>শিফট (Shift) *</label>
                    <select
                      value={sectionForm.shift}
                      onChange={(e) =>
                        setSectionForm({
                          ...sectionForm,
                          shift: e.target.value as 'morning' | 'day' | 'combined',
                        })
                      }
                      className={`${erpSelect} w-full`}
                    >
                      <option value="day">{SHIFT_LABELS.day}</option>
                      <option value="morning">{SHIFT_LABELS.morning}</option>
                      <option value="combined">{SHIFT_LABELS.combined}</option>
                    </select>
                  </div>
                  <div>
                    <label className={erpLabel}>শাখার ধরন (ছাত্র / ছাত্রী) *</label>
                    <select
                      value={sectionForm.gender_group}
                      onChange={(e) =>
                        setSectionForm({
                          ...sectionForm,
                          gender_group: e.target.value as 'boys' | 'girls' | 'combined',
                        })
                      }
                      className={`${erpSelect} w-full`}
                    >
                      <option value="boys">{GENDER_GROUP_LABELS.boys}</option>
                      <option value="girls">{GENDER_GROUP_LABELS.girls}</option>
                      <option value="combined">{GENDER_GROUP_LABELS.combined}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
                  <div className="sm:col-span-1">
                    <label className={erpLabel}>শাখার নাম (বাংলা) *</label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: শাখা ক / খ"
                      value={sectionForm.name_bn}
                      onChange={(e) => {
                        const nextBn = e.target.value;
                        setSectionForm((prev) => ({
                          ...prev,
                          name_bn: nextBn,
                          name_en: sectionNameEnTouched ? prev.name_en : deriveSectionNameEn(nextBn),
                        }));
                      }}
                      className={erpInput}
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className={erpLabel}>Section (EN) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Section A"
                      value={sectionForm.name_en}
                      onChange={(e) => {
                        setSectionNameEnTouched(true);
                        setSectionForm({ ...sectionForm, name_en: e.target.value });
                      }}
                      className={erpInput}
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className={erpLabel}>বিভাগ</label>
                    <select
                      value={sectionForm.stream}
                      onChange={(e) => setSectionForm({ ...sectionForm, stream: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      <option value="General">General</option>
                      <option value="Science">Science</option>
                      <option value="Business Studies">Business</option>
                      <option value="Humanities">Humanities</option>
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className={erpLabel}>আসন সংখ্যা</label>
                    <input
                      type="number"
                      min={1}
                      value={sectionForm.capacity}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, capacity: Number(e.target.value) || 60 })
                      }
                      className={`${erpInput} font-mono tabular-nums`}
                    />
                  </div>
                  <button type="submit" className={`${erpBtnPrimary} w-full`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>শাখা যুক্ত</span>
                  </button>
                </div>
              </form>
            </SectionCard>
          )}
        </div>
      )}

      {showSubjects && (
        <SectionCard
          title="পাঠ্যবিষয়সমূহ (Subjects)"
          subtitle="বিষয় কোড, বিভাগ, পূর্ণমান ও পাস নম্বর পরিচালনা"
          actions={<BookOpen className="w-4 h-4 text-[#15803D]" />}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-2`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#172033] truncate">{sub.name_bn}</div>
                  <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                    {sub.code} · {sub.stream} · পূর্ণমান {sub.full_marks} (পাস {sub.pass_marks})
                    {sub.is_optional ? ' · ঐচ্ছিক' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingSubject(sub)}
                    className="p-1.5 rounded-lg text-[#475569] hover:text-[#15803D] hover:bg-white transition-colors cursor-pointer"
                    title="বিষয় সম্পাদনা"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        table: 'subjects',
                        id: sub.id,
                        label: `${sub.name_bn} (${sub.code})`,
                      })
                    }
                    className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    title="বিষয় মুছুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateSubject}
            className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-4 border-t border-[#E2E8F0]"
          >
            <input
              type="text"
              required
              placeholder="কোড (101)"
              value={subjectForm.code}
              onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
              className={`${erpInput} font-mono`}
            />
            <input
              type="text"
              required
              placeholder="বিষয়ের নাম (বাংলা) *"
              value={subjectForm.name_bn}
              onChange={(e) => setSubjectForm({ ...subjectForm, name_bn: e.target.value })}
              className={`${erpInput} col-span-2 sm:col-span-1`}
            />
            <input
              type="text"
              placeholder="Subject Name (EN)"
              value={subjectForm.name_en}
              onChange={(e) => setSubjectForm({ ...subjectForm, name_en: e.target.value })}
              className={erpInput}
            />
            <select
              value={subjectForm.stream}
              onChange={(e) => setSubjectForm({ ...subjectForm, stream: e.target.value })}
              className={erpSelect}
            >
              <option value="All">All</option>
              <option value="General">General</option>
              <option value="Science">Science</option>
              <option value="Business Studies">Business</option>
              <option value="Humanities">Humanities</option>
            </select>
            <input
              type="number"
              value={subjectForm.full_marks}
              onChange={(e) =>
                setSubjectForm({ ...subjectForm, full_marks: Number(e.target.value) })
              }
              className={`${erpInput} font-mono tabular-nums`}
            />
            <button type="submit" className={erpBtnPrimary}>
              <Plus className="w-3.5 h-3.5" />
              <span>বিষয় যুক্ত</span>
            </button>
          </form>
        </SectionCard>
      )}

      {(showAssignments || showTeacherAccounts) && (
        <div
          className={`grid grid-cols-1 ${
            showAssignments && showTeacherAccounts ? 'lg:grid-cols-2' : ''
          } gap-6`}
        >
          {showAssignments && (
            <SectionCard
            title="শিক্ষক শ্রেণি ও বিষয় বণ্টন (Teacher Assignments)"
            subtitle="শিক্ষকদের শ্রেণি ও পাঠ্যবিষয় নির্ধারণ"
            actions={<UserCheck className="w-4 h-4 text-[#15803D]" />}
          >
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {assignments.map((a) => {
                const t = teachers.find((x) => x.id === a.teacher_id);
                const cls = classes.find((c) => c.id === a.class_id);
                const sec = sections.find((s) => s.id === a.section_id);
                const sub = subjects.find((s) => s.id === a.subject_id);
                return (
                  <div
                    key={a.id}
                    className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-2`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-[#172033]">
                        {t?.name_bn || 'Teacher'}
                      </span>
                      <span className="mx-1.5 text-[#94A3B8]">→</span>
                      <span className="text-[#15803D] font-medium">{cls?.name_bn}</span>
                      {sec && (
                        <span className="ml-1 text-[#0369A1] text-[11px]">
                          ({sec.name_bn} · {SHIFT_SHORT[sec.shift || 'day']} · {GENDER_GROUP_SHORT[sec.gender_group || 'combined']})
                        </span>
                      )}
                      <span className="mx-1.5 text-[#94A3B8]">·</span>
                      <span className="text-[#475569]">{sub?.name_bn}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          table: 'teacher_assignments',
                          id: a.id,
                          label: `${t?.name_bn || 'Teacher'} - ${sub?.name_bn || ''}`,
                        })
                      }
                      className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 cursor-pointer"
                      title="বণ্টন মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAssignTeacher}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-[#E2E8F0]"
            >
              <select
                value={assignForm.teacher_id}
                onChange={(e) => setAssignForm({ ...assignForm, teacher_id: e.target.value })}
                className={erpSelect}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name_bn}
                  </option>
                ))}
              </select>
              <select
                value={assignForm.class_id}
                onChange={(e) =>
                  setAssignForm({ ...assignForm, class_id: e.target.value, section_id: '' })
                }
                className={erpSelect}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_bn}
                  </option>
                ))}
              </select>
              <select
                value={assignForm.section_id}
                onChange={(e) => setAssignForm({ ...assignForm, section_id: e.target.value })}
                className={erpSelect}
              >
                <option value="">সকল শাখা (নির্দিষ্ট শাখা নয়)</option>
                {sections
                  .filter((sec) => sec.class_id === assignForm.class_id)
                  .map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name_bn} ({SHIFT_SHORT[sec.shift || 'day']} · {GENDER_GROUP_SHORT[sec.gender_group || 'combined']})
                    </option>
                  ))}
              </select>
              <select
                value={assignForm.subject_id}
                onChange={(e) => setAssignForm({ ...assignForm, subject_id: e.target.value })}
                className={erpSelect}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_bn}
                  </option>
                ))}
              </select>
              <button type="submit" className={`${erpBtnPrimary} sm:col-span-2`}>
                <Plus className="w-3.5 h-3.5" />
                <span>শিক্ষক বণ্টন করুন</span>
              </button>
            </form>
          </SectionCard>
          )}

          {showTeacherAccounts && (
          <SectionCard
            title="টিচার পোর্টাল লগইন ও গ্রেডিং নীতিমালা"
            subtitle="শিক্ষকের পোর্টাল অ্যাক্সেস তৈরি ও সক্রিয় গ্রেড স্কেল"
            actions={<KeyRound className="w-4 h-4 text-[#15803D]" />}
          >
            <form onSubmit={handleProvisionTeacherLogin} className={`${erpSubCard} p-3.5 space-y-2.5`}>
              <div className="font-semibold text-[#172033]">
                শিক্ষক প্রোফাইলে লগইন অ্যাকাউন্ট যুক্ত করুন
              </div>
              <select
                value={teacherAuthForm.teacherId}
                onChange={(e) =>
                  setTeacherAuthForm({ ...teacherAuthForm, teacherId: e.target.value })
                }
                className={`${erpSelect} w-full`}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name_bn} ({t.designation_bn})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  required
                  placeholder="Teacher Email *"
                  value={teacherAuthForm.email}
                  onChange={(e) =>
                    setTeacherAuthForm({ ...teacherAuthForm, email: e.target.value })
                  }
                  className={erpInput}
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    minLength={8}
                    placeholder="Password (min 8) *"
                    value={teacherAuthForm.password}
                    onChange={(e) =>
                      setTeacherAuthForm({ ...teacherAuthForm, password: e.target.value })
                    }
                    className={`${erpInput} font-mono flex-1`}
                  />
                  <button
                    type="button"
                    onClick={generateTeacherPassword}
                    className={`${erpBtnSecondary} px-2.5 shrink-0`}
                  >
                    অটো
                  </button>
                </div>
              </div>
              <button type="submit" className={`${erpBtnPrimary} w-full`}>
                টিচার পোর্টাল অ্যাকাউন্ট তৈরি ও লিঙ্ক করুন
              </button>
              <p className="text-[11px] text-[#64748B]">
                অ্যাকাউন্ট তৈরির পর সাথে সাথে কপি করার মতো লগইন স্লিপ দেখাবে। ওই অস্থায়ী পাসওয়ার্ড দিয়ে প্রথমবার লগইন করলে শিক্ষককে প্রোফাইল থেকে নিজের নতুন পাসওয়ার্ড সেট করার নির্দেশনা দেখাবে।
              </p>
            </form>

            {teacherCreatedSlip && (
              <div className={`${erpSubCard} p-3.5 bg-[#F0FDF4] border-[#BBF7D0] space-y-2 text-xs`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#15803D]">
                    {teacherCreatedSlip.name} — লগইন স্লিপ (একবারই দেখাবে)
                  </span>
                  <button
                    type="button"
                    onClick={() => setTeacherCreatedSlip(null)}
                    className="text-[#166534] text-[11px] font-semibold cursor-pointer"
                  >
                    বন্ধ
                  </button>
                </div>
                <div className="font-mono text-[11px] text-[#172033] break-all">
                  ইমেইল: {teacherCreatedSlip.email} · পাসওয়ার্ড:{' '}
                  <strong className="text-[#15803D]">{teacherCreatedSlip.password}</strong>
                </div>
                <button
                  type="button"
                  onClick={copyTeacherSlip}
                  className={`${erpBtnPrimary} min-h-[34px] px-3 py-1.5`}
                >
                  লগইন তথ্য কপি করুন (WhatsApp/SMS)
                </button>
              </div>
            )}

            <div className={`${erpSubCard} p-3.5 space-y-2.5`}>
              <div className="font-semibold text-[#172033]">
                সক্রিয় গ্রেডিং স্কেল ({policies[0]?.name || 'BISE Dhaka'})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px] text-[#475569] tabular-nums">
                {(policies[0]?.scale_json || []).map((row) => (
                  <div
                    key={row.grade}
                    className="bg-white px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-center"
                  >
                    <span className="font-bold text-[#172033]">{row.grade}</span> ({row.min_mark}-
                    {row.max_mark}) · {row.gpa}
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>
          )}
        </div>
      )}

      {/* Edit Section Modal */}
      {editingSection && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h4 className="text-sm font-bold text-[#172033]">শাখার তথ্য সম্পাদনা</h4>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateSection} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={erpLabel}>শিফট (Shift)</label>
                  <select
                    value={editingSection.shift || 'day'}
                    onChange={(e) =>
                      setEditingSection({
                        ...editingSection,
                        shift: e.target.value as 'morning' | 'day' | 'combined',
                      })
                    }
                    className={`${erpSelect} w-full`}
                  >
                    <option value="day">{SHIFT_LABELS.day}</option>
                    <option value="morning">{SHIFT_LABELS.morning}</option>
                    <option value="combined">{SHIFT_LABELS.combined}</option>
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শাখার ধরন (ছাত্র / ছাত্রী)</label>
                  <select
                    value={editingSection.gender_group || 'combined'}
                    onChange={(e) =>
                      setEditingSection({
                        ...editingSection,
                        gender_group: e.target.value as 'boys' | 'girls' | 'combined',
                      })
                    }
                    className={`${erpSelect} w-full`}
                  >
                    <option value="boys">{GENDER_GROUP_LABELS.boys}</option>
                    <option value="girls">{GENDER_GROUP_LABELS.girls}</option>
                    <option value="combined">{GENDER_GROUP_LABELS.combined}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={erpLabel}>শাখার নাম (বাংলা) *</label>
                <input
                  type="text"
                  required
                  value={editingSection.name_bn}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, name_bn: e.target.value })
                  }
                  placeholder="শাখার নাম (বাংলা)"
                  className={erpInput}
                />
              </div>
              <div>
                <label className={erpLabel}>Section Name (EN) *</label>
                <input
                  type="text"
                  required
                  value={editingSection.name_en}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, name_en: e.target.value })
                  }
                  placeholder="Section Name (EN)"
                  className={erpInput}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={erpLabel}>বিভাগ</label>
                  <select
                    value={editingSection.stream}
                    onChange={(e: any) =>
                      setEditingSection({ ...editingSection, stream: e.target.value })
                    }
                    className={`${erpSelect} w-full`}
                  >
                    <option value="General">General</option>
                    <option value="Science">Science</option>
                    <option value="Business Studies">Business Studies</option>
                    <option value="Humanities">Humanities</option>
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>আসন সংখ্যা</label>
                  <input
                    type="number"
                    min={1}
                    value={editingSection.capacity}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, capacity: Number(e.target.value) })
                    }
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className={erpBtnSecondary}
                >
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  আপডেট সংরক্ষণ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {editingSubject && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h4 className="text-sm font-bold text-[#172033]">বিষয়ের তথ্য সম্পাদনা</h4>
              <button
                type="button"
                onClick={() => setEditingSubject(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateSubject} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={erpLabel}>কোড *</label>
                  <input
                    type="text"
                    required
                    value={editingSubject.code}
                    onChange={(e) => setEditingSubject({ ...editingSubject, code: e.target.value })}
                    placeholder="Subject Code"
                    className={`${erpInput} font-mono`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>বিভাগ</label>
                  <select
                    value={editingSubject.stream}
                    onChange={(e: any) =>
                      setEditingSubject({ ...editingSubject, stream: e.target.value })
                    }
                    className={`${erpSelect} w-full`}
                  >
                    <option value="All">All</option>
                    <option value="General">General</option>
                    <option value="Science">Science</option>
                    <option value="Business Studies">Business Studies</option>
                    <option value="Humanities">Humanities</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={erpLabel}>বিষয়ের নাম (বাংলা) *</label>
                <input
                  type="text"
                  required
                  value={editingSubject.name_bn}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, name_bn: e.target.value })
                  }
                  placeholder="বিষয়ের নাম (বাংলা)"
                  className={erpInput}
                />
              </div>
              <div>
                <label className={erpLabel}>Subject Name (EN)</label>
                <input
                  type="text"
                  value={editingSubject.name_en}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, name_en: e.target.value })
                  }
                  placeholder="Subject Name (EN)"
                  className={erpInput}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={erpLabel}>পূর্ণমান</label>
                  <input
                    type="number"
                    min={1}
                    value={editingSubject.full_marks}
                    onChange={(e) =>
                      setEditingSubject({
                        ...editingSubject,
                        full_marks: Number(e.target.value),
                      })
                    }
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>পাস নম্বর</label>
                  <input
                    type="number"
                    min={0}
                    value={editingSubject.pass_marks}
                    onChange={(e) =>
                      setEditingSubject({
                        ...editingSubject,
                        pass_marks: Number(e.target.value),
                      })
                    }
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingSubject(null)}
                  className={erpBtnSecondary}
                >
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  আপডেট সংরক্ষণ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {deleteTarget && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-sm p-5 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626] font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>মুছে ফেলার নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              আপনি কি নিশ্চিতভাবে{' '}
              <strong className="text-[#172033]">&ldquo;{deleteTarget.label}&rdquo;</strong>{' '}
              স্থায়ীভাবে মুছে ফেলতে চান?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className={erpBtnSecondary}
              >
                না, বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className={erpBtnDanger}
              >
                {isDeleting ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
