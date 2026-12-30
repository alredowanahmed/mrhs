'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  BookMarked,
  ExternalLink,
  FileBadge2,
  History,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { AdminSmsQueuePanel } from '@/components/erp/AdminSmsQueuePanel';
import { CertificatePrintModal } from '@/components/erp/CertificatePrintModal';
import {
  deleteStorageObjectByUrl,
  DOCUMENTS_BUCKET,
  uploadDocumentToStorage,
} from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpLabel,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpSubCard,
  erpTextarea,
} from './ui/erp-styles';
import { EmptyState, SectionCard, StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  AuditLogEntry,
  HomeworkAssignment,
  SchoolClass,
  StudentCertificate,
  StudentRecord,
  SubjectItem,
} from '@/types/erp';

interface AdminErpOperationsTabProps {
  onToast: (msg: string) => void;
  viewMode?: 'all' | 'homework' | 'certificates' | 'notifications' | 'audit';
  view?: 'all' | 'homework' | 'certificates' | 'notifications' | 'audit';
}

export function AdminErpOperationsTab({
  onToast,
  viewMode = 'all',
  view,
}: AdminErpOperationsTabProps) {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkAssignment[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [hwForm, setHwForm] = useState(() => ({
    session_id: '',
    class_id: '',
    subject_id: '',
    title_bn: '',
    description: '',
    due_date: new Date(Date.now() + 3 * 86400_000).toISOString().split('T')[0],
    attachment_url: '',
  }));
  const [isUploadingHw, setIsUploadingHw] = useState(false);

  const [certForm, setCertForm] = useState({
    student_id: '',
    cert_type: 'testimonial' as StudentCertificate['cert_type'],
    remarks: '',
  });

  const [notifForm, setNotifForm] = useState({
    target_role: 'all' as 'all' | 'student' | 'guardian' | 'teacher',
    title_bn: '',
    body: '',
  });

  const [deletingHomework, setDeletingHomework] = useState<HomeworkAssignment | null>(null);
  const [revokingCert, setRevokingCert] = useState<StudentCertificate | null>(null);
  const [printingCert, setPrintingCert] = useState<StudentCertificate | null>(null);
  const [isMutatingOp, setIsMutatingOp] = useState(false);

  const fetchOperationsData = useCallback(async () => {
    const headers = await getAuthHeaders();
    const [ses, cls, sub, st, hw, cert, auditRes] = await Promise.all([
      (supabase.from('academic_sessions') as any)
        .select('*')
        .order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any)
        .select('*')
        .order('display_order', { ascending: true }),
      (supabase.from('subjects') as any).select('*').order('code', { ascending: true }),
      (supabase.from('students') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('homework_assignments') as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      (supabase.from('student_certificates') as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      fetch('/api/erp/audit?limit=40', { headers }).then((r) =>
        r.ok ? r.json() : { logs: [] }
      ),
    ]);
    const firstErr = ses.error || cls.error || sub.error || st.error || hw.error || cert.error;
    if (firstErr) throw firstErr;
    return {
      sesList: (ses.data || []) as AcademicSession[],
      clsList: (cls.data || []) as SchoolClass[],
      subList: (sub.data || []) as SubjectItem[],
      stList: (st.data || []) as StudentRecord[],
      hwList: (hw.data || []) as HomeworkAssignment[],
      certList: (cert.data || []) as StudentCertificate[],
      logs: (auditRes.logs || []) as AuditLogEntry[],
    };
  }, []);

  const applyOperationsData = useCallback(
    (data: Awaited<ReturnType<typeof fetchOperationsData>>) => {
      setSessions(data.sesList);
      setClasses(data.clsList);
      setSubjects(data.subList);
      setStudents(data.stList);
      setHomeworks(data.hwList);
      setCertificates(data.certList);
      setAuditLogs(data.logs);

      const cur = data.sesList.find((s) => s.is_current) || data.sesList[0];
      if (cur) setHwForm((p) => ({ ...p, session_id: p.session_id || cur.id }));
      if (data.clsList[0]) setHwForm((p) => ({ ...p, class_id: p.class_id || data.clsList[0].id }));
      if (data.stList[0]) setCertForm((p) => ({ ...p, student_id: p.student_id || data.stList[0].id }));
    },
    []
  );

  const loadOperations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOperationsData();
      applyOperationsData(data);
    } catch (err: any) {
      onToast('অপারেশনস ডেটা লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchOperationsData, applyOperationsData, onToast]);

  useEffect(() => {
    let active = true;
    fetchOperationsData()
      .then((data) => {
        if (active) applyOperationsData(data);
      })
      .catch((err: any) => {
        if (active) onToast('অপারেশনস ডেটা লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchOperationsData, applyOperationsData, onToast]);

  const handleUploadHwFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHw(true);
    try {
      const { publicUrl } = await uploadDocumentToStorage(file, 'homework');
      setHwForm((p) => ({ ...p, attachment_url: publicUrl }));
      onToast('বাড়ির কাজের ফাইল আপলোড হয়েছে।');
    } catch (err: any) {
      onToast('আপলোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsUploadingHw(false);
      e.target.value = '';
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwForm.session_id || !hwForm.class_id || !hwForm.title_bn) return;
    try {
      const { error } = await (supabase.from('homework_assignments') as any).insert({
        session_id: hwForm.session_id,
        class_id: hwForm.class_id,
        subject_id: hwForm.subject_id || null,
        title_bn: hwForm.title_bn.trim(),
        title_en: hwForm.title_bn.trim(),
        description: hwForm.description.trim() || hwForm.title_bn.trim(),
        due_date: hwForm.due_date,
        attachment_url: hwForm.attachment_url || null,
        status: 'published',
      });
      if (error) throw error;
      onToast('বাড়ির কাজ প্রকাশিত হয়েছে।');
      setHwForm((p) => ({ ...p, title_bn: '', description: '', attachment_url: '' }));
      loadOperations();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.student_id) return;
    try {
      const certNo = `CERT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      const { error } = await (supabase.from('student_certificates') as any).insert({
        certificate_no: certNo,
        student_id: certForm.student_id,
        cert_type: certForm.cert_type,
        remarks: certForm.remarks.trim() || null,
        status: 'issued',
      });
      if (error) throw error;
      onToast(`সনদ ইস্যু হয়েছে (${certNo})।`);
      setCertForm((p) => ({ ...p, remarks: '' }));
      loadOperations();
    } catch (err: any) {
      onToast('সনদ ইস্যু ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title_bn || !notifForm.body) return;
    try {
      const { error } = await (supabase.from('portal_notifications') as any).insert({
        target_role: notifForm.target_role,
        title_bn: notifForm.title_bn.trim(),
        title_en: notifForm.title_bn.trim(),
        body: notifForm.body.trim(),
      });
      if (error) throw error;
      onToast('পোর্টাল নোটিফিকেশন পাঠানো হয়েছে।');
      setNotifForm({ target_role: 'all', title_bn: '', body: '' });
    } catch (err: any) {
      onToast('নোটিফিকেশন ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleConfirmDeleteHomework = async () => {
    if (!deletingHomework) return;
    setIsMutatingOp(true);
    try {
      const { error } = await (supabase.from('homework_assignments') as any)
        .delete()
        .eq('id', deletingHomework.id);
      if (error) throw error;
      if (deletingHomework.attachment_url) {
        await deleteStorageObjectByUrl(deletingHomework.attachment_url, DOCUMENTS_BUCKET);
      }
      onToast('বাড়ির কাজ মুছে ফেলা হয়েছে।');
      setDeletingHomework(null);
      loadOperations();
    } catch (err: any) {
      onToast('বাড়ির কাজ মুছতে সমস্যা হয়েছে: ' + (err?.message || ''));
    } finally {
      setIsMutatingOp(false);
    }
  };

  const handleConfirmRevokeCertificate = async () => {
    if (!revokingCert) return;
    setIsMutatingOp(true);
    try {
      const { error } = await (supabase.from('student_certificates') as any)
        .update({ status: 'revoked' })
        .eq('id', revokingCert.id);
      if (error) throw error;
      onToast(`সনদ (${revokingCert.certificate_no}) বাতিল করা হয়েছে।`);
      setRevokingCert(null);
      loadOperations();
    } catch (err: any) {
      onToast('সনদ বাতিল ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsMutatingOp(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>হোমওয়ার্ক, সনদ ও অডিট লগ লোড হচ্ছে...</span>
      </div>
    );
  }

  const effectiveView = view ?? viewMode;
  const showHomework = effectiveView === 'all' || effectiveView === 'homework';
  const showCertificates = effectiveView === 'all' || effectiveView === 'certificates';
  const showNotifications = effectiveView === 'all' || effectiveView === 'notifications';
  const showAudit = effectiveView === 'all' || effectiveView === 'audit';

  return (
    <div className="space-y-6 text-xs">
      {(showHomework || showCertificates) && (
        <div
          className={`grid grid-cols-1 ${
            showHomework && showCertificates ? 'lg:grid-cols-2' : ''
          } gap-6`}
        >
          {showHomework && (
            <SectionCard
              title="বাড়ির কাজ ও অ্যাসাইনমেন্ট (Homework)"
              subtitle="শ্রেণি ও বিষয়ভিত্তিক প্রকাশিত হোমওয়ার্ক ও পিডিএফ নির্দেশনা"
              actions={
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] tabular-nums">
                  <BookMarked className="w-3.5 h-3.5 text-[#15803D]" />
                  {homeworks.length}টি
                </span>
              }
            >
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {homeworks.length === 0 ? (
                  <EmptyState
                    icon={BookMarked}
                    title="কোনো বাড়ির কাজ এখনো প্রকাশিত হয়নি"
                    description="নিচের ফর্ম থেকে নতুন বাড়ির কাজ প্রকাশ করুন।"
                  />
                ) : (
                  homeworks.map((hw) => {
                    const cls = classes.find((c) => c.id === hw.class_id);
                    const sub = subjects.find((s) => s.id === hw.subject_id);
                    return (
                      <div
                        key={hw.id}
                        className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-3`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#172033] truncate">{hw.title_bn}</div>
                          <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                            {cls?.name_bn || 'শ্রেণি'}
                            {sub ? ` · ${sub.name_bn}` : ''} · জমা: {hw.due_date}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {sanitizeHttpUrl(hw.attachment_url) && (
                            <a
                              href={sanitizeHttpUrl(hw.attachment_url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                            >
                              ফাইল ↗
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeletingHomework(hw)}
                            title="বাড়ির কাজ মুছুন"
                            className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleCreateHomework} className="space-y-3 pt-4 border-t border-[#E2E8F0]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className={erpLabel}>শিক্ষাবর্ষ *</label>
                    <select
                      value={hwForm.session_id}
                      onChange={(e) => setHwForm({ ...hwForm, session_id: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={erpLabel}>শ্রেণি *</label>
                    <select
                      value={hwForm.class_id}
                      onChange={(e) => setHwForm({ ...hwForm, class_id: e.target.value })}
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
                    <label className={erpLabel}>বিষয়</label>
                    <select
                      value={hwForm.subject_id}
                      onChange={(e) => setHwForm({ ...hwForm, subject_id: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      <option value="">বিষয় নির্বাচন</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name_bn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={erpLabel}>বাড়ির কাজের শিরোনাম *</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: অধ্যায় ৩ — অনুশীলনী সমাধান"
                    value={hwForm.title_bn}
                    onChange={(e) => setHwForm({ ...hwForm, title_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>বিস্তারিত নির্দেশনা</label>
                  <textarea
                    rows={2}
                    placeholder="শিক্ষার্থীদের জন্য নির্দেশনা লিখুন..."
                    value={hwForm.description}
                    onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
                    className={erpTextarea}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="date"
                    value={hwForm.due_date}
                    onChange={(e) => setHwForm({ ...hwForm, due_date: e.target.value })}
                    className={`${erpInput} w-auto`}
                  />
                  <label className={`${erpBtnSecondary} cursor-pointer`}>
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingHw
                        ? 'আপলোড...'
                        : hwForm.attachment_url
                        ? 'ফাইল যুক্ত হয়েছে'
                        : 'PDF / ফাইল যুক্ত'}
                    </span>
                    <input type="file" className="hidden" onChange={handleUploadHwFile} />
                  </label>
                  <button type="submit" className={`${erpBtnPrimary} ml-auto`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রকাশ করুন</span>
                  </button>
                </div>
              </form>
            </SectionCard>
          )}

          {showCertificates && (
            <SectionCard
              title="সনদ ও ছাড়পত্র ইস্যু (Verifiable Certificates)"
              subtitle="QR ও ভেরিফিকেশন কোডযুক্ত প্রশংসাপত্র, ছাড়পত্র ও চারিত্রিক সনদ"
              actions={
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] tabular-nums">
                  <FileBadge2 className="w-3.5 h-3.5 text-[#15803D]" />
                  {certificates.length}টি
                </span>
              }
            >
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {certificates.length === 0 ? (
                  <EmptyState
                    icon={FileBadge2}
                    title="কোনো সনদ এখনো ইস্যু হয়নি"
                    description="নিচের ফর্ম থেকে ভেরিফায়েবল সনদ তৈরি করুন।"
                  />
                ) : (
                  certificates.map((cert) => {
                    const st = students.find((s) => s.id === cert.student_id);
                    return (
                      <div
                        key={cert.id}
                        className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-3`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#172033] flex items-center gap-2 flex-wrap">
                            <span>{st?.full_name_bn || 'Student'}</span>
                            <span className="text-[#64748B]">·</span>
                            <span className="uppercase text-[11px] font-mono text-[#15803D]">
                              {cert.cert_type}
                            </span>
                            <StatusBadge tone={getSemanticTone(cert.status)}>
                              {cert.status === 'revoked' ? 'বাতিল (Revoked)' : 'ইস্যুকৃত'}
                            </StatusBadge>
                          </div>
                          <div className="text-[11px] text-[#64748B] font-mono truncate tabular-nums mt-0.5">
                            {cert.certificate_no} · Verify: {cert.verification_code}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPrintingCert(cert)}
                            className={`${erpBtnSecondary} !min-h-[30px] !px-2.5 !py-1 !text-[11px]`}
                          >
                            <Printer className="w-3 h-3 text-[#15803D]" />
                            <span>প্রিন্ট</span>
                          </button>
                          <a
                            href={`/verify?code=${encodeURIComponent(cert.verification_code)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                          >
                            <span>যাচাই</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          {cert.status !== 'revoked' && (
                            <button
                              type="button"
                              onClick={() => setRevokingCert(cert)}
                              className={`${erpBtnDanger} !min-h-[30px] !px-2.5 !py-1 !text-[11px]`}
                            >
                              বাতিল
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleIssueCertificate} className="space-y-3 pt-4 border-t border-[#E2E8F0]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className={erpLabel}>শিক্ষার্থী *</label>
                    <select
                      value={certForm.student_id}
                      onChange={(e) => setCertForm({ ...certForm, student_id: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.full_name_bn} ({st.student_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={erpLabel}>সনদের ধরন *</label>
                    <select
                      value={certForm.cert_type}
                      onChange={(e: any) => setCertForm({ ...certForm, cert_type: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      <option value="testimonial">প্রশংসাপত্র (Testimonial)</option>
                      <option value="transfer_certificate">ছাড়পত্র (TC)</option>
                      <option value="character">চারিত্রিক সনদ (Character)</option>
                      <option value="studentship">অধ্যয়ন সনদ (Studentship)</option>
                      <option value="merit">মেধা সনদ (Merit)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={erpLabel}>মন্তব্য (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    placeholder="সনদের অতিরিক্ত বিবরণ বা মন্তব্য..."
                    value={certForm.remarks}
                    onChange={(e) => setCertForm({ ...certForm, remarks: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <button type="submit" className={`${erpBtnPrimary} w-full`}>
                  ভেরিফায়েবল সনদ ইস্যু করুন
                </button>
              </form>
            </SectionCard>
          )}
        </div>
      )}

      {(showNotifications || showAudit) && (
        <div
          className={`grid grid-cols-1 ${
            showNotifications && showAudit ? 'lg:grid-cols-2' : ''
          } gap-6`}
        >
          {showNotifications && (
            <div className="space-y-6">
              <SectionCard
                title="পোর্টাল নোটিফিকেশন পাঠান (Broadcast)"
                subtitle="শিক্ষার্থী, অভিভাবক বা শিক্ষক পোর্টালে সরাসরি নোটিফিকেশন প্রেরণ করুন"
                actions={<Bell className="w-4 h-4 text-[#15803D]" />}
              >
                <form onSubmit={handleSendNotification} className="space-y-3">
                  <div>
                    <label className={erpLabel}>প্রাপক পোর্টাল *</label>
                    <select
                      value={notifForm.target_role}
                      onChange={(e: any) => setNotifForm({ ...notifForm, target_role: e.target.value })}
                      className={`${erpSelect} w-full`}
                    >
                      <option value="all">সকল ব্যবহারকারী (All Portals)</option>
                      <option value="student">শুধুমাত্র শিক্ষার্থী (Students)</option>
                      <option value="guardian">শুধুমাত্র অভিভাবক (Guardians)</option>
                      <option value="teacher">শুধুমাত্র শিক্ষক (Teachers)</option>
                    </select>
                  </div>
                  <div>
                    <label className={erpLabel}>নোটিফিকেশন শিরোনাম *</label>
                    <input
                      type="text"
                      required
                      placeholder="শিরোনাম লিখুন..."
                      value={notifForm.title_bn}
                      onChange={(e) => setNotifForm({ ...notifForm, title_bn: e.target.value })}
                      className={erpInput}
                    />
                  </div>
                  <div>
                    <label className={erpLabel}>বার্তার বিস্তারিত *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="পোর্টাল ব্যবহারকারীদের জন্য বার্তা লিখুন..."
                      value={notifForm.body}
                      onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })}
                      className={erpTextarea}
                    />
                  </div>
                  <button type="submit" className={`${erpBtnPrimary} w-full`}>
                    নোটিফিকেশন প্রেরণ করুন
                  </button>
                </form>
              </SectionCard>

              <AdminSmsQueuePanel onToast={onToast} />
            </div>
          )}

          {showAudit && (
            <SectionCard
              title="নিরাপত্তা অডিট লগ (Immutable Audit Trail)"
              subtitle="সিস্টেমের প্রশাসনিক ও নিরাপত্তা কার্যক্রমের অপরিবর্তনীয় ইতিহাস"
              actions={<ShieldAlert className="w-4 h-4 text-[#64748B]" />}
            >
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {auditLogs.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="কোনো অডিট লগ এখনো রেকর্ড হয়নি"
                    description="সার্ভারে প্রশাসনিক কার্যক্রম সম্পন্ন হলে লগ এখানে প্রদর্শিত হবে।"
                  />
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`${erpSubCard} px-3.5 py-2.5 flex items-center justify-between gap-3`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-[#172033] truncate">
                          {log.action}
                        </div>
                        <div className="text-[11px] font-mono text-[#64748B] truncate">
                          {log.entity_type}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-[#64748B] shrink-0 tabular-nums">
                        {new Date(log.created_at).toLocaleString('en-GB')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* Confirm Delete Homework Modal */}
      {deletingHomework && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 space-y-4`}>
            <h4 className="font-bold text-[#172033] text-sm">বাড়ির কাজ মুছে ফেলতে চান?</h4>
            <p className="text-[#64748B] text-xs leading-relaxed">
              &ldquo;{deletingHomework.title_bn}&rdquo; স্থায়ীভাবে মুছে ফেলা হবে।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingHomework(null)}
                disabled={isMutatingOp}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteHomework}
                disabled={isMutatingOp}
                className={erpBtnDanger}
              >
                {isMutatingOp ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Revoke Certificate Modal */}
      {revokingCert && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 space-y-4`}>
            <h4 className="font-bold text-[#172033] text-sm">
              ইস্যুকৃত সনদ বাতিল (Revoke) করবেন?
            </h4>
            <p className="text-[#64748B] text-xs leading-relaxed">
              সনদ নং{' '}
              <span className="font-mono font-semibold text-[#172033] tabular-nums">
                {revokingCert.certificate_no}
              </span>{' '}
              বাতিল করা হলে অনলাইন ভেরিফিকেশন পোর্টালেও এটি &ldquo;Revoked&rdquo; দেখাবে।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setRevokingCert(null)}
                disabled={isMutatingOp}
                className={erpBtnSecondary}
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={handleConfirmRevokeCertificate}
                disabled={isMutatingOp}
                className={erpBtnDanger}
              >
                {isMutatingOp ? 'বাতিল হচ্ছে...' : 'সনদ বাতিল করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
      {printingCert && (
        <CertificatePrintModal
          certificate={printingCert}
          student={students.find((s) => s.id === printingCert.student_id) || null}
          onClose={() => setPrintingCert(null)}
        />
      )}
    </div>
  );
}
