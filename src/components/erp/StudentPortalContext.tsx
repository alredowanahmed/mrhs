'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getCurrentPortalSession, getAuthHeaders, type PortalSession } from '@/lib/supabase/auth';
import type { NoticeRecord, DownloadRecord, SchoolSettingsRecord } from '@/lib/data/school-store';
import { StudentIdCardModal } from './StudentIdCardModal';
import { MarksheetModal } from './MarksheetModal';
import { StudentTranscriptModal } from './StudentTranscriptModal';
import { DigitalReceiptModal } from './DigitalReceiptModal';
import { QrCodeScannerModal } from './QrCodeScannerModal';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import { erpBtnPrimary, erpBtnSecondary, erpInput, erpLabel, erpModalOverlay, erpModalPanel, erpSelect, erpTextarea } from './ui/erp-styles';
import type {
  AcademicSession,
  AdmissionApplicationRecord,
  AttendanceRecord,
  ClassSection,
  ExamMarkRecord,
  ExamRecord,
  ExamResultSummary,
  ExamSubjectConfig,
  FeeInvoice,
  HomeworkAssignment,
  PaymentTransaction,
  PortalNotification,
  ResultPublication,
  SchoolClass,
  StudentCertificate,
  StudentEnrollment,
  StudentGuardian,
  StudentRecord,
  SubjectItem,
} from '@/types/erp';

interface StudentPortalContextValue {
  session: PortalSession | null;
  checking: boolean;
  toast: string | null;
  showToast: (m: string) => void;
  reloadPortalData: () => Promise<void>;
  schoolSettings: Partial<SchoolSettingsRecord> | null;

  students: StudentRecord[];
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  activeStudent: StudentRecord | null;

  sessions: AcademicSession[];
  classes: SchoolClass[];
  sections: ClassSection[];
  subjects: SubjectItem[];
  enrollments: StudentEnrollment[];
  guardians: StudentGuardian[];
  exams: ExamRecord[];
  examSubjects: ExamSubjectConfig[];
  summaries: ExamResultSummary[];
  marks: ExamMarkRecord[];
  publications: ResultPublication[];
  attendance: AttendanceRecord[];
  invoices: FeeInvoice[];
  transactions: PaymentTransaction[];
  homeworks: HomeworkAssignment[];
  notifications: PortalNotification[];
  myAdmissions: AdmissionApplicationRecord[];
  notices: NoticeRecord[];
  routines: DownloadRecord[];
  certificates: StudentCertificate[];

  studentEnrollments: StudentEnrollment[];
  studentAttendance: AttendanceRecord[];
  attendancePct: number;
  studentSummaries: ExamResultSummary[];
  studentPublications: ResultPublication[];
  studentInvoices: FeeInvoice[];
  studentTransactions: PaymentTransaction[];
  studentHomeworks: HomeworkAssignment[];
  studentGuardians: StudentGuardian[];
  studentCertificates: StudentCertificate[];

  payingInvoiceId: string | null;
  handlePayOnline: (invoiceId: string) => Promise<void>;
  handleOpenSignedDocument: (refOrUrl: string, studentId?: string, admissionId?: string) => Promise<void>;
  handleMarkNotificationRead: (id: string) => Promise<void>;

  openContactEditModal: () => void;
  setShowIdCard: (v: boolean) => void;
  setShowQrScanner: (v: boolean) => void;
  setShowTranscript: (v: boolean) => void;
  setMarksheetSummary: (s: ExamResultSummary | null) => void;
  setReceiptTx: (tx: PaymentTransaction | null) => void;
  handleSignOut: () => Promise<void>;
}

const StudentPortalContext = createContext<StudentPortalContextValue | null>(null);

export function useStudentPortal() {
  const ctx = useContext(StudentPortalContext);
  if (!ctx) throw new Error('useStudentPortal must be used within StudentPortalProvider');
  return ctx;
}

