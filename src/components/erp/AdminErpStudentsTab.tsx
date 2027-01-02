'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import {
  Users,
  Plus,
  Search,
  ArrowUpRight,
  QrCode,
  FileText,
  Upload,
  ShieldCheck,
  UserPlus,
  RefreshCw,
  Trash2,
  X,
  History,
  KeyRound,
  Edit3,
  Hash,
  Link2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import {
  deleteStorageObjectByUrl,
  DOCUMENTS_BUCKET,
  PRIVATE_STUDENT_DOCS_BUCKET,
  isPrivateStorageRef,
  uploadDocumentToStorage,
  uploadPrivateStudentDoc,
  resolveStorageUrl,
} from '@/lib/supabase/storage';
import { StudentIdCardModal } from './StudentIdCardModal';
import { StudentDirectoryPrintModal } from './StudentDirectoryPrintModal';
import { AdminRollManagementPanel, AdminGuardianDirectoryPanel } from './AdminRollAndGuardianPanels';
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
} from './ui/erp-styles';
import { EmptyState, StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  ClassSection,
  SchoolClass,
  StudentEnrollment,
  StudentGuardian,
  StudentRecord,
} from '@/types/erp';

export type StudentsViewMode = 'all' | 'directory' | 'rolls' | 'guardians' | 'promotion';

interface AdminErpStudentsTabProps {
  onToast: (msg: string) => void;
  view?: StudentsViewMode;
  mode?: 'admin' | 'teacher';
  onDataChanged?: () => void | Promise<void>;
}