export function StudentPortalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<Partial<SchoolSettingsRecord> | null>(null);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [activeStudentId, setActiveStudentId] = useState('');
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [guardians, setGuardians] = useState<StudentGuardian[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [examSubjects, setExamSubjects] = useState<ExamSubjectConfig[]>([]);
  const [summaries, setSummaries] = useState<ExamResultSummary[]>([]);
  const [marks, setMarks] = useState<ExamMarkRecord[]>([]);
  const [publications, setPublications] = useState<ResultPublication[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkAssignment[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [myAdmissions, setMyAdmissions] = useState<AdmissionApplicationRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [routines, setRoutines] = useState<DownloadRecord[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);

  const [showTranscript, setShowTranscript] = useState(false);
  const [showIdCard, setShowIdCard] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [showContactEdit, setShowContactEdit] = useState(false);
  const [contactForm, setContactForm] = useState({
    phone: '',
    present_address: '',
    permanent_address: '',
    blood_group: '',
  });
  const [savingContact, setSavingContact] = useState(false);
  const [marksheetSummary, setMarksheetSummary] = useState<ExamResultSummary | null>(null);
  const [receiptTx, setReceiptTx] = useState<PaymentTransaction | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);

  const showToast = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadPortalData = useCallback(async () => {
    const [
      stRes,
      sesRes,
      clsRes,
      secRes,
      subRes,
      enrRes,
      exRes,
      exSubRes,
      sumRes,
      mrkRes,
      pubRes,
      attRes,
      invRes,
      txRes,
      hwRes,
      notRes,
      admRes,
      noticeRes,
      dlRes,
      certRes,
      guardRes,
      settingsRes,
    ] = await Promise.all([
      (supabase.from('students') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('class_sections') as any).select('*').order('name_bn', { ascending: true }),
      (supabase.from('subjects') as any).select('*'),
      (supabase.from('student_enrollments') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('exams') as any).select('*').eq('status', 'published'),
      (supabase.from('exam_subjects') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('exam_results_summary') as any).select('*').eq('approval_status', 'published'),
      (supabase.from('exam_marks') as any).select('*'),
      (supabase.from('result_publications') as any)
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(10),
      (supabase.from('attendance_records') as any).select('*').order('attendance_date', { ascending: false }).limit(120),
      (supabase.from('fee_invoices') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('payment_transactions') as any).select('*').order('created_at', { ascending: false }),
      (supabase.from('homework_assignments') as any).select('*').order('due_date', { ascending: true }),
      (supabase.from('portal_notifications') as any).select('*').order('created_at', { ascending: false }).limit(20),
      (supabase.from('student_admissions') as any).select('*').order('submission_date', { ascending: false }).limit(10),
      (supabase.from('notices') as any).select('*').eq('status', 'published').order('published_at', { ascending: false }).limit(15),
      (supabase.from('public_downloads') as any).select('*').in('category', ['routine', 'syllabus', 'calendar']).order('created_at', { ascending: false }),
      (supabase.from('student_certificates') as any).select('*').order('issue_date', { ascending: false }),
      (supabase.from('student_guardians') as any).select('*'),
      (supabase.from('school_settings') as any).select('*').limit(1).maybeSingle(),
    ]);

    const stList = (stRes.data || []) as StudentRecord[];
    setStudents(stList);
    if (stList[0]) setActiveStudentId((p) => p || stList[0].id);
    setSessions(sesRes.data || []);
    setClasses(clsRes.data || []);
    setSections(secRes.data || []);
    setSubjects(subRes.data || []);
    setEnrollments(enrRes.data || []);
    setExams(exRes.data || []);
    setExamSubjects(exSubRes.data || []);
    setSummaries(sumRes.data || []);
    setMarks(mrkRes.data || []);
    setPublications(pubRes.data || []);
    setAttendance(attRes.data || []);
    setInvoices(invRes.data || []);
    setTransactions(txRes.data || []);
    setHomeworks(hwRes.data || []);
    setNotifications(notRes.data || []);
    setMyAdmissions((admRes.data || []) as AdmissionApplicationRecord[]);
    setNotices(noticeRes.data || []);
    setRoutines(dlRes.data || []);
    setCertificates(certRes.data || []);
    setGuardians(guardRes.data || []);
    if (settingsRes.data) setSchoolSettings(settingsRes.data);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseConfigured) {
        if (active) setChecking(false);
        return;
      }
      const ses = await getCurrentPortalSession();
      if (!active) return;
      if (!ses) {
        router.replace('/portal/login');
        return;
      }
      setSession(ses);
      await loadPortalData();
      if (active) setChecking(false);

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const payState = params.get('payment');
        if (payState === 'verified') showToast('সার্ভার-যাচাইকৃত অনলাইন পেমেন্ট সম্পন্ন হয়েছে!');
        else if (payState === 'failed' || payState === 'verification_failed') {
          showToast('পেমেন্ট যাচাই সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
        } else if (payState === 'cancelled') {
          showToast('পেমেন্ট বাতিল করা হয়েছে।');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [router, loadPortalData, showToast]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) || students[0] || null,
    [students, activeStudentId]
  );

  const studentEnrollments = useMemo(
    () => (activeStudent ? enrollments.filter((e) => e.student_id === activeStudent.id) : []),
    [enrollments, activeStudent]
  );

  const studentAttendance = useMemo(
    () => (activeStudent ? attendance.filter((a) => a.student_id === activeStudent.id) : []),
    [attendance, activeStudent]
  );

  const attendancePct = useMemo(() => {
    if (studentAttendance.length === 0) return 0;
    const presentCount = studentAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    return Math.round((presentCount / studentAttendance.length) * 100);
  }, [studentAttendance]);

  const studentSummaries = useMemo(
    () => (activeStudent ? summaries.filter((s) => s.student_id === activeStudent.id) : []),
    [summaries, activeStudent]
  );

  const studentPublications = useMemo(() => {
    if (!activeStudent) return [];
    const enrolledClassIds = new Set(studentEnrollments.map((e) => e.class_id));
    if (activeStudent.current_class_id) enrolledClassIds.add(activeStudent.current_class_id);
    return publications.filter((p) => enrolledClassIds.has(p.class_id));
  }, [publications, activeStudent, studentEnrollments]);

  const studentInvoices = useMemo(
    () => (activeStudent ? invoices.filter((i) => i.student_id === activeStudent.id) : []),
    [invoices, activeStudent]
  );

  const studentTransactions = useMemo(
    () => (activeStudent ? transactions.filter((t) => t.student_id === activeStudent.id) : []),
    [transactions, activeStudent]
  );

  const studentHomeworks = useMemo(
    () =>
      activeStudent
        ? homeworks.filter((h) => !activeStudent.current_class_id || h.class_id === activeStudent.current_class_id)
        : [],
    [homeworks, activeStudent]
  );

  const studentGuardians = useMemo(
    () => (activeStudent ? guardians.filter((g) => g.student_id === activeStudent.id) : []),
    [guardians, activeStudent]
  );

  const studentCertificates = useMemo(
    () => (activeStudent ? certificates.filter((c) => c.student_id === activeStudent.id) : []),
    [certificates, activeStudent]
  );

  const handlePayOnline = useCallback(
    async (invoiceId: string) => {
      setPayingInvoiceId(invoiceId);
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/payments/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({ invoiceId, gateway: 'sslcommerz' }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Online payment initiation failed');
        }
        if (json.gatewayUrl) {
          const safeGw = sanitizeHttpUrl(json.gatewayUrl);
          if (!safeGw) throw new Error('Unsafe payment gateway URL');
          window.location.assign(safeGw);
        }
      } catch (err: any) {
        showToast(err?.message || 'অনলাইন পেমেন্ট শুরু করা যায়নি।');
      } finally {
        setPayingInvoiceId(null);
      }
    },
    [showToast]
  );

  const handleOpenSignedDocument = useCallback(
    async (refOrUrl: string, studentId?: string, admissionId?: string) => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/documents/signed-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({ refOrUrl, studentId, admissionId }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Signed URL error');
        if (json.signedUrl) {
          const safeDoc = sanitizeHttpUrl(json.signedUrl);
          if (!safeDoc) throw new Error('Unsafe document URL');
          window.location.assign(safeDoc);
        }
      } catch (err: any) {
        showToast('ডকুমেন্ট খোলা যায়নি: ' + (err?.message || ''));
      }
    },
    [showToast]
  );

  const handleMarkNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await (supabase.from('portal_notifications') as any).update({ is_read: true }).eq('id', id);
  }, []);

  const openContactEditModal = useCallback(() => {
    if (!activeStudent) return;
    setContactForm({
      phone: activeStudent.phone || '',
      present_address: activeStudent.present_address || '',
      permanent_address: activeStudent.permanent_address || '',
      blood_group: activeStudent.blood_group || '',
    });
    setShowContactEdit(true);
  }, [activeStudent]);

  const handleSaveStudentContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/students/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(contactForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      if (json.student) {
        setStudents((prev) => prev.map((s) => (s.id === json.student.id ? json.student : s)));
      }
      setShowContactEdit(false);
      showToast('আপনার যোগাযোগ ও ঠিকানা সংক্রান্ত তথ্য আপডেট হয়েছে');
    } catch (err: any) {
      showToast('আপডেট ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setSavingContact(false);
    }
  };

  const handleSignOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    await supabase.auth.signOut();
    router.push('/portal/login');
  }, [router]);

  const value: StudentPortalContextValue = {
    session,
    checking,
    toast,
    showToast,
    reloadPortalData: loadPortalData,
    schoolSettings,
    students,
    activeStudentId,
    setActiveStudentId,
    activeStudent,
    sessions,
    classes,
    sections,
    subjects,
    enrollments,
    guardians,
    exams,
    examSubjects,
    summaries,
    marks,
    publications,
    attendance,
    invoices,
    transactions,
    homeworks,
    notifications,
    myAdmissions,
    notices,
    routines,
    certificates,
    studentEnrollments,
    studentAttendance,
    attendancePct,
    studentSummaries,
    studentPublications,
    studentInvoices,
    studentTransactions,
    studentHomeworks,
    studentGuardians,
    studentCertificates,
    payingInvoiceId,
    handlePayOnline,
    handleOpenSignedDocument,
    handleMarkNotificationRead,
    openContactEditModal,
    setShowIdCard,
    setShowQrScanner,
    setShowTranscript,
    setMarksheetSummary,
    setReceiptTx,
    handleSignOut,
  };

  if (checking) {
    return (
      <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex items-center justify-center gap-2 text-xs">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>শিক্ষার্থী ও অভিভাবক পোর্টাল লোড হচ্ছে...</span>
      </div>
    );
  }

  return (
    <StudentPortalContext.Provider value={value}>
      {children}

      {showIdCard && activeStudent && (
        <StudentIdCardModal
          student={activeStudent}
          classLabel={classes.find((c) => c.id === activeStudent.current_class_id)?.name_bn}
          sectionLabel={sections.find((s) => s.id === activeStudent.current_section_id)?.name_bn}
          sessionName={sessions.find((s) => s.id === activeStudent.current_session_id)?.name}
          rollNumber={
            studentEnrollments.find((e) => e.session_id === activeStudent.current_session_id)?.roll_number ||
            studentEnrollments[0]?.roll_number
          }
          guardianPhone={studentGuardians[0]?.phone}
          onClose={() => setShowIdCard(false)}
        />
      )}

      {marksheetSummary &&
        activeStudent &&
        (() => {
          const msExam = exams.find((e) => e.id === marksheetSummary.exam_id);
          if (!msExam) return null;
          const msEnr = studentEnrollments.find(
            (e) =>
              e.id === marksheetSummary.enrollment_id ||
              (e.session_id === msExam.session_id && e.class_id === msExam.class_id)
          );
          const msSec = sections.find((s) => s.id === (marksheetSummary.section_id || msEnr?.section_id));
          return (
            <MarksheetModal
              student={activeStudent}
              exam={msExam}
              summary={marksheetSummary}
              marks={marks.filter((m) => m.exam_id === marksheetSummary.exam_id && m.student_id === activeStudent.id)}
              subjects={subjects}
              examSubjects={examSubjects.filter((es) => es.exam_id === marksheetSummary.exam_id)}
              sessionName={sessions.find((s) => s.id === msExam.session_id)?.name}
              classLabel={classes.find((c) => c.id === msExam.class_id)?.name_bn}
              sectionLabel={msSec?.name_bn}
              rollNumber={msEnr?.roll_number}
              stream={msEnr?.stream}
              onClose={() => setMarksheetSummary(null)}
            />
          );
        })()}

      {showTranscript && activeStudent && (
        <StudentTranscriptModal
          student={activeStudent}
          sessions={sessions}
          classes={classes}
          enrollments={studentEnrollments}
          exams={exams}
          summaries={studentSummaries}
          onClose={() => setShowTranscript(false)}
        />
      )}

      {receiptTx && (
        <DigitalReceiptModal
          transaction={receiptTx}
          invoice={invoices.find((i) => i.id === receiptTx.invoice_id)}
          studentName={activeStudent?.full_name_bn}
          studentCode={activeStudent?.student_code}
          onClose={() => setReceiptTx(null)}
        />
      )}

      {showQrScanner && <QrCodeScannerModal onClose={() => setShowQrScanner(false)} />}

      {showContactEdit && activeStudent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4 text-xs`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172033]">যোগাযোগ ও ঠিকানা তথ্য আপডেট</h3>
                <p className="text-[11px] text-[#64748B]">
                  নিরাপত্তার স্বার্থে কেবল মোবাইল, রক্তের গ্রুপ ও ঠিকানা পরিবর্তনযোগ্য
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowContactEdit(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentContact} className="space-y-3">
              <div>
                <label className={erpLabel}>মোবাইল নম্বর (১১ ডিজিট)</label>
                <input
                  type="tel"
                  value={contactForm.phone}
                  onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="01XXXXXXXXX"
                  className={`${erpInput} font-mono`}
                />
              </div>
              <div>
                <label className={erpLabel}>রক্তের গ্রুপ</label>
                <select
                  value={contactForm.blood_group}
                  onChange={(e) => setContactForm((p) => ({ ...p, blood_group: e.target.value }))}
                  className={`w-full ${erpSelect}`}
                >
                  <option value="">নির্বাচন করুন</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={erpLabel}>বর্তমান ঠিকানা</label>
                <textarea
                  rows={2}
                  value={contactForm.present_address}
                  onChange={(e) => setContactForm((p) => ({ ...p, present_address: e.target.value }))}
                  className={erpTextarea}
                />
              </div>
              <div>
                <label className={erpLabel}>স্থায়ী ঠিকানা</label>
                <textarea
                  rows={2}
                  value={contactForm.permanent_address}
                  onChange={(e) => setContactForm((p) => ({ ...p, permanent_address: e.target.value }))}
                  className={erpTextarea}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setShowContactEdit(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" disabled={savingContact} className={erpBtnPrimary}>
                  {savingContact ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentPortalContext.Provider>
  );
}