export function AdminErpStudentsTab({
  onToast,
  view = 'all',
  mode = 'admin',
  onDataChanged,
}: AdminErpStudentsTabProps) {
  const isTeacherMode = mode === 'teacher';
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [guardians, setGuardians] = useState<StudentGuardian[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);

  const [subTab, setSubTab] = useState<'directory' | 'rolls' | 'guardians'>(
    view === 'rolls' || view === 'promotion' ? 'rolls' : view === 'guardians' ? 'guardians' : 'directory'
  );
  const activeView = view === 'all' ? subTab : view;

  const [search, setSearch] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'code' | 'roll'>('newest');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [idCardStudent, setIdCardStudent] = useState<StudentRecord | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPromoteOpen, setIsPromoteOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  const [newStudent, setNewStudent] = useState({
    full_name_bn: '',
    full_name_en: '',
    gender: 'male' as 'male' | 'female',
    date_of_birth: '2013-01-15',
    birth_registration_no: '',
    blood_group: '',
    phone: '',
    email: '',
    present_address: '',
    session_id: '',
    class_id: '',
    section_id: '',
    stream: 'General',
    roll_number: '1',
    guardian_name_bn: '',
    guardian_phone: '',
    guardian_relation: 'father' as 'father' | 'mother' | 'legal_guardian',
  });

  const [promoteForm, setPromoteForm] = useState({
    fromSessionId: '',
    fromClassId: '',
    toSessionId: '',
    toClassId: '',
    toSectionId: '',
    stream: 'General',
    startingRoll: '1',
    outcome: 'promoted' as 'promoted' | 'retained',
    selectedIds: [] as string[],
  });
  const [isPromoting, setIsPromoting] = useState(false);

  const [guardianForm, setGuardianForm] = useState({
    relation: 'father' as 'father' | 'mother' | 'legal_guardian',
    full_name_bn: '',
    full_name_en: '',
    phone: '',
    email: '',
    nid_number: '',
  });

  const [docForm, setDocForm] = useState({
    doc_type: 'birth_certificate',
    title: '',
  });

  const [accountForm, setAccountForm] = useState({
    target: 'student' as 'student' | 'guardian',
    email: '',
    password: '',
  });
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  const [editingStudent, setEditingStudent] = useState<{
    id: string;
    full_name_bn: string;
    full_name_en: string;
    gender: 'male' | 'female' | 'other';
    date_of_birth: string;
    birth_registration_no: string;
    blood_group: string;
    phone: string;
    email: string;
    present_address: string;
    status: StudentRecord['status'];
    current_class_id: string;
    current_section_id: string;
    enrollment_id: string | null;
    roll_number: string;
    stream: string;
  } | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [deletingStudent, setDeletingStudent] = useState<StudentRecord | null>(null);
  const [deletingGuardian, setDeletingGuardian] = useState<StudentGuardian | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<any | null>(null);
  const [isMutatingDelete, setIsMutatingDelete] = useState(false);

  const fetchStudentsData = useCallback(async () => {
    if (isTeacherMode) {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/students/manage', { headers });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'শিক্ষার্থী তথ্য লোড ব্যর্থ');
      }
      return {
        stList: (json.students || []) as StudentRecord[],
        sesList: (json.sessions || []) as AcademicSession[],
        clsList: (json.classes || []) as SchoolClass[],
        secList: (json.sections || []) as ClassSection[],
        enrList: (json.enrollments || []) as StudentEnrollment[],
        grdList: (json.guardians || []) as StudentGuardian[],
        docList: (json.documents || []) as any[],
      };
    }

    const [stRes, sesRes, clsRes, secRes, enrRes, grdRes, docRes] = await Promise.all([
      (supabase.from('students') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('class_sections') as any).select('*').order('name_en', { ascending: true }),
      (supabase.from('student_enrollments') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('student_guardians') as any).select('*'),
      (supabase.from('student_documents') as any).select('*').order('created_at', { ascending: false }),
    ]);
    const firstErr =
      stRes.error || sesRes.error || clsRes.error || secRes.error || enrRes.error || grdRes.error || docRes.error;
    if (firstErr) throw firstErr;
    return {
      stList: (stRes.data || []) as StudentRecord[],
      sesList: (sesRes.data || []) as AcademicSession[],
      clsList: (clsRes.data || []) as SchoolClass[],
      secList: (secRes.data || []) as ClassSection[],
      enrList: (enrRes.data || []) as StudentEnrollment[],
      grdList: (grdRes.data || []) as StudentGuardian[],
      docList: (docRes.data || []) as any[],
    };
  }, [isTeacherMode]);

  const applyStudentsData = useCallback((data: Awaited<ReturnType<typeof fetchStudentsData>>) => {
    setStudents(data.stList);
    setSessions(data.sesList);
    setClasses(data.clsList);
    setSections(data.secList);
    setEnrollments(data.enrList);
    setGuardians(data.grdList);
    setDocuments(data.docList);

    setSelectedStudent((prev) => (prev ? data.stList.find((s) => s.id === prev.id) || null : null));

    const currentSes = data.sesList.find((s) => s.is_current) || data.sesList[0];
    if (currentSes) {
      setNewStudent((p) => ({ ...p, session_id: p.session_id || currentSes.id }));
      setPromoteForm((p) => ({
        ...p,
        fromSessionId: p.fromSessionId || currentSes.id,
        toSessionId: p.toSessionId || currentSes.id,
      }));
    }
    if (data.clsList[0]) {
      setNewStudent((p) => ({ ...p, class_id: p.class_id || data.clsList[0].id }));
      setPromoteForm((p) => ({
        ...p,
        fromClassId: p.fromClassId || data.clsList[0].id,
        toClassId: p.toClassId || data.clsList[Math.min(1, data.clsList.length - 1)].id,
      }));
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchStudentsData();
      applyStudentsData(data);
    } catch (err: any) {
      onToast('শিক্ষার্থী তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchStudentsData, applyStudentsData, onToast]);

  useEffect(() => {
    let active = true;
    fetchStudentsData()
      .then((data) => {
        if (active) applyStudentsData(data);
      })
      .catch((err: any) => {
        if (active) onToast('শিক্ষার্থী তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchStudentsData, applyStudentsData, onToast]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const sessionMap = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  const getCurrentEnrollment = useCallback(
    (st: StudentRecord) =>
      enrollments.find((e) => e.student_id === st.id && e.session_id === st.current_session_id) ||
      enrollments.find((e) => e.student_id === st.id) ||
      null,
    [enrollments]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const addrQ = addressFilter.trim().toLowerCase();
    const list = students.filter((st) => {
      const enr = getCurrentEnrollment(st);
      const presentAddr = (st.present_address || '').toLowerCase();
      const permanentAddr = (st.permanent_address || '').toLowerCase();
      const matchQ =
        !q ||
        st.student_code.toLowerCase().includes(q) ||
        st.full_name_bn.toLowerCase().includes(q) ||
        st.full_name_en.toLowerCase().includes(q) ||
        presentAddr.includes(q) ||
        permanentAddr.includes(q) ||
        (st.phone && st.phone.includes(q)) ||
        (enr?.roll_number !== undefined && String(enr.roll_number) === q);
      const matchAddr = !addrQ || presentAddr.includes(addrQ) || permanentAddr.includes(addrQ);
      const matchSession = sessionFilter === 'all' || st.current_session_id === sessionFilter;
      const matchClass = classFilter === 'all' || st.current_class_id === classFilter;
      const matchSection = sectionFilter === 'all' || st.current_section_id === sectionFilter;
      const matchStatus = statusFilter === 'all' || st.status === statusFilter;
      return matchQ && matchAddr && matchSession && matchClass && matchSection && matchStatus;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.full_name_en.localeCompare(b.full_name_en));
    }
    if (sortBy === 'code') {
      return [...list].sort((a, b) => a.student_code.localeCompare(b.student_code));
    }
    if (sortBy === 'roll') {
      return [...list].sort(
        (a, b) =>
          (getCurrentEnrollment(a)?.roll_number ?? 999999) -
          (getCurrentEnrollment(b)?.roll_number ?? 999999)
      );
    }
    return list;
  }, [
    students,
    search,
    addressFilter,
    sessionFilter,
    classFilter,
    sectionFilter,
    statusFilter,
    sortBy,
    getCurrentEnrollment,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(addressFilter.trim()) ||
    sessionFilter !== 'all' ||
    classFilter !== 'all' ||
    sectionFilter !== 'all' ||
    statusFilter !== 'all';

  const resetDirectoryFilters = () => {
    setSearch('');
    setAddressFilter('');
    setSessionFilter('all');
    setClassFilter('all');
    setSectionFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const filterSummary = useMemo(() => {
    const statusMap: Record<string, string> = {
      all: 'সকল অবস্থা',
      active: 'সক্রিয়',
      inactive: 'নিষ্ক্রিয়',
      promoted: 'উত্তীর্ণ',
      graduated: 'পাসকৃত',
      transferred: 'টিসি প্রাপ্ত',
      suspended: 'স্থগিত',
    };
    const sortMap: Record<string, string> = {
      newest: 'সর্বশেষ যুক্ত',
      roll: 'রোল ক্রমানুসারে',
      code: 'Student ID ক্রম',
      name: 'নাম (A-Z)',
    };
    return {
      sessionLabel:
        sessionFilter === 'all'
          ? 'সকল শিক্ষাবর্ষ'
          : sessionMap.get(sessionFilter)?.name || 'নির্বাচিত শিক্ষাবর্ষ',
      classLabel:
        classFilter === 'all'
          ? 'সকল শ্রেণি'
          : classMap.get(classFilter)?.name_bn || 'নির্বাচিত শ্রেণি',
      sectionLabel:
        sectionFilter === 'all'
          ? 'সকল শাখা'
          : sectionMap.get(sectionFilter)?.name_bn || 'নির্বাচিত শাখা',
      addressLabel: addressFilter.trim(),
      searchLabel: search.trim(),
      statusLabel: statusMap[statusFilter] || statusFilter,
      sortLabel: sortMap[sortBy] || sortBy,
    };
  }, [
    sessionFilter,
    classFilter,
    sectionFilter,
    addressFilter,
    search,
    statusFilter,
    sortBy,
    sessionMap,
    classMap,
    sectionMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, safePage]);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.full_name_bn || !newStudent.session_id || !newStudent.class_id) {
      onToast('শিক্ষার্থীর নাম, শিক্ষাবর্ষ ও শ্রেণি আবশ্যক।');
      return;
    }

    try {
      let studentCode = '';

      if (isTeacherMode) {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/students/manage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            full_name_bn: newStudent.full_name_bn.trim(),
            full_name_en: (newStudent.full_name_en || newStudent.full_name_bn).trim(),
            gender: newStudent.gender,
            date_of_birth: newStudent.date_of_birth,
            birth_registration_no: newStudent.birth_registration_no.trim() || '',
            blood_group: newStudent.blood_group.trim() || '',
            phone: newStudent.phone.trim() || '',
            email: newStudent.email.trim() || '',
            present_address: newStudent.present_address.trim() || '',
            session_id: newStudent.session_id,
            class_id: newStudent.class_id,
            section_id: newStudent.section_id || null,
            stream: newStudent.stream || 'General',
            roll_number: Math.max(1, Number(newStudent.roll_number) || 1),
            guardian_name_bn: newStudent.guardian_name_bn.trim() || '',
            guardian_phone: newStudent.guardian_phone.trim() || '',
            guardian_relation: newStudent.guardian_relation,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'শিক্ষার্থী সংরক্ষণ ব্যর্থ');
        studentCode = json.studentCode || json.student?.student_code || '';
      } else {
        const ses = sessionMap.get(newStudent.session_id);
        const yearNum = Number(ses?.name?.match(/\d{4}/)?.[0]) || new Date().getFullYear();

        try {
          const { data: rpcCode } = await (supabase as any).rpc('generate_student_code', { p_year: yearNum });
          if (typeof rpcCode === 'string' && rpcCode.startsWith('MRHS-')) {
            studentCode = rpcCode;
          }
        } catch {
          // Fallback if sequence RPC is not applied
        }
        if (!studentCode) {
          const { data: latestStudents } = await (supabase.from('students') as any)
            .select('student_code')
            .ilike('student_code', `MRHS-${yearNum}-%`)
            .order('student_code', { ascending: false })
            .limit(1);
          const lastNum = Number(String(latestStudents?.[0]?.student_code || '').split('-')[2]) || 1000;
          studentCode = `MRHS-${yearNum}-${String(lastNum + 1).padStart(4, '0')}`;
        }

        const { data: created, error: stErr } = await (supabase.from('students') as any)
          .insert({
            student_code: studentCode,
            full_name_bn: newStudent.full_name_bn.trim(),
            full_name_en: (newStudent.full_name_en || newStudent.full_name_bn).trim(),
            gender: newStudent.gender,
            date_of_birth: newStudent.date_of_birth,
            birth_registration_no: newStudent.birth_registration_no.trim() || null,
            blood_group: newStudent.blood_group.trim() || null,
            phone: newStudent.phone.trim() || null,
            email: newStudent.email.trim() || null,
            present_address: newStudent.present_address.trim() || null,
            current_session_id: newStudent.session_id,
            current_class_id: newStudent.class_id,
            current_section_id: newStudent.section_id || null,
            status: 'active',
          })
          .select()
          .single();

        if (stErr || !created) throw new Error(stErr?.message || 'Student insert failed');

        const { error: enrErr } = await (supabase.from('student_enrollments') as any).insert({
          student_id: created.id,
          session_id: newStudent.session_id,
          class_id: newStudent.class_id,
          section_id: newStudent.section_id || null,
          stream: newStudent.stream || 'General',
          roll_number: Math.max(1, Number(newStudent.roll_number) || 1),
          enrollment_status: 'active',
        });

        if (enrErr) {
          await (supabase.from('students') as any).delete().eq('id', created.id);
          throw new Error(
            enrErr.message.includes('unique') || enrErr.message.includes('duplicate')
              ? 'এই শ্রেণি ও শাখায় উক্ত রোল নম্বর ইতিমধ্যেই ব্যবহৃত হয়েছে।'
              : enrErr.message
          );
        }

        if (newStudent.guardian_name_bn.trim() && newStudent.guardian_phone.trim()) {
          let guardianMasterId: string | null = null;
          try {
            const { data: gMaster } = await (supabase.from('guardians') as any)
              .upsert(
                {
                  full_name_bn: newStudent.guardian_name_bn.trim(),
                  full_name_en: newStudent.guardian_name_bn.trim(),
                  phone: newStudent.guardian_phone.trim(),
                },
                { onConflict: 'phone' }
              )
              .select('id')
              .single();
            guardianMasterId = gMaster?.id || null;
          } catch {
            // Best-effort sync
          }

          const { error: grdErr } = await (supabase.from('student_guardians') as any).insert({
            student_id: created.id,
            guardian_id: guardianMasterId,
            relation: newStudent.guardian_relation,
            full_name_bn: newStudent.guardian_name_bn.trim(),
            phone: newStudent.guardian_phone.trim(),
            is_primary: true,
          });
          if (grdErr) throw grdErr;
        }
      }

      onToast(`✓ শিক্ষার্থী নিবন্ধিত হয়েছে (${studentCode})`);
      setIsAddOpen(false);
      setNewStudent((p) => ({
        ...p,
        full_name_bn: '',
        full_name_en: '',
        birth_registration_no: '',
        phone: '',
        email: '',
        present_address: '',
        guardian_name_bn: '',
        guardian_phone: '',
      }));
      await loadData();
      if (onDataChanged) void onDataChanged();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || 'শিক্ষার্থী সংরক্ষণ ব্যর্থ'));
    }
  };

  const handlePromoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (promoteForm.selectedIds.length === 0) {
      onToast('অন্তত একজন শিক্ষার্থী নির্বাচন করুন।');
      return;
    }
    setIsPromoting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/students/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          studentIds: promoteForm.selectedIds,
          targetSessionId: promoteForm.toSessionId,
          targetClassId: promoteForm.toClassId,
          targetSectionId: promoteForm.toSectionId || null,
          stream: promoteForm.stream || 'General',
          startingRoll: Math.max(1, Number(promoteForm.startingRoll) || 1),
          outcome: promoteForm.outcome,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Promotion failed');
      onToast(`✓ ${json.promotedCount} জন শিক্ষার্থী পরবর্তী শ্রেণিতে উন্নীত হয়েছে (পূর্বের রোল সংরক্ষিত)`);
      setIsPromoteOpen(false);
      setPromoteForm((p) => ({ ...p, selectedIds: [] }));
      loadData();
    } catch (err: any) {
      onToast('প্রমোশন ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsPromoting(false);
    }
  };

  const handleAddGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !guardianForm.full_name_bn || !guardianForm.phone) return;
    try {
      if (isTeacherMode) {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/students/guardians', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            student_id: selectedStudent.id,
            relation: guardianForm.relation,
            full_name_bn: guardianForm.full_name_bn.trim(),
            full_name_en: guardianForm.full_name_en.trim() || '',
            phone: guardianForm.phone.trim(),
            email: guardianForm.email.trim() || '',
            nid_number: guardianForm.nid_number.trim() || '',
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'অভিভাবক যুক্ত করা যায়নি');
      } else {
        let guardianMasterId: string | null = null;
        try {
          const { data: gMaster } = await (supabase.from('guardians') as any)
            .upsert(
              {
                full_name_bn: guardianForm.full_name_bn.trim(),
                full_name_en: (guardianForm.full_name_en || guardianForm.full_name_bn).trim(),
                phone: guardianForm.phone.trim(),
                email: guardianForm.email.trim() || null,
                nid_number: guardianForm.nid_number.trim() || null,
              },
              { onConflict: 'phone' }
            )
            .select('id')
            .single();
          guardianMasterId = gMaster?.id || null;
        } catch {
          // Best-effort sync
        }

        const { error } = await (supabase.from('student_guardians') as any).insert({
          student_id: selectedStudent.id,
          guardian_id: guardianMasterId,
          relation: guardianForm.relation,
          full_name_bn: guardianForm.full_name_bn.trim(),
          full_name_en: guardianForm.full_name_en.trim() || null,
          phone: guardianForm.phone.trim(),
          email: guardianForm.email.trim() || null,
          nid_number: guardianForm.nid_number.trim() || null,
          is_primary: guardians.filter((g) => g.student_id === selectedStudent.id).length === 0,
        });
        if (error) throw error;
      }

      onToast('✓ অভিভাবকের তথ্য যুক্ত হয়েছে');
      setGuardianForm({ relation: 'father', full_name_bn: '', full_name_en: '', phone: '', email: '', nid_number: '' });
      await loadData();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const openEditStudentModal = (st: StudentRecord) => {
    const enr = getCurrentEnrollment(st);
    setEditingStudent({
      id: st.id,
      full_name_bn: st.full_name_bn,
      full_name_en: st.full_name_en,
      gender: st.gender,
      date_of_birth: st.date_of_birth,
      birth_registration_no: st.birth_registration_no || '',
      blood_group: st.blood_group || '',
      phone: st.phone || '',
      email: st.email || '',
      present_address: st.present_address || '',
      status: st.status,
      current_class_id: st.current_class_id || '',
      current_section_id: st.current_section_id || '',
      enrollment_id: enr?.id || null,
      roll_number: String(enr?.roll_number ?? 1),
      stream: enr?.stream || 'General',
    });
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setIsSavingEdit(true);
    try {
      if (isTeacherMode) {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/students/manage', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            id: editingStudent.id,
            full_name_bn: editingStudent.full_name_bn.trim(),
            full_name_en: (editingStudent.full_name_en || editingStudent.full_name_bn).trim(),
            gender: editingStudent.gender,
            date_of_birth: editingStudent.date_of_birth,
            birth_registration_no: editingStudent.birth_registration_no.trim() || '',
            blood_group: editingStudent.blood_group.trim() || '',
            phone: editingStudent.phone.trim() || '',
            email: editingStudent.email.trim() || '',
            present_address: editingStudent.present_address.trim() || '',
            status: editingStudent.status,
            current_class_id: editingStudent.current_class_id || null,
            current_section_id: editingStudent.current_section_id || null,
            enrollment_id: editingStudent.enrollment_id,
            roll_number: Math.max(1, Number(editingStudent.roll_number) || 1),
            stream: editingStudent.stream || 'General',
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'আপডেট ব্যর্থ');
      } else {
        const { error: stErr } = await (supabase.from('students') as any)
          .update({
            full_name_bn: editingStudent.full_name_bn.trim(),
            full_name_en: (editingStudent.full_name_en || editingStudent.full_name_bn).trim(),
            gender: editingStudent.gender,
            date_of_birth: editingStudent.date_of_birth,
            birth_registration_no: editingStudent.birth_registration_no.trim() || null,
            blood_group: editingStudent.blood_group.trim() || null,
            phone: editingStudent.phone.trim() || null,
            email: editingStudent.email.trim() || null,
            present_address: editingStudent.present_address.trim() || null,
            status: editingStudent.status,
            current_class_id: editingStudent.current_class_id || null,
            current_section_id: editingStudent.current_section_id || null,
          })
          .eq('id', editingStudent.id);

        if (stErr) throw stErr;

        if (editingStudent.enrollment_id) {
          const { error: enrErr } = await (supabase.from('student_enrollments') as any)
            .update({
              class_id: editingStudent.current_class_id || undefined,
              section_id: editingStudent.current_section_id || null,
              roll_number: Math.max(1, Number(editingStudent.roll_number) || 1),
              stream: editingStudent.stream || 'General',
            })
            .eq('id', editingStudent.enrollment_id);
          if (enrErr) {
            throw new Error(
              enrErr.message.includes('unique') || enrErr.message.includes('duplicate')
                ? 'উক্ত শ্রেণি/শাখায় এই রোল নম্বর ইতিমধ্যেই অন্য শিক্ষার্থীর নামে রয়েছে।'
                : enrErr.message
            );
          }
        }
      }

      onToast('✓ শিক্ষার্থীর তথ্য আপডেট হয়েছে');
      setEditingStudent(null);
      await loadData();
      if (onDataChanged) void onDataChanged();
    } catch (err: any) {
      onToast('আপডেট ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!deletingStudent) return;
    setIsMutatingDelete(true);
    try {
      const studentDocs = documents.filter((d) => d.student_id === deletingStudent.id);
      const { error } = await (supabase.from('students') as any).delete().eq('id', deletingStudent.id);
      if (error) throw error;

      for (const doc of studentDocs) {
        if (doc.file_url) {
          await deleteStorageObjectByUrl(doc.file_url, DOCUMENTS_BUCKET);
        }
      }
      onToast(`✓ শিক্ষার্থী (${deletingStudent.student_code}) মুছে ফেলা হয়েছে`);
      if (selectedStudent?.id === deletingStudent.id) setSelectedStudent(null);
      setDeletingStudent(null);
      loadData();
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('result_audit_logs is immutable')) {
        onToast(
          'শিক্ষার্থী মুছতে সমস্যা হয়েছে: অনুগ্রহ করে Supabase SQL Editor-এ 014_fix_result_audit_fk_cascade.sql রান করুন।'
        );
      } else {
        onToast('শিক্ষার্থী মুছতে সমস্যা হয়েছে: ' + msg);
      }
    } finally {
      setIsMutatingDelete(false);
    }
  };

  const handleConfirmDeleteGuardian = async () => {
    if (!deletingGuardian) return;
    setIsMutatingDelete(true);
    try {
      const { error } = await (supabase.from('student_guardians') as any)
        .delete()
        .eq('id', deletingGuardian.id);
      if (error) throw error;
      onToast('✓ অভিভাবকের তথ্য মুছে ফেলা হয়েছে');
      setDeletingGuardian(null);
      loadData();
    } catch (err: any) {
      onToast('অভিভাবক মুছতে সমস্যা হয়েছে: ' + (err?.message || ''));
    } finally {
      setIsMutatingDelete(false);
    }
  };

  const handleConfirmDeleteDoc = async () => {
    if (!deletingDoc) return;
    setIsMutatingDelete(true);
    try {
      const { error } = await (supabase.from('student_documents') as any).delete().eq('id', deletingDoc.id);
      if (error) throw error;
      if (deletingDoc.file_url) {
        const bucket = isPrivateStorageRef(deletingDoc.file_url)
          ? PRIVATE_STUDENT_DOCS_BUCKET
          : DOCUMENTS_BUCKET;
        const cleanRef = deletingDoc.file_url.replace(`${PRIVATE_STUDENT_DOCS_BUCKET}:`, '');
        await deleteStorageObjectByUrl(cleanRef, bucket);
      }
      onToast('✓ নথি মুছে ফেলা হয়েছে');
      setDeletingDoc(null);
      loadData();
    } catch (err: any) {
      onToast('নথি মুছতে সমস্যা হয়েছে: ' + (err?.message || ''));
    } finally {
      setIsMutatingDelete(false);
    }
  };

  const handleOpenStudentDoc = async (doc: any) => {
    if (!doc?.file_url) return;
    if (!isPrivateStorageRef(doc.file_url)) {
      const safeDocUrl = sanitizeHttpUrl(doc.file_url);
      if (!safeDocUrl) {
        onToast('অবৈধ নথির লিংক।');
        return;
      }
      window.open(safeDocUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/documents/signed-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          refOrUrl: doc.file_url,
          studentId: doc.student_id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.signedUrl) {
        throw new Error(json.error || 'Signed URL unavailable');
      }
      const safeSignedUrl = sanitizeHttpUrl(json.signedUrl);
      if (!safeSignedUrl) throw new Error('Unsafe document URL');
      window.open(safeSignedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      onToast('নথি খোলা যায়নি: ' + (err?.message || ''));
    }
  };

  const handleUploadStudentDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStudent) return;
    setIsUploadingDoc(true);
    try {
      if (isTeacherMode) {
        const headers = await getAuthHeaders();
        const fd = new FormData();
        fd.append('studentId', selectedStudent.id);
        fd.append('docType', docForm.doc_type);
        fd.append('title', docForm.title.trim() || file.name);
        fd.append('file', file);

        const res = await fetch('/api/erp/students/documents', {
          method: 'POST',
          headers,
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'নথি আপলোড ব্যর্থ');
      } else {
        let storedUrl = '';
        try {
          const { privateRef } = await uploadPrivateStudentDoc(file, 'student-docs');
          storedUrl = privateRef;
        } catch {
          const { publicUrl } = await uploadDocumentToStorage(file, 'student-docs');
          storedUrl = publicUrl;
        }
        const { error } = await (supabase.from('student_documents') as any).insert({
          student_id: selectedStudent.id,
          doc_type: docForm.doc_type,
          title: docForm.title.trim() || file.name,
          file_url: storedUrl,
          file_name: file.name,
        });
        if (error) throw error;
      }

      onToast('✓ শিক্ষার্থীর নথি সুরক্ষিতভাবে সংরক্ষিত হয়েছে');
      setDocForm({ doc_type: 'birth_certificate', title: '' });
      await loadData();
    } catch (err: any) {
      onToast('নথি আপলোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleCreatePortalAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !accountForm.email || !accountForm.password) return;
    setIsCreatingAccount(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          email: accountForm.email.trim(),
          password: accountForm.password,
          fullName: selectedStudent.full_name_en || selectedStudent.full_name_bn,
          phone: selectedStudent.phone || undefined,
          role: accountForm.target,
          ...(accountForm.target === 'student'
            ? { linkStudentId: selectedStudent.id }
            : { linkGuardianStudentId: selectedStudent.id }),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Account creation failed');
      onToast(`✓ ${accountForm.target === 'student' ? 'শিক্ষার্থী' : 'অভিভাবক'} পোর্টাল অ্যাকাউন্ট তৈরি হয়েছে`);
      setAccountForm({ target: 'student', email: '', password: '' });
      loadData();
    } catch (err: any) {
      onToast('অ্যাকাউন্ট তৈরি ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const candidatesForPromote = useMemo(() => {
    return students.filter((s) => {
      if (promoteForm.fromSessionId && s.current_session_id !== promoteForm.fromSessionId) return false;
      if (promoteForm.fromClassId && s.current_class_id !== promoteForm.fromClassId) return false;
      return s.status === 'active';
    });
  }, [students, promoteForm.fromSessionId, promoteForm.fromClassId]);

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      {(activeView === 'directory' || activeView === 'rolls' || activeView === 'promotion') && (
        <div className={`${erpCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          {view === 'all' ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSubTab('directory')}
                className={subTab === 'directory' ? erpBtnPrimary : erpBtnSecondary}
              >
                <Users className="w-4 h-4" />
                <span>শিক্ষার্থী তালিকা ({students.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('rolls')}
                className={subTab === 'rolls' ? erpBtnPrimary : erpBtnSecondary}
              >
                <Hash className="w-4 h-4" />
                <span>রোল ও এনরোলমেন্ট</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('guardians')}
                className={subTab === 'guardians' ? erpBtnPrimary : erpBtnSecondary}
              >
                <Link2 className="w-4 h-4" />
                <span>অভিভাবক ডিরেক্টরি</span>
              </button>
            </div>
          ) : (
            <div className="text-xs text-[#64748B]">
              {activeView === 'directory' ? (
                <>
                  মোট নিবন্ধিত শিক্ষার্থী:{' '}
                  <strong className="text-[#172033] tabular-nums">{students.length} জন</strong> · ফিল্টারকৃত:{' '}
                  <strong className="text-[#15803D] tabular-nums">{filteredStudents.length} জন</strong>
                </>
              ) : (
                <>
                  সেশন-ভিত্তিক এনরোলমেন্ট ও শ্রেণি প্রমোশন ({enrollments.length} টি রেকর্ড)
                </>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {activeView === 'directory' && (
              <button
                type="button"
                onClick={() => setIsPrintOpen(true)}
                disabled={filteredStudents.length === 0}
                className={erpBtnSecondary}
              >
                <Printer className="w-4 h-4 text-[#15803D]" />
                <span>প্রিন্ট / PDF ({filteredStudents.length})</span>
              </button>
            )}
            {!isTeacherMode && (
              <button
                type="button"
                onClick={() => setIsPromoteOpen(true)}
                className={erpBtnSecondary}
              >
                <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                <span>শ্রেণি প্রমোশন</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className={erpBtnPrimary}
            >
              <Plus className="w-4 h-4" />
              <span>নতুন শিক্ষার্থী ভর্তি</span>
            </button>
          </div>
        </div>
      )}

      {(activeView === 'rolls' || activeView === 'promotion') && (
        <AdminRollManagementPanel
          sessions={sessions}
          classes={classes}
          sections={sections}
          onToast={onToast}
          onRefreshParent={loadData}
        />
      )}

      {activeView === 'guardians' && (
        <AdminGuardianDirectoryPanel
          students={students}
          onToast={onToast}
          onRefreshParent={loadData}
        />
      )}

      {activeView === 'directory' && (
        <>
          {/* Filters */}
          <div className={`${erpCard} p-4 space-y-3`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Student ID, নাম, ফোন, ঠিকানা বা রোল নম্বর..."
                  className={`${erpInput} pl-9`}
                />
              </div>
              <div className="sm:col-span-2 relative">
                <MapPin className="w-4 h-4 text-[#15803D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={addressFilter}
                  onChange={(e) => {
                    setAddressFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="ঠিকানা / এলাকা দিয়ে ফিল্টার (যেমন: মদনপুর, বন্দর)..."
                  className={`${erpInput} pl-9`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={sessionFilter}
                onChange={(e) => {
                  setSessionFilter(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="all">সকল শিক্ষাবর্ষ</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setSectionFilter('all');
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="all">সকল শ্রেণি</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name_bn}</option>
                ))}
              </select>
              <select
                value={sectionFilter}
                onChange={(e) => {
                  setSectionFilter(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="all">সকল শাখা</option>
                {sections
                  .filter((sec) => classFilter === 'all' || sec.class_id === classFilter)
                  .map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name_bn}
                    </option>
                  ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className={erpSelect}
              >
                <option value="all">সকল অবস্থা</option>
                <option value="active">সক্রিয় (Active)</option>
                <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
                <option value="promoted">উত্তীর্ণ (Promoted)</option>
                <option value="graduated">পাসকৃত (Graduated)</option>
                <option value="transferred">টিসি প্রাপ্ত (Transferred)</option>
                <option value="suspended">স্থগিত (Suspended)</option>
              </select>
              <div className="flex gap-2">
                <select
                  value={sortBy}
                  onChange={(e: any) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className={`${erpSelect} flex-1 min-w-0`}
                >
                  <option value="newest">সর্বশেষ যুক্ত</option>
                  <option value="roll">রোল ক্রমানুসারে</option>
                  <option value="code">Student ID ক্রম</option>
                  <option value="name">নাম (A-Z)</option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetDirectoryFilters}
                    title="ফিল্টার রিসেট করুন"
                    className={`${erpBtnSecondary} px-2.5 shrink-0`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Directory List */}
          {loading ? (
            <div className={`${erpCard} py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2`}>
              <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
              <span>শিক্ষার্থী তালিকা লোড হচ্ছে...</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="কোনো নিবন্ধিত শিক্ষার্থী পাওয়া যায়নি"
              description="ফিল্টার পরিবর্তন করুন অথবা নতুন শিক্ষার্থী যুক্ত করুন।"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedStudents.map((st) => {
                  const enr = getCurrentEnrollment(st);
                  const cls = st.current_class_id ? classMap.get(st.current_class_id) : null;
                  const ses = st.current_session_id ? sessionMap.get(st.current_session_id) : null;
                  const sec = st.current_section_id ? sectionMap.get(st.current_section_id) : null;
                  const photo = resolveStorageUrl(st.photo_url);

                  return (
                    <div
                      key={st.id}
                      className={`${erpCard} p-4 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative w-12 h-14 rounded-lg overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0 flex items-center justify-center">
                          {photo ? (
                            <Image
                              src={photo}
                              alt={st.full_name_en}
                              fill
                              sizes="48px"
                              referrerPolicy="no-referrer"
                              className="object-cover"
                            />
                          ) : (
                            <Users className="w-5 h-5 text-[#94A3B8]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#15803D] tabular-nums">
                              {st.student_code}
                            </span>
                            <StatusBadge tone={getSemanticTone(st.status)}>{st.status}</StatusBadge>
                          </div>
                          <h4 className="font-bold text-[#172033] text-sm truncate mt-0.5">{st.full_name_bn}</h4>
                          <div className="text-[11px] text-[#64748B] truncate">{st.full_name_en}</div>
                          <div className="text-xs text-[#475569] font-medium mt-1 tabular-nums">
                            {cls?.name_bn || '—'}
                            {sec
                              ? ` (${sec.name_bn}${sec.shift ? ` · ${sec.shift === 'morning' ? 'প্রভাতি' : sec.shift === 'day' ? 'দিবা' : 'সম্মিলিত'}` : ''}${sec.gender_group && sec.gender_group !== 'combined' ? ` · ${sec.gender_group === 'boys' ? 'ছাত্র' : 'ছাত্রী'}` : ''})`
                              : ''}{' '}
                            · রোল #{enr?.roll_number ?? '—'} · {ses?.name || '—'}
                          </div>
                          {st.present_address && (
                            <div className="text-[11px] text-[#64748B] mt-1 flex items-start gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{st.present_address}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-[#E2E8F0]">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(st)}
                          className={`${erpBtnSecondary} flex-1 min-h-[36px] px-2.5 py-1.5`}
                        >
                          প্রোফাইল ও ইতিহাস
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStudentModal(st)}
                          title="তথ্য সম্পাদনা"
                          className={`${erpBtnSecondary} min-h-[36px] px-2.5 py-1.5`}
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#475569]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIdCardStudent(st)}
                          className={`${erpBtnSecondary} min-h-[36px] px-2.5 py-1.5 text-[#15803D] border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7]`}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>QR ID</span>
                        </button>
                        {!isTeacherMode && (
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(st)}
                            title="শিক্ষার্থী মুছুন"
                            className={`${erpBtnDangerSoft} min-h-[36px] px-2.5 py-1.5`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Bar */}
              {totalPages > 1 && (
                <div className={`${erpCard} px-4 py-3 flex items-center justify-between text-xs`}>
                  <span className="text-[#64748B] tabular-nums">
                    পৃষ্ঠা {safePage} / {totalPages} · মোট {filteredStudents.length} জন শিক্ষার্থী
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className={`${erpBtnSecondary} min-h-[34px] px-3 py-1`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> পূর্ববর্তী
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className={`${erpBtnSecondary} min-h-[34px] px-3 py-1`}
                    >
                      পরবর্তী <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Modal: Add Student */}
      {isAddOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-2xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#15803D]" />
                <span>নতুন শিক্ষার্থী নিবন্ধন (SIS)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={erpLabel}>নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={newStudent.full_name_bn}
                    onChange={(e) => setNewStudent({ ...newStudent, full_name_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Full Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={newStudent.full_name_en}
                    onChange={(e) => setNewStudent({ ...newStudent, full_name_en: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>শিক্ষাবর্ষ *</label>
                  <select
                    value={newStudent.session_id}
                    onChange={(e) => setNewStudent({ ...newStudent, session_id: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শ্রেণি *</label>
                  <select
                    value={newStudent.class_id}
                    onChange={(e) =>
                      setNewStudent({ ...newStudent, class_id: e.target.value, section_id: '' })
                    }
                    className={`${erpSelect} w-full`}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_bn}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শাখা (ঐচ্ছিক)</label>
                  <select
                    value={newStudent.section_id}
                    onChange={(e) => setNewStudent({ ...newStudent, section_id: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="">সাধারণ (No Section)</option>
                    {sections
                      .filter((sec) => sec.class_id === newStudent.class_id)
                      .map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name_bn} ({sec.shift === 'morning' ? 'প্রভাতি' : sec.shift === 'combined' ? 'সম্মিলিত' : 'দিবা'} · {sec.gender_group === 'boys' ? 'ছাত্র' : sec.gender_group === 'girls' ? 'ছাত্রী' : 'সম্মিলিত'})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>রোল নম্বর *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newStudent.roll_number}
                    onChange={(e) => setNewStudent({ ...newStudent, roll_number: e.target.value })}
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>জন্ম তারিখ *</label>
                  <input
                    type="date"
                    required
                    value={newStudent.date_of_birth}
                    onChange={(e) => setNewStudent({ ...newStudent, date_of_birth: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>লিঙ্গ ও রক্তের গ্রুপ</label>
                  <div className="flex gap-2">
                    <select
                      value={newStudent.gender}
                      onChange={(e: any) => setNewStudent({ ...newStudent, gender: e.target.value })}
                      className={`${erpSelect} flex-1`}
                    >
                      <option value="male">ছাত্র</option>
                      <option value="female">ছাত্রী</option>
                    </select>
                    <input
                      type="text"
                      placeholder="B+"
                      value={newStudent.blood_group}
                      onChange={(e) => setNewStudent({ ...newStudent, blood_group: e.target.value })}
                      className={`${erpInput} w-20 font-mono`}
                    />
                  </div>
                </div>
                <div>
                  <label className={erpLabel}>অভিভাবকের নাম</label>
                  <input
                    type="text"
                    value={newStudent.guardian_name_bn}
                    onChange={(e) => setNewStudent({ ...newStudent, guardian_name_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>অভিভাবকের মোবাইল</label>
                  <input
                    type="tel"
                    value={newStudent.guardian_phone}
                    onChange={(e) => setNewStudent({ ...newStudent, guardian_phone: e.target.value, phone: e.target.value })}
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={erpLabel}>বর্তমান ঠিকানা / গ্রাম-এলাকা</label>
                  <input
                    type="text"
                    placeholder="যেমন: মদনপুর, বন্দর, নারায়ণগঞ্জ"
                    value={newStudent.present_address}
                    onChange={(e) => setNewStudent({ ...newStudent, present_address: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsAddOpen(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  শিক্ষার্থী সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Class Promotion */}
      {isPromoteOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-2xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                <span>সেশন ভিত্তিক শ্রেণি প্রমোশন (ঐতিহাসিক রোল সংরক্ষিত)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPromoteOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePromoteSubmit} className="space-y-4 text-xs">
              <div className={`${erpSubCard} p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3`}>
                <div>
                  <label className={erpLabel}>বর্তমান শিক্ষাবর্ষ</label>
                  <select
                    value={promoteForm.fromSessionId}
                    onChange={(e) => setPromoteForm({ ...promoteForm, fromSessionId: e.target.value, selectedIds: [] })}
                    className={`${erpSelect} w-full`}
                  >
                    {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>বর্তমান শ্রেণি</label>
                  <select
                    value={promoteForm.fromClassId}
                    onChange={(e) => setPromoteForm({ ...promoteForm, fromClassId: e.target.value, selectedIds: [] })}
                    className={`${erpSelect} w-full`}
                  >
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`${erpLabel} text-[#15803D]`}>নতুন লক্ষ্য শিক্ষাবর্ষ *</label>
                  <select
                    value={promoteForm.toSessionId}
                    onChange={(e) => setPromoteForm({ ...promoteForm, toSessionId: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`${erpLabel} text-[#15803D]`}>নতুন লক্ষ্য শ্রেণি *</label>
                  <select
                    value={promoteForm.toClassId}
                    onChange={(e) => setPromoteForm({ ...promoteForm, toClassId: e.target.value, toSectionId: '' })}
                    className={`${erpSelect} w-full`}
                  >
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>লক্ষ্য শাখা (ঐচ্ছিক)</label>
                  <select
                    value={promoteForm.toSectionId}
                    onChange={(e) => setPromoteForm({ ...promoteForm, toSectionId: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="">সাধারণ (No Section)</option>
                    {sections
                      .filter((sec) => sec.class_id === promoteForm.toClassId)
                      .map((sec) => (
                        <option key={sec.id} value={sec.id}>{sec.name_bn}</option>
                      ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={erpLabel}>প্রারম্ভিক রোল</label>
                    <input
                      type="number"
                      min={1}
                      value={promoteForm.startingRoll}
                      onChange={(e) => setPromoteForm({ ...promoteForm, startingRoll: e.target.value })}
                      className={`${erpInput} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={erpLabel}>ফলাফল</label>
                    <select
                      value={promoteForm.outcome}
                      onChange={(e: any) => setPromoteForm({ ...promoteForm, outcome: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      <option value="promoted">উত্তীর্ণ</option>
                      <option value="retained">অকৃতকার্য</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className={`${erpSubCard} p-3 space-y-2 max-h-56 overflow-y-auto`}>
                <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                  <span className="font-bold text-[#172033]">শিক্ষার্থী নির্বাচন ({candidatesForPromote.length} জন)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPromoteForm((p) => ({
                        ...p,
                        selectedIds:
                          p.selectedIds.length === candidatesForPromote.length
                            ? []
                            : candidatesForPromote.map((c) => c.id),
                      }))
                    }
                    className="text-[#15803D] hover:underline font-semibold cursor-pointer"
                  >
                    সব নির্বাচন / বাতিল
                  </button>
                </div>
                {candidatesForPromote.length === 0 ? (
                  <p className="text-[#64748B] py-3 text-center">এই শ্রেণি/সেশনে কোনো সক্রিয় শিক্ষার্থী নেই।</p>
                ) : (
                  candidatesForPromote.map((st) => {
                    const checked = promoteForm.selectedIds.includes(st.id);
                    const enr = getCurrentEnrollment(st);
                    return (
                      <label key={st.id} className="flex items-center justify-between gap-2 py-1.5 px-2 rounded hover:bg-white cursor-pointer">
                        <span className="flex items-center gap-2 text-[#172033] font-medium">
                          <input
                            type="checkbox"
                            checked={checked}
                            className="accent-[#15803D]"
                            onChange={(e) =>
                              setPromoteForm((p) => ({
                                ...p,
                                selectedIds: e.target.checked
                                  ? [...p.selectedIds, st.id]
                                  : p.selectedIds.filter((id) => id !== st.id),
                              }))
                            }
                          />
                          <span>{st.full_name_bn}</span>
                        </span>
                        <span className="font-mono text-[#64748B] tabular-nums">
                          {st.student_code} · Roll #{enr?.roll_number ?? '—'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsPromoteOpen(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isPromoting || promoteForm.selectedIds.length === 0}
                  className={erpBtnPrimary}
                >
                  {isPromoting ? 'প্রক্রিয়াকরণ...' : `উন্নীত করুন (${promoteForm.selectedIds.length})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Student Detail, History, Guardians, Documents, Portal Accounts */}
      {selectedStudent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-3xl p-5 sm:p-6 space-y-5`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#15803D] font-bold tabular-nums">
                  {selectedStudent.student_code}
                </span>
                <h3 className="text-lg font-bold text-[#172033]">
                  {selectedStudent.full_name_bn} ({selectedStudent.full_name_en})
                </h3>
                {(selectedStudent.present_address || selectedStudent.phone) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] mt-1">
                    {selectedStudent.present_address && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                        {selectedStudent.present_address}
                      </span>
                    )}
                    {selectedStudent.phone && (
                      <span className="font-mono tabular-nums">{selectedStudent.phone}</span>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Historical Enrollments */}
            <div className={`${erpSubCard} p-4 space-y-2.5 text-xs`}>
              <div className="font-bold text-[#172033] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#15803D]" />
                <span>সেশন-ভিত্তিক শ্রেণি ও রোল ইতিহাস (Historical Enrollments)</span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {enrollments
                  .filter((e) => e.student_id === selectedStudent.id)
                  .map((e) => (
                    <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="text-[#172033]">
                        <span className="font-bold">{sessionMap.get(e.session_id)?.name || 'Session'}</span>
                        <span className="mx-1.5 text-[#94A3B8]">·</span>
                        <span className="font-semibold text-[#15803D]">{classMap.get(e.class_id)?.name_bn || 'Class'}</span>
                        <span className="mx-1.5 text-[#94A3B8]">·</span>
                        <span className="text-[#64748B]">{e.stream}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#172033] tabular-nums">Roll #{e.roll_number}</span>
                        <StatusBadge tone={getSemanticTone(e.enrollment_status)}>{e.enrollment_status}</StatusBadge>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Guardians */}
            <div className={`${erpSubCard} p-4 space-y-3 text-xs`}>
              <div className="font-bold text-[#172033] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <span>অভিভাবক তালিকা (Guardians)</span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {guardians
                  .filter((g) => g.student_id === selectedStudent.id)
                  .map((g) => (
                    <div key={g.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <span className="font-bold text-[#172033]">{g.full_name_bn}</span>
                        <span className="ml-2 text-[#64748B] uppercase text-[10px]">({g.relation})</span>
                        {g.guardian_user_id && (
                          <span className="ml-2 text-[11px] font-semibold text-[#16A34A]">✓ Portal Linked</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-[#172033] tabular-nums">{g.phone}</span>
                        {!isTeacherMode && (
                          <button
                            type="button"
                            onClick={() => setDeletingGuardian(g)}
                            title="অভিভাবক মুছুন"
                            className={`${erpBtnDangerSoft} min-h-[28px] px-2 py-1`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
              <form onSubmit={handleAddGuardian} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0]">
                <select
                  value={guardianForm.relation}
                  onChange={(e: any) => setGuardianForm({ ...guardianForm, relation: e.target.value })}
                  className={erpSelect}
                >
                  <option value="father">পিতা</option>
                  <option value="mother">মাতা</option>
                  <option value="legal_guardian">আইনগত অভিভাবক</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="অভিভাবকের নাম *"
                  value={guardianForm.full_name_bn}
                  onChange={(e) => setGuardianForm({ ...guardianForm, full_name_bn: e.target.value })}
                  className={erpInput}
                />
                <input
                  type="tel"
                  required
                  placeholder="মোবাইল নম্বর *"
                  value={guardianForm.phone}
                  onChange={(e) => setGuardianForm({ ...guardianForm, phone: e.target.value })}
                  className={`${erpInput} font-mono tabular-nums`}
                />
                <button type="submit" className={erpBtnPrimary}>
                  + অভিভাবক যুক্ত
                </button>
              </form>
            </div>

            {/* Documents Upload */}
            <div className={`${erpSubCard} p-4 space-y-3 text-xs`}>
              <div className="font-bold text-[#172033] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#15803D]" />
                <span>শিক্ষার্থীর নথিপত্র (Documents)</span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {documents
                  .filter((d) => d.student_id === selectedStudent.id)
                  .map((d) => (
                    <div key={d.id} className="flex items-center justify-between py-2">
                      <button
                        type="button"
                        onClick={() => handleOpenStudentDoc(d)}
                        className="text-[#15803D] hover:underline font-semibold inline-flex items-center gap-1.5 cursor-pointer text-left"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{d.title} ({d.doc_type})</span>
                      </button>
                      {!isTeacherMode && (
                        <button
                          type="button"
                          onClick={() => setDeletingDoc(d)}
                          title="নথি মুছুন"
                          className={`${erpBtnDangerSoft} min-h-[28px] px-2 py-1`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0]">
                <select
                  value={docForm.doc_type}
                  onChange={(e) => setDocForm({ ...docForm, doc_type: e.target.value })}
                  className={erpSelect}
                >
                  <option value="birth_certificate">জন্ম নিবন্ধন</option>
                  <option value="transfer_certificate">ছাড়পত্র (TC)</option>
                  <option value="marksheet">পূর্ববর্তী নম্বরপত্র</option>
                  <option value="testimonial">প্রশংসাপত্র</option>
                  <option value="other">অন্যান্য</option>
                </select>
                <input
                  type="text"
                  placeholder="ডকুমেন্টের নাম"
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  className={erpInput}
                />
                <label className={`${erpBtnPrimary} cursor-pointer`}>
                  {isUploadingDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isUploadingDoc ? 'আপলোড হচ্ছে...' : 'ফাইল আপলোড'}</span>
                  <input type="file" className="hidden" onChange={handleUploadStudentDoc} disabled={isUploadingDoc} />
                </label>
              </div>
            </div>

            {/* Provision Portal Auth Account (Admin only) */}
            {!isTeacherMode && (
              <div className={`${erpSubCard} p-4 space-y-3 text-xs`}>
                <div className="font-bold text-[#172033] flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#15803D]" />
                  <span>শিক্ষার্থী / অভিভাবক লগইন অ্যাকাউন্ট তৈরি</span>
                </div>
                <form onSubmit={handleCreatePortalAccount} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select
                    value={accountForm.target}
                    onChange={(e: any) => setAccountForm({ ...accountForm, target: e.target.value })}
                    className={erpSelect}
                  >
                    <option value="student">শিক্ষার্থী পোর্টাল (Student)</option>
                    <option value="guardian">অভিভাবক পোর্টাল (Guardian)</option>
                  </select>
                  <input
                    type="email"
                    required
                    placeholder="Email *"
                    value={accountForm.email}
                    onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                    className={erpInput}
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Password (min 8) *"
                    value={accountForm.password}
                    onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                    className={erpInput}
                  />
                  <button type="submit" disabled={isCreatingAccount} className={erpBtnPrimary}>
                    {isCreatingAccount ? 'তৈরি হচ্ছে...' : 'লগইন তৈরি করুন'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Student ID Card Modal */}
      {idCardStudent && (
        <StudentIdCardModal
          student={idCardStudent}
          classLabel={
            idCardStudent.current_class_id
              ? classMap.get(idCardStudent.current_class_id)?.name_bn
              : undefined
          }
          sectionLabel={
            idCardStudent.current_section_id
              ? sectionMap.get(idCardStudent.current_section_id)?.name_bn
              : undefined
          }
          sessionName={
            idCardStudent.current_session_id
              ? sessionMap.get(idCardStudent.current_session_id)?.name
              : undefined
          }
          rollNumber={getCurrentEnrollment(idCardStudent)?.roll_number}
          guardianPhone={
            guardians.find((g) => g.student_id === idCardStudent.id)?.phone ||
            idCardStudent.phone
          }
          onClose={() => setIdCardStudent(null)}
        />
      )}

      {/* Modal: Edit Student */}
      {editingStudent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-2xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>শিক্ষার্থীর তথ্য সম্পাদনা</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={erpLabel}>নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={editingStudent.full_name_bn}
                    onChange={(e) => setEditingStudent({ ...editingStudent, full_name_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Full Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={editingStudent.full_name_en}
                    onChange={(e) => setEditingStudent({ ...editingStudent, full_name_en: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>শ্রেণি *</label>
                  <select
                    value={editingStudent.current_class_id}
                    onChange={(e) => setEditingStudent({ ...editingStudent, current_class_id: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_bn}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>শাখা</label>
                  <select
                    value={editingStudent.current_section_id}
                    onChange={(e) => setEditingStudent({ ...editingStudent, current_section_id: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="">সাধারণ (No Section)</option>
                    {sections
                      .filter((sec) => sec.class_id === editingStudent.current_class_id)
                      .map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name_bn} ({sec.shift === 'morning' ? 'প্রভাতি' : sec.shift === 'combined' ? 'সম্মিলিত' : 'দিবা'} · {sec.gender_group === 'boys' ? 'ছাত্র' : sec.gender_group === 'girls' ? 'ছাত্রী' : 'সম্মিলিত'})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>রোল নম্বর</label>
                  <input
                    type="number"
                    min={1}
                    value={editingStudent.roll_number}
                    onChange={(e) => setEditingStudent({ ...editingStudent, roll_number: e.target.value })}
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>অবস্থা (Status)</label>
                  <select
                    value={editingStudent.status}
                    onChange={(e: any) => setEditingStudent({ ...editingStudent, status: e.target.value })}
                    className={`${erpSelect} w-full`}
                  >
                    <option value="active">সক্রিয় (Active)</option>
                    <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
                    <option value="promoted">উত্তীর্ণ (Promoted)</option>
                    <option value="graduated">পাসকৃত (Graduated)</option>
                    <option value="transferred">টিসি প্রাপ্ত (Transferred)</option>
                    <option value="suspended">সাময়িক স্থগিত (Suspended)</option>
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>জন্ম তারিখ *</label>
                  <input
                    type="date"
                    required
                    value={editingStudent.date_of_birth}
                    onChange={(e) => setEditingStudent({ ...editingStudent, date_of_birth: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>ফোন নম্বর</label>
                  <input
                    type="tel"
                    value={editingStudent.phone}
                    onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })}
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>লিঙ্গ ও রক্তের গ্রুপ</label>
                  <div className="flex gap-2">
                    <select
                      value={editingStudent.gender}
                      onChange={(e: any) => setEditingStudent({ ...editingStudent, gender: e.target.value })}
                      className={`${erpSelect} flex-1`}
                    >
                      <option value="male">ছাত্র</option>
                      <option value="female">ছাত্রী</option>
                      <option value="other">অন্যান্য</option>
                    </select>
                    <input
                      type="text"
                      placeholder="B+"
                      value={editingStudent.blood_group}
                      onChange={(e) => setEditingStudent({ ...editingStudent, blood_group: e.target.value })}
                      className={`${erpInput} w-20 font-mono`}
                    />
                  </div>
                </div>
                <div>
                  <label className={erpLabel}>ঠিকানা</label>
                  <input
                    type="text"
                    value={editingStudent.present_address}
                    onChange={(e) => setEditingStudent({ ...editingStudent, present_address: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  disabled={isSavingEdit}
                  className={erpBtnSecondary}
                >
                  বাতিল
                </button>
                <button type="submit" disabled={isSavingEdit} className={erpBtnPrimary}>
                  {isSavingEdit ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Student Modal */}
      {deletingStudent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <h4 className="font-bold text-[#172033] text-sm">শিক্ষার্থী প্রোফাইল মুছে ফেলতে চান?</h4>
            <p className="text-[#475569] text-xs leading-relaxed">
              <span className="font-bold text-[#172033]">{deletingStudent.full_name_bn}</span> (
              <span className="font-mono font-semibold text-[#15803D]">{deletingStudent.student_code}</span>) ও সংশ্লিষ্ট রেকর্ড স্থায়ীভাবে মুছে ফেলা হবে।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                disabled={isMutatingDelete}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteStudent}
                disabled={isMutatingDelete}
                className={erpBtnDanger}
              >
                {isMutatingDelete ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Guardian Modal */}
      {deletingGuardian && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <h4 className="font-bold text-[#172033] text-sm">অভিভাবকের তথ্য মুছে ফেলতে চান?</h4>
            <p className="text-[#475569] text-xs">
              {deletingGuardian.full_name_bn} ({deletingGuardian.phone}) তালিকা থেকে মুছে ফেলা হবে।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingGuardian(null)}
                disabled={isMutatingDelete}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGuardian}
                disabled={isMutatingDelete}
                className={erpBtnDanger}
              >
                {isMutatingDelete ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Student Document Modal */}
      {deletingDoc && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <h4 className="font-bold text-[#172033] text-sm">নথি মুছে ফেলতে চান?</h4>
            <p className="text-[#475569] text-xs">
              &ldquo;{deletingDoc.title}&rdquo; ডাটাবেজ ও স্টোরেজ থেকে স্থায়ীভাবে মুছে ফেলা হবে।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingDoc(null)}
                disabled={isMutatingDelete}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDoc}
                disabled={isMutatingDelete}
                className={erpBtnDanger}
              >
                {isMutatingDelete ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Print / PDF Directory Modal */}
      {isPrintOpen && (
        <StudentDirectoryPrintModal
          students={filteredStudents}
          enrollments={enrollments}
          guardians={guardians}
          classMap={classMap}
          sessionMap={sessionMap}
          sectionMap={sectionMap}
          filterSummary={filterSummary}
          onClose={() => setIsPrintOpen(false)}
        />
      )}
    </div>
  );
}
