'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { subscribeToTable } from '@/lib/supabase/realtime';
import {
  getCurrentCmsSession,
  hasFullCmsAccess,
  getAuthHeaders,
  type CmsSession,
} from '@/lib/supabase/auth';
import {
  uploadImageToStorage,
  resolveStorageUrl,
} from '@/lib/supabase/storage';
import { formatFileBytes } from '@/lib/media/compress';
import { GALLERY_CATEGORIES, type GalleryMediaItem } from '@/components/GallerySection';
import {
  getSchoolData,
  saveSchoolRecord,
  updateSchoolRecord,
  deleteSchoolRecord,
  upsertSchoolSettings,
  DEFAULT_SETTINGS_ID,
  type SchoolSettingsRecord,
  type TeacherRecord as TeacherItem,
} from '@/lib/data/school-store';
import {
  isTestimonialArticle,
  parseTestimonialArticle,
  buildTestimonialPayload,
  sortTestimonials,
  type ParentTestimonialItem,
} from '@/lib/data/testimonials';
import type { BarChartDatum } from './ui/ErpPrimitives';
import { buildTeacherBioWithMeta } from '@/lib/data/teacher-profile';
import { AdminCmsModals } from './cms/AdminCmsModals';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';

export interface ErpOverviewMetrics {
  totalStudents: number;
  activeStudents: number;
  unpaidInvoicesCount: number;
  unpaidAmountTotal: number;
  paidAmountTotal: number;
  pendingCorrectionsCount: number;
  publishedExamsCount: number;
  classDistribution: BarChartDatum[];
  feeCollectionChart: BarChartDatum[];
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    created_at: string;
  }>;
}

interface AdminPortalContextValue {
  authChecking: boolean;
  cmsSession: CmsSession | null;
  loading: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  loadAllDashboardData: (showLoading?: boolean) => Promise<void>;
  handleSignOut: () => Promise<void>;

  // School Settings
  schoolSettingsForm: Partial<SchoolSettingsRecord>;
  setSchoolSettingsForm: React.Dispatch<React.SetStateAction<Partial<SchoolSettingsRecord>>>;
  isSavingSettings: boolean;
  isUploadingLogo: boolean;
  handleLogoFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleSaveSchoolSettings: (e: React.FormEvent) => Promise<void>;

  // ERP Overview Metrics
  erpOverview: ErpOverviewMetrics;

  // Teachers
  teachers: TeacherItem[];
  adminFilteredTeachers: TeacherItem[];
  teacherSearch: string;
  setTeacherSearch: (v: string) => void;
  teacherDesignationFilter: 'all' | 'head' | 'assistant';
  setTeacherDesignationFilter: (v: 'all' | 'head' | 'assistant') => void;
  isTeacherModalOpen: boolean;
  setIsTeacherModalOpen: (v: boolean) => void;
  editingTeacher: TeacherItem | null;
  setEditingTeacher: React.Dispatch<React.SetStateAction<TeacherItem | null>>;
  deletingTeacher: TeacherItem | null;
  setDeletingTeacher: (v: TeacherItem | null) => void;
  isUploadingTeacherPhoto: boolean;
  teacherForm: {
    name_bn: string;
    name_en: string;
    designation_bn: string;
    designation_en: string;
    department: string;
    subject: string;
    qualification_bn: string;
    qualification_en: string;
    bio: string;
    experience: string;
    joining_year: string;
    photo_url: string;
    phone: string;
    email: string;
    display_order: number;
    is_active: boolean;
    is_published: boolean;
  };
  setTeacherForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['teacherForm']>>;
  handleCreateTeacher: (e: React.FormEvent) => Promise<void>;
  handleUpdateTeacher: (e: React.FormEvent) => Promise<void>;
  handleToggleTeacherActive: (teacherId: string, currentActive: boolean) => Promise<void>;
  handleToggleTeacherPublish: (teacherId: string, currentPublished: boolean) => Promise<void>;
  handleExecuteDeleteTeacher: (teacherId: string) => Promise<void>;
  handleTeacherPhotoFileUpload: (e: React.ChangeEvent<HTMLInputElement>, isEditing?: boolean) => Promise<void>;

  // Notices
  notices: any[];
  adminFilteredNotices: any[];
  noticeSearch: string;
  setNoticeSearch: (v: string) => void;
  noticeCategoryFilter: string;
  setNoticeCategoryFilter: (v: string) => void;
  isNoticeModalOpen: boolean;
  setIsNoticeModalOpen: (v: boolean) => void;
  editingNotice: any | null;
  setEditingNotice: React.Dispatch<React.SetStateAction<any | null>>;
  deletingNotice: any | null;
  setDeletingNotice: (v: any | null) => void;
  isUploadingNoticeDoc: boolean;
  setIsUploadingNoticeDoc: (v: boolean) => void;
  noticeForm: {
    title_bn: string;
    title_en: string;
    content_bn: string;
    content_en: string;
    category: 'academic' | 'exam' | 'admission' | 'administrative';
    is_pinned: boolean;
    file_url: string;
    file_name: string;
  };
  setNoticeForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['noticeForm']>>;
  handleCreateNotice: (e: React.FormEvent) => Promise<void>;
  handleUpdateNotice: (e: React.FormEvent) => Promise<void>;
  handleToggleNoticePin: (noticeId: string, currentPinned: boolean) => Promise<void>;
  handleToggleNoticePublish: (noticeId: string, currentStatus: string) => Promise<void>;
  handleExecuteDeleteNotice: (noticeId: string) => Promise<void>;

  // Gallery
  galleryItems: GalleryMediaItem[];
  isPhotoModalOpen: boolean;
  setIsPhotoModalOpen: (v: boolean) => void;
  editingGalleryItem: GalleryMediaItem | null;
  setEditingGalleryItem: React.Dispatch<React.SetStateAction<GalleryMediaItem | null>>;
  deletingGalleryItem: GalleryMediaItem | null;
  setDeletingGalleryItem: (v: GalleryMediaItem | null) => void;
  isUploadingPhoto: boolean;
  isReplacingGalleryPhoto: boolean;
  uploadedGalleryFiles: Array<{ url: string; name: string }>;
  setUploadedGalleryFiles: React.Dispatch<React.SetStateAction<Array<{ url: string; name: string }>>>;
  uploadPhotoTab: 'upload' | 'url';
  setUploadPhotoTab: (v: 'upload' | 'url') => void;
  photoForm: {
    title_bn: string;
    title_en: string;
    description_bn: string;
    description_en: string;
    category: string;
    storage_path: string;
    source_url: string;
    copyright_owner: string;
    attribution: string;
    rights_status: string;
    consent_status: string;
    approval_status: string;
    is_published: boolean;
    is_hero: boolean;
  };
  setPhotoForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['photoForm']>>;
  handleTogglePublish: (imageId: string) => Promise<void>;
  handleSetHeroImage: (imageId: string) => Promise<void>;
  handleSetAsHeaderLogo: (item: GalleryMediaItem) => Promise<void>;
  handleExecuteDeleteGalleryItem: (imageId: string) => Promise<void>;
  handlePhotoFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleEditGalleryPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleAddPhotoSubmit: (e: React.FormEvent) => Promise<void>;
  handleUpdatePhotoSubmit: (e: React.FormEvent) => Promise<void>;

  // Admissions
  admissions: any[];
  adminFilteredAdmissions: any[];
  admissionSearch: string;
  setAdmissionSearch: (v: string) => void;
  admissionStatusFilter: string;
  setAdmissionStatusFilter: (v: string) => void;
  viewingAdmission: any | null;
  setViewingAdmission: React.Dispatch<React.SetStateAction<any | null>>;
  deletingAdmission: any | null;
  setDeletingAdmission: (v: any | null) => void;
  admissionFeeInput: string;
  setAdmissionFeeInput: (v: string) => void;
  admissionRollInput: string;
  setAdmissionRollInput: (v: string) => void;
  isApprovingAdmission: boolean;
  isVerifyingAdmissionPayment: boolean;
  lastApprovedCredentials: {
    admissionId: string;
    studentCode: string;
    email: string;
    temporaryPassword: string;
  } | null;
  setLastApprovedCredentials: React.Dispatch<
    React.SetStateAction<{
      admissionId: string;
      studentCode: string;
      email: string;
      temporaryPassword: string;
    } | null>
  >;
  handleUpdateAdmissionStatus: (appId: string, nextStatus: string, reviewNotes?: string) => Promise<void>;
  handleVerifyAdmissionPayment: (
    appId: string,
    action: 'mark_paid' | 'mark_failed' | 'mark_unpaid',
    verifiedAmount?: number,
    note?: string
  ) => Promise<void>;
  handleOpenAdmissionPrivateDoc: (refOrUrl: string, admissionId: string) => Promise<void>;
  handleRejectAdmission: (appId: string, reviewNotes?: string) => Promise<void>;
  handleApproveAdmissionAndEnroll: (
    appId: string,
    options?: { autoCreatePortalAccount?: boolean }
  ) => Promise<void>;
  handleExecuteDeleteAdmission: (appId: string) => Promise<void>;

  // Contact Inquiries
  inquiries: any[];
  adminFilteredMessages: any[];
  messageSearch: string;
  setMessageSearch: (v: string) => void;
  messageStatusFilter: string;
  setMessageStatusFilter: (v: string) => void;
  viewingMessage: any | null;
  setViewingMessage: React.Dispatch<React.SetStateAction<any | null>>;
  deletingMessage: any | null;
  setDeletingMessage: (v: any | null) => void;
  handleToggleMessageStatus: (msgId: string, currentStatus: string) => Promise<void>;
  handleExecuteDeleteMessage: (msgId: string) => Promise<void>;

  // Public Downloads
  downloads: any[];
  adminFilteredDownloads: any[];
  downloadSearch: string;
  setDownloadSearch: (v: string) => void;
  downloadCategoryFilter: string;
  setDownloadCategoryFilter: (v: string) => void;
  isDownloadModalOpen: boolean;
  setIsDownloadModalOpen: (v: boolean) => void;
  editingDownload: any | null;
  setEditingDownload: React.Dispatch<React.SetStateAction<any | null>>;
  deletingDownload: any | null;
  setDeletingDownload: (v: any | null) => void;
  isUploadingDownloadDoc: boolean;
  setIsUploadingDownloadDoc: (v: boolean) => void;
  downloadForm: {
    title_bn: string;
    title_en: string;
    category: 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general';
    file_url: string;
    file_size_bytes: number;
    file_type: string;
  };
  setDownloadForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['downloadForm']>>;
  handleCreateDownload: (e: React.FormEvent) => Promise<void>;
  handleUpdateDownload: (e: React.FormEvent) => Promise<void>;
  handleExecuteDeleteDownload: (downloadId: string) => Promise<void>;

  // News, Events & Testimonials
  newsArticles: any[];
  regularNewsArticles: any[];
  isNewsModalOpen: boolean;
  setIsNewsModalOpen: (v: boolean) => void;
  editingNews: any | null;
  setEditingNews: React.Dispatch<React.SetStateAction<any | null>>;
  deletingNews: any | null;
  setDeletingNews: (v: any | null) => void;
  newsForm: {
    title_bn: string;
    title_en: string;
    summary_bn: string;
    summary_en: string;
    content_bn: string;
    content_en: string;
    cover_image_url: string;
    status: string;
  };
  setNewsForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['newsForm']>>;
  handleCreateNews: (e: React.FormEvent) => Promise<void>;
  handleUpdateNews: (e: React.FormEvent) => Promise<void>;
  handleExecuteDeleteNews: (id: string) => Promise<void>;

  eventsList: any[];
  isEventModalOpen: boolean;
  setIsEventModalOpen: (v: boolean) => void;
  editingEvent: any | null;
  setEditingEvent: React.Dispatch<React.SetStateAction<any | null>>;
  deletingEvent: any | null;
  setDeletingEvent: (v: any | null) => void;
  eventForm: {
    title_bn: string;
    title_en: string;
    description_bn: string;
    description_en: string;
    start_date: string;
    end_date: string;
    location: string;
    status: string;
  };
  setEventForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['eventForm']>>;
  handleCreateEvent: (e: React.FormEvent) => Promise<void>;
  handleUpdateEvent: (e: React.FormEvent) => Promise<void>;
  handleExecuteDeleteEvent: (id: string) => Promise<void>;

  parentTestimonials: ParentTestimonialItem[];
  isTestimonialModalOpen: boolean;
  setIsTestimonialModalOpen: (v: boolean) => void;
  editingTestimonial: ParentTestimonialItem | null;
  setEditingTestimonial: React.Dispatch<React.SetStateAction<ParentTestimonialItem | null>>;
  deletingTestimonial: ParentTestimonialItem | null;
  setDeletingTestimonial: (v: ParentTestimonialItem | null) => void;
  testimonialForm: {
    authorBn: string;
    authorEn: string;
    roleBn: string;
    roleEn: string;
    relationBn: string;
    relationEn: string;
    quoteBn: string;
    quoteEn: string;
    order: number;
    status: 'published' | 'draft';
  };
  setTestimonialForm: React.Dispatch<React.SetStateAction<AdminPortalContextValue['testimonialForm']>>;
  handleCreateTestimonial: (e: React.FormEvent) => Promise<void>;
  handleUpdateTestimonial: (e: React.FormEvent) => Promise<void>;
  handleToggleTestimonialPublish: (item: ParentTestimonialItem) => Promise<void>;
  handleMoveTestimonial: (index: number, direction: 'up' | 'down') => Promise<void>;
  handleExecuteDeleteTestimonial: (id: string) => Promise<void>;
}

const AdminPortalContext = createContext<AdminPortalContextValue | null>(null);

export function useAdminPortal() {
  const ctx = useContext(AdminPortalContext);
  if (!ctx) throw new Error('useAdminPortal must be used inside AdminPortalProvider');
  return ctx;
}

export function AdminPortalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [cmsSession, setCmsSession] = useState<CmsSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  // School settings
  const [schoolSettingsForm, setSchoolSettingsForm] = useState<Partial<SchoolSettingsRecord>>({
    id: DEFAULT_SETTINGS_ID,
    school_name_bn: '',
    school_name_en: '',
    eiin: '',
    exam_center_code: '',
    exam_center_name_bn: '',
    exam_center_name_en: '',
    established_year: '',
    contact_phone: '',
    contact_email: '',
    address_bn: '',
    address_en: '',
    logo_url: '',
    admission_fee_enabled: false,
    admission_fee_amount: 0,
    bkash_number: '',
    bkash_account_type: 'merchant',
    nagad_number: '',
    nagad_account_type: 'merchant',
    upay_number: '',
    upay_account_type: 'merchant',
    rocket_number: '',
    rocket_account_type: 'merchant',
    payment_instructions_bn: '',
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  // Notices
  const [notices, setNotices] = useState<any[]>([]);
  const [editingNotice, setEditingNotice] = useState<any | null>(null);
  const [deletingNotice, setDeletingNotice] = useState<any | null>(null);
  const [noticeSearch, setNoticeSearch] = useState('');
  const [noticeCategoryFilter, setNoticeCategoryFilter] = useState('all');
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [isUploadingNoticeDoc, setIsUploadingNoticeDoc] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title_bn: '',
    title_en: '',
    content_bn: '',
    content_en: '',
    category: 'academic' as 'academic' | 'exam' | 'admission' | 'administrative',
    is_pinned: false,
    file_url: '',
    file_name: '',
  });

  // Teachers
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherItem | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<TeacherItem | null>(null);
  const [isUploadingTeacherPhoto, setIsUploadingTeacherPhoto] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherDesignationFilter, setTeacherDesignationFilter] = useState<'all' | 'head' | 'assistant'>('all');
  const [teacherForm, setTeacherForm] = useState({
    name_bn: '',
    name_en: '',
    designation_bn: '',
    designation_en: '',
    department: 'সাধারণ (General)',
    subject: '',
    qualification_bn: '',
    qualification_en: '',
    bio: '',
    experience: '',
    joining_year: '',
    photo_url: '',
    phone: '',
    email: '',
    display_order: 1,
    is_active: true,
    is_published: true,
  });

  // Gallery
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [deletingGalleryItem, setDeletingGalleryItem] = useState<GalleryMediaItem | null>(null);
  const [editingGalleryItem, setEditingGalleryItem] = useState<GalleryMediaItem | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isReplacingGalleryPhoto, setIsReplacingGalleryPhoto] = useState(false);
  const [uploadedGalleryFiles, setUploadedGalleryFiles] = useState<Array<{ url: string; name: string }>>([]);
  const [uploadPhotoTab, setUploadPhotoTab] = useState<'upload' | 'url'>('upload');
  const [photoForm, setPhotoForm] = useState<AdminPortalContextValue['photoForm']>({
    title_bn: '',
    title_en: '',
    description_bn: '',
    description_en: '',
    category: GALLERY_CATEGORIES[1] || 'School Campus',
    storage_path: '',
    source_url: '',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Institutional Archive',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
  });

  // Admissions
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [viewingAdmission, setViewingAdmission] = useState<any | null>(null);
  const [deletingAdmission, setDeletingAdmission] = useState<any | null>(null);
  const [admissionSearch, setAdmissionSearch] = useState('');
  const [admissionStatusFilter, setAdmissionStatusFilter] = useState('all');
  const [admissionFeeInput, setAdmissionFeeInput] = useState('500');
  const [admissionRollInput, setAdmissionRollInput] = useState('');
  const [isApprovingAdmission, setIsApprovingAdmission] = useState(false);
  const [isVerifyingAdmissionPayment, setIsVerifyingAdmissionPayment] = useState(false);
  const [lastApprovedCredentials, setLastApprovedCredentials] = useState<{
    admissionId: string;
    studentCode: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);

  // Inquiries
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [viewingMessage, setViewingMessage] = useState<any | null>(null);
  const [deletingMessage, setDeletingMessage] = useState<any | null>(null);
  const [messageSearch, setMessageSearch] = useState('');
  const [messageStatusFilter, setMessageStatusFilter] = useState('all');

  // ERP Overview
  const [erpOverview, setErpOverview] = useState<ErpOverviewMetrics>({
    totalStudents: 0,
    activeStudents: 0,
    unpaidInvoicesCount: 0,
    unpaidAmountTotal: 0,
    paidAmountTotal: 0,
    pendingCorrectionsCount: 0,
    publishedExamsCount: 0,
    classDistribution: [],
    feeCollectionChart: [],
    recentAuditLogs: [],
  });

  // Downloads
  const [downloads, setDownloads] = useState<any[]>([]);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [editingDownload, setEditingDownload] = useState<any | null>(null);
  const [deletingDownload, setDeletingDownload] = useState<any | null>(null);
  const [downloadSearch, setDownloadSearch] = useState('');
  const [downloadCategoryFilter, setDownloadCategoryFilter] = useState('all');
  const [isUploadingDownloadDoc, setIsUploadingDownloadDoc] = useState(false);
  const [downloadForm, setDownloadForm] = useState({
    title_bn: '',
    title_en: '',
    category: 'syllabus' as 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general',
    file_url: '',
    file_size_bytes: 1024000,
    file_type: 'application/pdf',
  });

  // News, Events & Testimonials
  const [newsArticles, setNewsArticles] = useState<any[]>([]);
  const [isNewsModalOpen, setIsNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<any | null>(null);
  const [deletingNews, setDeletingNews] = useState<any | null>(null);
  const [newsForm, setNewsForm] = useState({
    title_bn: '',
    title_en: '',
    summary_bn: '',
    summary_en: '',
    content_bn: '',
    content_en: '',
    cover_image_url: '',
    status: 'published',
  });

  const [eventsList, setEventsList] = useState<any[]>([]);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<any | null>(null);
  const [eventForm, setEventForm] = useState({
    title_bn: '',
    title_en: '',
    description_bn: '',
    description_en: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    location: 'বিদ্যালয় মাঠ ও অডিটোরিয়াম',
    status: 'scheduled',
  });

  const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<ParentTestimonialItem | null>(null);
  const [deletingTestimonial, setDeletingTestimonial] = useState<ParentTestimonialItem | null>(null);
  const [testimonialForm, setTestimonialForm] = useState({
    authorBn: '',
    authorEn: '',
    roleBn: 'অভিভাবক',
    roleEn: 'Parent / Guardian',
    relationBn: '',
    relationEn: '',
    quoteBn: '',
    quoteEn: '',
    order: 1,
    status: 'published' as 'published' | 'draft',
  });

  const regularNewsArticles = useMemo(
    () => newsArticles.filter((article) => !isTestimonialArticle(article)),
    [newsArticles]
  );

  const parentTestimonials = useMemo(
    () => sortTestimonials(newsArticles.filter(isTestimonialArticle).map(parseTestimonialArticle)),
    [newsArticles]
  );

  const handleSignOut = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      await supabase.auth.signOut();
    } catch {
      // fallback
    }
    router.push('/admin/login');
  }, [router]);

  const loadAllDashboardData = useCallback(
    async (showLoading = false) => {
      if (showLoading) setLoading(true);
      try {
        const [gData, nData, tData, dData, newsData, evData, aData, mData, sData] = await Promise.all([
          getSchoolData<GalleryMediaItem>('gallery_media', { bypassCache: true }),
          getSchoolData<any>('notices', { bypassCache: true }),
          getSchoolData<TeacherItem>('teachers', { bypassCache: true }),
          getSchoolData<any>('public_downloads', { bypassCache: true }),
          getSchoolData<any>('news_articles', { bypassCache: true }),
          getSchoolData<any>('events', { bypassCache: true }),
          getSchoolData<any>('student_admissions', { bypassCache: true }),
          getSchoolData<any>('contact_messages', { bypassCache: true }),
          getSchoolData<SchoolSettingsRecord>('school_settings', { bypassCache: true }),
        ]);

        setGalleryItems(
          gData.map((item) => ({
            ...item,
            storage_path: resolveStorageUrl(item.storage_path) || item.storage_path,
          }))
        );
        setNotices(nData);
        setTeachers(
          tData.map((t) => ({
            ...t,
            photo_url: resolveStorageUrl(t.photo_url),
          }))
        );
        setDownloads(dData);
        setNewsArticles(newsData);
        setEventsList(evData);
        setAdmissions(
          aData.map((a) => ({
            ...a,
            student_photo_url: resolveStorageUrl(a.student_photo_url),
          }))
        );
        setInquiries(mData);

        if (sData[0]) {
          setSchoolSettingsForm({
            ...sData[0],
            logo_url: resolveStorageUrl(sData[0].logo_url) || sData[0].logo_url || '',
          });
        }

        // Live ERP/SIS metrics & charts
        try {
          const headers = await getAuthHeaders();
          const [stRes, invRes, corrRes, exRes, auditRes, clsRes, sesRes, enrRes, payRes] =
            await Promise.all([
              (supabase.from('students') as any).select('id, status'),
              (supabase.from('fee_invoices') as any).select('id, amount, paid_amount, status, created_at'),
              (supabase.from('attendance_corrections') as any).select('id').eq('approval_status', 'pending'),
              (supabase.from('exams') as any).select('id').eq('status', 'published'),
              fetch('/api/erp/audit?limit=8', { headers })
                .then((r) => (r.ok ? r.json() : { logs: [] }))
                .catch(() => ({ logs: [] })),
              (supabase.from('school_classes') as any)
                .select('id, name_bn, numeric_level')
                .order('numeric_level', { ascending: true }),
              (supabase.from('academic_sessions') as any).select('id, is_current'),
              (supabase.from('student_enrollments') as any).select('class_id, session_id, status'),
              (supabase.from('payment_transactions') as any).select('amount, paid_at, status'),
            ]);

          const stRows: Array<{ id: string; status: string }> = stRes?.data || [];
          const invRows: Array<{ id: string; amount: number; paid_amount: number; status: string; created_at?: string }> =
            invRes?.data || [];
          const activeCount = stRows.filter((s) => s.status === 'active').length;
          const unpaidRows = invRows.filter(
            (i) => i.status !== 'paid' && i.status !== 'cancelled' && i.status !== 'refunded'
          );
          const unpaidDue = unpaidRows.reduce(
            (sum, i) => sum + Math.max(0, Number(i.amount || 0) - Number(i.paid_amount || 0)),
            0
          );
          const paidTotal = invRows.reduce((sum, i) => sum + Number(i.paid_amount || 0), 0);

          // Real class distribution from enrollments
          const classesList: Array<{ id: string; name_bn: string; numeric_level: number }> =
            clsRes?.data || [];
          const currentSession = (sesRes?.data || []).find((s: any) => s.is_current);
          const enrollmentRows: Array<{ class_id: string; session_id: string; status?: string }> =
            enrRes?.data || [];
          const targetEnrollments = currentSession
            ? enrollmentRows.filter((e) => e.session_id === currentSession.id)
            : enrollmentRows;
          const countByClass = new Map<string, number>();
          for (const enr of targetEnrollments) {
            countByClass.set(enr.class_id, (countByClass.get(enr.class_id) || 0) + 1);
          }
          const classDistribution: BarChartDatum[] = classesList
            .map((cls) => ({
              label: cls.name_bn,
              value: countByClass.get(cls.id) || 0,
            }))
            .filter((item) => item.value > 0 || classesList.length <= 6);

          // Real monthly fee collection chart
          const payRows: Array<{ amount: number; paid_at?: string; status?: string }> = payRes?.data || [];
          const paidByMonth = new Map<string, number>();
          for (const p of payRows) {
            if (p.status && p.status !== 'verified' && p.status !== 'success' && p.status !== 'paid') continue;
            if (!p.paid_at) continue;
            const ym = String(p.paid_at).slice(0, 7);
            paidByMonth.set(ym, (paidByMonth.get(ym) || 0) + Number(p.amount || 0));
          }
          if (paidByMonth.size === 0) {
            for (const inv of invRows) {
              if (Number(inv.paid_amount || 0) <= 0 || !inv.created_at) continue;
              const ym = String(inv.created_at).slice(0, 7);
              paidByMonth.set(ym, (paidByMonth.get(ym) || 0) + Number(inv.paid_amount || 0));
            }
          }
          const feeCollectionChart: BarChartDatum[] = Array.from(paidByMonth.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-6)
            .map(([ym, total]) => ({ label: ym, value: total }));

          setErpOverview({
            totalStudents: stRows.length,
            activeStudents: activeCount,
            unpaidInvoicesCount: unpaidRows.length,
            unpaidAmountTotal: unpaidDue,
            paidAmountTotal: paidTotal,
            pendingCorrectionsCount: (corrRes?.data || []).length,
            publishedExamsCount: (exRes?.data || []).length,
            classDistribution,
            feeCollectionChart,
            recentAuditLogs: Array.isArray(auditRes?.logs) ? auditRes.logs : [],
          });
        } catch {
          // Non-blocking fallback
        }
      } catch (err: any) {
        console.error('Dashboard data fetch error:', err);
        showToast('ডাটাবেজ থেকে তথ্য আনতে সমস্যা হয়েছে: ' + (err?.message || ''));
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let isMounted = true;
    const unsubs: Array<() => void> = [];

    const initAuthAndData = async () => {
      try {
        const session = await getCurrentCmsSession();
        if (!isMounted) return;

        if (!session || !hasFullCmsAccess(session.role)) {
          router.replace('/admin/login');
          return;
        }

        setCmsSession(session);
        setAuthChecking(false);
        await loadAllDashboardData(true);

        if (!isMounted) return;
        unsubs.push(
          subscribeToTable('notices', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('gallery_media', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('teachers', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('student_admissions', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('contact_messages', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('public_downloads', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('news_articles', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('events', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true }),
          subscribeToTable('school_settings', () => {
            if (isMounted) loadAllDashboardData();
          }, { remote: true })
        );
      } catch {
        if (isMounted) router.replace('/admin/login');
      }
    };

    initAuthAndData();

    return () => {
      isMounted = false;
      unsubs.forEach((unsub) => unsub());
    };
  }, [router, loadAllDashboardData]);

  // --- TEACHERS CRUD ---
  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.name_bn || !teacherForm.designation_bn) return;

    const maxSerial = teachers.reduce((max, t) => Math.max(max, Number(t.serial_number || 0)), 0);
    const newTeacherPayload: any = {
      serial_number: maxSerial + 1,
      name_bn: teacherForm.name_bn,
      name_en: teacherForm.name_en || teacherForm.name_bn,
      designation_bn: teacherForm.designation_bn,
      designation_en: teacherForm.designation_en || teacherForm.designation_bn,
      department: teacherForm.department,
      subject: teacherForm.subject?.trim() || null,
      qualification_bn: teacherForm.qualification_bn || null,
      qualification_en: teacherForm.qualification_en || null,
      bio: buildTeacherBioWithMeta({
        bio: teacherForm.bio,
        experience: teacherForm.experience,
        joiningYear: teacherForm.joining_year,
      }),
      photo_url: teacherForm.photo_url || null,
      phone: teacherForm.phone || null,
      mobile_number: teacherForm.phone || null,
      email: teacherForm.email || null,
      display_order: Number(teacherForm.display_order) || teachers.length + 1,
      is_active: teacherForm.is_active,
      is_published: teacherForm.is_published ?? true,
    };

    try {
      const saved = await saveSchoolRecord('teachers', newTeacherPayload);
      setIsTeacherModalOpen(false);
      setTeachers((prev) => [
        { ...saved, photo_url: resolveStorageUrl(saved.photo_url) } as TeacherItem,
        ...prev,
      ]);
      showToast('নতুন শিক্ষক সফলভাবে ডাটাবেজে যুক্ত করা হয়েছে');
      setTeacherForm({
        name_bn: '',
        name_en: '',
        designation_bn: '',
        designation_en: '',
        department: 'বিজ্ঞান (Science)',
        subject: '',
        qualification_bn: '',
        qualification_en: '',
        bio: '',
        experience: '',
        joining_year: '',
        photo_url: '',
        phone: '',
        email: '',
        display_order: teachers.length + 2,
        is_active: true,
        is_published: true,
      });
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'শিক্ষক সংরক্ষণ ব্যর্থ হয়েছে'));
    }
  };

  const handleToggleTeacherActive = async (teacherId: string, currentActive: boolean) => {
    const nextActive = !currentActive;
    setTeachers((prev) => prev.map((t) => (t.id === teacherId ? { ...t, is_active: nextActive } : t)));
    try {
      await updateSchoolRecord('teachers', teacherId, {
        is_active: nextActive,
        updated_at: new Date().toISOString(),
      });
      showToast(nextActive ? 'শিক্ষক সক্রিয় করা হয়েছে' : 'শিক্ষক নিষ্ক্রিয় করা হয়েছে');
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'স্ট্যাটাস পরিবর্তন করা যায়নি'));
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteTeacher = async (teacherId: string) => {
    const targetTeacher = teachers.find((t) => t.id === teacherId);
    setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
    setDeletingTeacher(null);
    try {
      await deleteSchoolRecord('teachers', teacherId, targetTeacher?.photo_url);
      showToast('শিক্ষকের প্রোফাইল স্থায়ীভাবে মুছে ফেলা হয়েছে');
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'শিক্ষক মুছে ফেলা যায়নি'));
      loadAllDashboardData();
    }
  };

  const handleToggleTeacherPublish = async (teacherId: string, currentPublished: boolean) => {
    const nextPublished = !currentPublished;
    setTeachers((prev) => prev.map((t) => (t.id === teacherId ? { ...t, is_published: nextPublished } : t)));
    try {
      await updateSchoolRecord('teachers', teacherId, {
        is_published: nextPublished,
        updated_at: new Date().toISOString(),
      });
      showToast(nextPublished ? 'শিক্ষকের প্রোফাইল প্রকাশিত হয়েছে' : 'শিক্ষকের প্রোফাইল অপ্রকাশিত করা হয়েছে');
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'প্রকাশ স্ট্যাটাস পরিবর্তন ব্যর্থ'));
      loadAllDashboardData();
    }
  };

  const handleTeacherPhotoFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isEditing = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingTeacherPhoto(true);
    try {
      const { publicUrl, wasCompressed, originalBytes, compressedBytes } =
        await uploadImageToStorage(file, 'teachers', { maxSizeMb: 5 });
      if (isEditing) {
        setEditingTeacher((prev) => (prev ? { ...prev, photo_url: publicUrl } : null));
      } else {
        setTeacherForm((prev) => ({ ...prev, photo_url: publicUrl }));
      }
      showToast(
        wasCompressed
          ? `শিক্ষকের ছবি আপলোড হয়েছে (অটো-কম্প্রেস: ${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)})`
          : 'শিক্ষকের ছবি স্টোরেজে আপলোড হয়েছে'
      );
    } catch (err: any) {
      showToast('ছবি আপলোড ব্যর্থ: ' + (err?.message || 'স্টোরেজ অনুমতি পরীক্ষা করুন'));
    } finally {
      setIsUploadingTeacherPhoto(false);
      e.target.value = '';
    }
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    try {
      const updatedTeacher = {
        ...editingTeacher,
        subject: editingTeacher.subject?.trim() || null,
        qualification_bn: editingTeacher.qualification_bn || null,
        qualification_en: editingTeacher.qualification_en || null,
        bio: editingTeacher.bio || null,
        email: editingTeacher.email?.trim() || null,
        photo_url: editingTeacher.photo_url || null,
        phone: editingTeacher.phone || null,
        mobile_number: editingTeacher.mobile_number || editingTeacher.phone || null,
        display_order: Number(editingTeacher.display_order) || 0,
        is_active: editingTeacher.is_active,
        is_published: editingTeacher.is_published ?? true,
        updated_at: new Date().toISOString(),
      };
      setTeachers((prev) => prev.map((t) => (t.id === editingTeacher.id ? updatedTeacher : t)));
      setEditingTeacher(null);

      await updateSchoolRecord('teachers', updatedTeacher.id, {
        name_bn: updatedTeacher.name_bn,
        name_en: updatedTeacher.name_en,
        designation_bn: updatedTeacher.designation_bn,
        designation_en: updatedTeacher.designation_en,
        department: updatedTeacher.department,
        subject: updatedTeacher.subject,
        qualification_bn: updatedTeacher.qualification_bn,
        qualification_en: updatedTeacher.qualification_en,
        bio: updatedTeacher.bio,
        email: updatedTeacher.email,
        photo_url: updatedTeacher.photo_url,
        phone: updatedTeacher.phone,
        mobile_number: updatedTeacher.mobile_number,
        display_order: updatedTeacher.display_order,
        is_active: updatedTeacher.is_active,
        is_published: updatedTeacher.is_published,
        updated_at: updatedTeacher.updated_at,
      });

      showToast('শিক্ষকের তথ্য ও প্রোফাইল ছবি আপডেট করা হয়েছে');
    } catch (err: any) {
      showToast('তথ্য সংরক্ষণে সমস্যা হয়েছে: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const adminFilteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const matchSearch =
        teacherSearch.trim() === '' ||
        t.name_bn.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        t.name_en.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        (t.subject && t.subject.toLowerCase().includes(teacherSearch.toLowerCase())) ||
        (t.department && t.department.toLowerCase().includes(teacherSearch.toLowerCase())) ||
        (t.serial_number && t.serial_number.toString().includes(teacherSearch.trim())) ||
        (t.phone && t.phone.includes(teacherSearch.trim())) ||
        (t.mobile_number && t.mobile_number.includes(teacherSearch.trim()));

      const isHead = t.designation_bn.includes('প্রধান শিক্ষক') && !t.designation_bn.includes('সহকারী');
      if (teacherDesignationFilter === 'head') return matchSearch && isHead;
      if (teacherDesignationFilter === 'assistant') return matchSearch && !isHead;
      return matchSearch;
    });
  }, [teachers, teacherSearch, teacherDesignationFilter]);

  // --- NOTICES CRUD ---
  const adminFilteredNotices = useMemo(() => {
    return notices.filter((n) => {
      const matchSearch =
        noticeSearch.trim() === '' ||
        n.title_bn.toLowerCase().includes(noticeSearch.toLowerCase()) ||
        (n.title_en && n.title_en.toLowerCase().includes(noticeSearch.toLowerCase())) ||
        (n.content_bn && n.content_bn.toLowerCase().includes(noticeSearch.toLowerCase()));
      const matchCategory = noticeCategoryFilter === 'all' || n.category === noticeCategoryFilter;
      return matchSearch && matchCategory;
    });
  }, [notices, noticeSearch, noticeCategoryFilter]);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.title_bn || !noticeForm.content_bn) {
      showToast('বিজ্ঞপ্তির শিরোনাম এবং বিবরণ উভয়ই আবশ্যক।');
      return;
    }
    const newNoticePayload: any = {
      title_bn: noticeForm.title_bn,
      title_en: noticeForm.title_en || noticeForm.title_bn,
      content_bn: noticeForm.content_bn,
      content_en: noticeForm.content_en || noticeForm.content_bn,
      category: noticeForm.category,
      is_pinned: noticeForm.is_pinned,
      file_url: noticeForm.file_url || null,
      file_name: noticeForm.file_name || null,
      published_at: new Date().toISOString(),
      status: 'published',
    };
    try {
      const saved = await saveSchoolRecord('notices', newNoticePayload);
      setIsNoticeModalOpen(false);
      setNotices((prev) => [saved, ...prev]);
      showToast('নতুন বিজ্ঞপ্তি প্রকাশিত হয়েছে');
      setNoticeForm({
        title_bn: '',
        title_en: '',
        content_bn: '',
        content_en: '',
        category: 'academic',
        is_pinned: false,
        file_url: '',
        file_name: '',
      });
    } catch (err: any) {
      showToast('বিজ্ঞপ্তি সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    }
  };

  const handleUpdateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNotice || !editingNotice.title_bn) return;
    try {
      const updatedNotice = {
        ...editingNotice,
        title_bn: editingNotice.title_bn,
        title_en: editingNotice.title_en || editingNotice.title_bn,
        content_bn: editingNotice.content_bn,
        content_en: editingNotice.content_en || editingNotice.content_bn,
        category: editingNotice.category,
        is_pinned: editingNotice.is_pinned,
        status: editingNotice.status || 'published',
        updated_at: new Date().toISOString(),
      };
      setNotices((prev) => prev.map((n) => (n.id === editingNotice.id ? updatedNotice : n)));
      setEditingNotice(null);
      await updateSchoolRecord('notices', editingNotice.id, updatedNotice);
      showToast('বিজ্ঞপ্তির তথ্য আপডেট করা হয়েছে');
    } catch {
      showToast('ত্রুটি: বিজ্ঞপ্তি আপডেট ব্যর্থ হয়েছে');
      loadAllDashboardData();
    }
  };

  const handleToggleNoticePin = async (noticeId: string, currentPinned: boolean) => {
    const nextPinned = !currentPinned;
    setNotices((prev) => prev.map((n) => (n.id === noticeId ? { ...n, is_pinned: nextPinned } : n)));
    try {
      await updateSchoolRecord('notices', noticeId, { is_pinned: nextPinned });
      showToast(nextPinned ? 'বিজ্ঞপ্তি শীর্ষে পিন করা হয়েছে' : 'বিজ্ঞপ্তি আনপিন করা হয়েছে');
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'পিন পরিবর্তন ব্যর্থ'));
      loadAllDashboardData();
    }
  };

  const handleToggleNoticePublish = async (noticeId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
    setNotices((prev) => prev.map((n) => (n.id === noticeId ? { ...n, status: nextStatus } : n)));
    try {
      await updateSchoolRecord('notices', noticeId, { status: nextStatus });
      showToast(nextStatus === 'published' ? 'বিজ্ঞপ্তি প্রকাশিত হয়েছে' : 'বিজ্ঞপ্তি ড্রাফটে রাখা হয়েছে');
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'));
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteNotice = async (noticeId: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== noticeId));
    setDeletingNotice(null);
    try {
      await deleteSchoolRecord('notices', noticeId);
      showToast('বিজ্ঞপ্তি স্থায়ীভাবে মুছে ফেলা হয়েছে');
    } catch {
      showToast('ত্রুটি: বিজ্ঞপ্তি মুছে ফেলা যায়নি');
      loadAllDashboardData();
    }
  };

  // --- GALLERY CRUD ---
  const handleTogglePublish = async (imageId: string) => {
    const targetItem = galleryItems.find((i) => i.image_id === imageId);
    if (!targetItem) return;
    const nextPublished = !targetItem.is_published;
    setGalleryItems((prev) =>
      prev.map((i) => (i.image_id === imageId ? { ...i, is_published: nextPublished } : i))
    );
    try {
      await updateSchoolRecord('gallery_media', imageId, {
        is_published: nextPublished,
        updated_at: new Date().toISOString(),
      });
      showToast(nextPublished ? 'ছবিটি ওয়েবসাইটে প্রকাশিত হয়েছে' : 'ছবিটি অপ্রকাশিত করা হয়েছে');
    } catch (err: any) {
      showToast('স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const handleSetHeroImage = async (imageId: string) => {
    setGalleryItems((prev) =>
      prev.map((i) => ({
        ...i,
        is_hero: i.image_id === imageId,
        is_published: i.image_id === imageId ? true : i.is_published,
      }))
    );
    try {
      await updateSchoolRecord('gallery_media', imageId, { is_hero: true, is_published: true });
      showToast('ছবিটি প্রধান হোমপেজ হিরো ব্যানার হিসেবে সক্রিয় করা হয়েছে');
    } catch (err: any) {
      showToast('হিরো ব্যানার নির্ধারণে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const handleSetAsHeaderLogo = async (item: GalleryMediaItem) => {
    try {
      const resolvedUrl = resolveStorageUrl(item.storage_path) || item.storage_path;
      const previousLogos = galleryItems.filter(
        (g) => g.image_id !== item.image_id && g.attribution?.trim().toUpperCase() === 'SITE_LOGO'
      );
      for (const prevLogo of previousLogos) {
        await updateSchoolRecord('gallery_media', prevLogo.image_id, {
          attribution: 'Official Institutional Archive',
        });
      }
      await updateSchoolRecord('gallery_media', item.image_id, {
        attribution: 'SITE_LOGO',
        is_published: true,
        approval_status: 'approved',
      });
      setSchoolSettingsForm((prev) => ({ ...prev, logo_url: resolvedUrl }));
      try {
        if (schoolSettingsForm.school_name_bn || schoolSettingsForm.school_name_en) {
          await upsertSchoolSettings({ ...schoolSettingsForm, logo_url: resolvedUrl });
        }
      } catch {
        // optional
      }
      showToast('নির্বাচিত ছবিটি হেডার লোগো হিসেবে সেট করা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('লোগো নির্ধারণে ত্রুটি: ' + (err?.message || ''));
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const { publicUrl, wasCompressed, originalBytes, compressedBytes } =
        await uploadImageToStorage(file, 'branding', { maxSizeMb: 5 });
      setSchoolSettingsForm((prev) => ({ ...prev, logo_url: publicUrl }));
      showToast(
        wasCompressed
          ? `লোগো আপলোড হয়েছে (${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}) — সংরক্ষণ করুন`
          : 'লোগো স্টোরেজে আপলোড হয়েছে — সংরক্ষণ করুন'
      );
    } catch (err: any) {
      showToast('লোগো আপলোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSaveSchoolSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolSettingsForm.school_name_bn?.trim() && !schoolSettingsForm.school_name_en?.trim()) {
      showToast('অন্তত বাংলা অথবা ইংরেজি বিদ্যালয়ের নাম দিন');
      return;
    }
    const cleanBkash = (schoolSettingsForm.bkash_number || '').replace(/[\s-]+/g, '');
    const cleanNagad = (schoolSettingsForm.nagad_number || '').replace(/[\s-]+/g, '');
    const cleanUpay = (schoolSettingsForm.upay_number || '').replace(/[\s-]+/g, '');
    const cleanRocket = (schoolSettingsForm.rocket_number || '').replace(/[\s-]+/g, '');
    if (cleanBkash && !/^01[3-9]\d{8}$/.test(cleanBkash)) {
      showToast('সঠিক ১১ ডিজিটের বিকাশ নম্বর দিন (যেমন: 017XXXXXXXX)');
      return;
    }
    if (cleanNagad && !/^01[3-9]\d{8}$/.test(cleanNagad)) {
      showToast('সঠিক ১১ ডিজিটের নগদ নম্বর দিন (যেমন: 017XXXXXXXX)');
      return;
    }
    if (cleanUpay && !/^01[3-9]\d{8}$/.test(cleanUpay)) {
      showToast('সঠিক ১১ ডিজিটের উপায় নম্বর দিন (যেমন: 017XXXXXXXX)');
      return;
    }
    if (cleanRocket && !/^01[3-9]\d{8,9}$/.test(cleanRocket)) {
      showToast('সঠিক ১১ বা ১২ ডিজিটের রকেট নম্বর দিন (যেমন: 017XXXXXXXX বা 017XXXXXXXXX)');
      return;
    }
    setIsSavingSettings(true);
    try {
      const saved = await upsertSchoolSettings({
        ...schoolSettingsForm,
        bkash_number: cleanBkash || null,
        nagad_number: cleanNagad || null,
        upay_number: cleanUpay || null,
        rocket_number: cleanRocket || null,
      });
      setSchoolSettingsForm(saved);
      showToast('প্রতিষ্ঠানের তথ্য, হেডার ও পেমেন্ট সেটিংস সংরক্ষিত হয়েছে');
    } catch (err: any) {
      showToast('সেটিংস সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleExecuteDeleteGalleryItem = async (imageId: string) => {
    const targetItem = galleryItems.find((i) => i.image_id === imageId);
    setGalleryItems((prev) => prev.filter((i) => i.image_id !== imageId));
    setDeletingGalleryItem(null);
    try {
      await deleteSchoolRecord('gallery_media', imageId, targetItem?.storage_path);
      showToast('ছবিটি গ্যালারি ও স্টোরেজ থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে');
    } catch (err: any) {
      showToast('ছবি মুছে ফেলা যায়নি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setIsUploadingPhoto(true);
    try {
      const results = await Promise.all(
        files.map(async (file) => {
          const { publicUrl, originalBytes, compressedBytes, wasCompressed } =
            await uploadImageToStorage(file, 'gallery', { maxSizeMb: 10 });
          return { url: publicUrl, name: file.name, originalBytes, compressedBytes, wasCompressed };
        })
      );
      setUploadedGalleryFiles((prev) => [
        ...prev,
        ...results.map((r) => ({ url: r.url, name: r.name })),
      ]);
      if (results[0]) {
        setPhotoForm((prev) => ({
          ...prev,
          storage_path: prev.storage_path || results[0].url,
        }));
      }
      const totalOrig = results.reduce((s, r) => s + r.originalBytes, 0);
      const totalComp = results.reduce((s, r) => s + r.compressedBytes, 0);
      const anyComp = results.some((r) => r.wasCompressed);
      showToast(
        anyComp
          ? `${results.length}টি ছবি আপলোড হয়েছে (অটো-কম্প্রেস: ${formatFileBytes(totalOrig)} → ${formatFileBytes(totalComp)})`
          : `${results.length}টি ছবি স্টোরেজে আপলোড হয়েছে`
      );
    } catch (err: any) {
      showToast('ছবি আপলোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleEditGalleryPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingGalleryItem) return;
    setIsReplacingGalleryPhoto(true);
    try {
      const { publicUrl, wasCompressed, originalBytes, compressedBytes } =
        await uploadImageToStorage(file, 'gallery', { maxSizeMb: 10 });
      setEditingGalleryItem((prev) => (prev ? { ...prev, storage_path: publicUrl } : null));
      showToast(
        wasCompressed
          ? `নতুন ছবি আপলোড (${formatFileBytes(originalBytes)} → ${formatFileBytes(compressedBytes)}) — আপডেট সংরক্ষণ করুন`
          : 'নতুন ছবি আপলোড হয়েছে — আপডেট সংরক্ষণ করুন'
      );
    } catch (err: any) {
      showToast('ছবি পরিবর্তন ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsReplacingGalleryPhoto(false);
      e.target.value = '';
    }
  };

  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const filesToSave =
      uploadPhotoTab === 'upload'
        ? uploadedGalleryFiles.length > 0
          ? uploadedGalleryFiles.map((f) => f.url)
          : photoForm.storage_path
            ? [photoForm.storage_path]
            : []
        : photoForm.storage_path
          ? [photoForm.storage_path.trim()]
          : [];

    if (!photoForm.title_bn || filesToSave.length === 0) {
      showToast('দয়া করে ছবির শিরোনাম এবং অন্তত একটি ছবি নির্বাচন করুন');
      return;
    }

    try {
      const createdItems: GalleryMediaItem[] = [];
      for (let idx = 0; idx < filesToSave.length; idx++) {
        const suffix = filesToSave.length > 1 ? ` (${idx + 1}/${filesToSave.length})` : '';
        const newImageId =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `img_${Date.now()}_${idx}`;

        const newPhotoItem: any = {
          image_id: newImageId,
          title_bn: `${photoForm.title_bn}${suffix}`,
          title_en: `${photoForm.title_en || photoForm.title_bn}${suffix}`,
          description_bn: photoForm.description_bn || '',
          description_en: photoForm.description_en || photoForm.description_bn || '',
          category: photoForm.category || 'School Campus',
          storage_path: filesToSave[idx],
          source_url: photoForm.source_url || '',
          copyright_owner: photoForm.copyright_owner || 'Madanpur Rahmania High School',
          attribution: photoForm.attribution || 'Verified Campus Photograph',
          rights_status: photoForm.rights_status || 'owned_by_school',
          consent_status: photoForm.consent_status || 'no_identifiable_minors',
          approval_status: 'approved',
          is_published: photoForm.is_published,
          is_hero: photoForm.is_hero && idx === 0,
          uploaded_at: new Date().toISOString(),
        };

        const saved = await saveSchoolRecord('gallery_media', newPhotoItem);
        createdItems.push({
          ...saved,
          storage_path: resolveStorageUrl(saved.storage_path) || saved.storage_path,
        } as GalleryMediaItem);
      }

      setIsPhotoModalOpen(false);
      setGalleryItems((prev) => [...createdItems.reverse(), ...prev]);
      setUploadedGalleryFiles([]);
      setPhotoForm({
        title_bn: '',
        title_en: '',
        description_bn: '',
        description_en: '',
        category: 'School Campus',
        storage_path: '',
        source_url: '',
        copyright_owner: 'Madanpur Rahmania High School',
        attribution: 'Verified Institutional Archive',
        rights_status: 'owned_by_school',
        consent_status: 'no_identifiable_minors',
        approval_status: 'approved',
        is_published: true,
        is_hero: false,
      });
      showToast(`${createdItems.length}টি ছবি গ্যালারিতে প্রকাশিত হয়েছে`);
    } catch (err: any) {
      showToast('ছবি সংরক্ষণে সমস্যা হয়েছে: ' + (err?.message || ''));
    }
  };

  const handleUpdatePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGalleryItem) return;
    try {
      setGalleryItems((prev) =>
        prev.map((i) =>
          i.image_id === editingGalleryItem.image_id
            ? editingGalleryItem
            : editingGalleryItem.is_hero
              ? { ...i, is_hero: false }
              : i
        )
      );
      const target = { ...editingGalleryItem };
      setEditingGalleryItem(null);

      await updateSchoolRecord('gallery_media', target.image_id, {
        title_bn: target.title_bn,
        title_en: target.title_en,
        description_bn: target.description_bn || '',
        description_en: target.description_en || '',
        category: target.category,
        storage_path: target.storage_path,
        is_published: target.is_published,
        is_hero: target.is_hero,
        updated_at: new Date().toISOString(),
      });
      showToast('ছবির তথ্য আপডেট করা হয়েছে');
    } catch (err: any) {
      showToast('আপডেটে সমস্যা হয়েছে: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  // --- ADMISSIONS CRUD ---
  const adminFilteredAdmissions = useMemo(() => {
    return admissions.filter((app) => {
      const matchSearch =
        admissionSearch.trim() === '' ||
        (app.application_no && app.application_no.toLowerCase().includes(admissionSearch.toLowerCase())) ||
        (app.student_name_bn && app.student_name_bn.toLowerCase().includes(admissionSearch.toLowerCase())) ||
        (app.student_name_en && app.student_name_en.toLowerCase().includes(admissionSearch.toLowerCase())) ||
        (app.guardian_phone && app.guardian_phone.includes(admissionSearch.trim())) ||
        (app.applying_for_class && app.applying_for_class.toLowerCase().includes(admissionSearch.toLowerCase()));
      const matchStatus = admissionStatusFilter === 'all' || app.status === admissionStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [admissions, admissionSearch, admissionStatusFilter]);

  const handleUpdateAdmissionStatus = async (
    appId: string,
    nextStatus: string,
    reviewNotes?: string
  ) => {
    setAdmissions((prev) =>
      prev.map((a) =>
        a.id === appId
          ? { ...a, status: nextStatus, ...(reviewNotes !== undefined ? { review_notes: reviewNotes } : {}) }
          : a
      )
    );
    try {
      const updateData: any = { status: nextStatus };
      if (reviewNotes !== undefined) updateData.review_notes = reviewNotes;
      await updateSchoolRecord('student_admissions', appId, updateData);
      showToast('ভর্তি আবেদনের স্ট্যাটাস আপডেট হয়েছে (' + nextStatus + ')');
      if (viewingAdmission && viewingAdmission.id === appId) {
        setViewingAdmission((prev: any) => (prev ? { ...prev, ...updateData } : null));
      }
    } catch (err: any) {
      showToast('স্ট্যাটাস সংরক্ষণে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const handleOpenAdmissionPrivateDoc = async (refOrUrl: string, admissionId: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/documents/signed-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ refOrUrl, admissionId }),
      });
      const json = await res.json();
      if (!res.ok || !json.signedUrl) {
        throw new Error(json.error || 'Signed URL unavailable');
      }
      const safeUrl = sanitizeHttpUrl(json.signedUrl);
      if (!safeUrl) throw new Error('Unsafe document URL');
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      showToast('নথি খোলা যায়নি: ' + (err?.message || ''));
    }
  };

  const handleRejectAdmission = async (appId: string, reviewNotes?: string) => {
    const cleanNote = (reviewNotes || '').trim();
    if (!cleanNote) {
      showToast('আবেদন বাতিল করার জন্য রিভিউ নোট বা কারণ লিখুন।');
      return;
    }
    setIsApprovingAdmission(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/admissions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          admissionId: appId,
          action: 'reject',
          createStudentRecord: false,
          reviewNotes: cleanNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Rejection failed');
      showToast('ভর্তি আবেদন বাতিল (Rejected) করা হয়েছে');
      setAdmissions((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: 'rejected', review_notes: cleanNote } : a))
      );
      if (viewingAdmission && viewingAdmission.id === appId) {
        setViewingAdmission((prev: any) =>
          prev ? { ...prev, status: 'rejected', review_notes: cleanNote } : null
        );
      }
    } catch (err: any) {
      showToast('আবেদন বাতিল ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsApprovingAdmission(false);
    }
  };

  const handleApproveAdmissionAndEnroll = async (
    appId: string,
    options?: { autoCreatePortalAccount?: boolean }
  ) => {
    setIsApprovingAdmission(true);
    try {
      const headers = await getAuthHeaders();
      const parsedRoll = Number(admissionRollInput);
      const autoCreate = options?.autoCreatePortalAccount !== false;
      const res = await fetch('/api/erp/admissions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          admissionId: appId,
          action: 'enrolled',
          rollNumber: parsedRoll > 0 ? parsedRoll : undefined,
          admissionFeeAmount: Number(admissionFeeInput) || 0,
          createStudentRecord: true,
          createPortalAccounts: autoCreate,
          autoGenerateCredentials: autoCreate,
          reviewNotes: viewingAdmission?.review_notes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Approval failed');
      const finalStatus = json.status || 'enrolled';
      if (json.studentCredentials?.email && json.studentCredentials?.temporaryPassword) {
        setLastApprovedCredentials({
          admissionId: appId,
          studentCode: json.studentCredentials.studentCode || json.student?.student_code || '',
          email: json.studentCredentials.email,
          temporaryPassword: json.studentCredentials.temporaryPassword,
        });
      } else {
        setLastApprovedCredentials(null);
      }
      showToast(
        `ভর্তি অনুমোদিত হয়েছে! Student ID: ${json.student?.student_code || 'Created'}${
          json.invoice ? ` · চালান: ${json.invoice.invoice_no}` : ''
        }${
          json.studentCredentials
            ? ' · স্টুডেন্ট পোর্টাল লগইন তৈরি হয়েছে'
            : json.portalAccountWarning
            ? ` · ${json.portalAccountWarning}`
            : ''
        }`
      );
      setAdmissionRollInput('');
      setAdmissions((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: finalStatus } : a))
      );
      if (viewingAdmission && viewingAdmission.id === appId) {
        setViewingAdmission((prev: any) => (prev ? { ...prev, status: finalStatus } : null));
      }
    } catch (err: any) {
      showToast('ভর্তি অনুমোদন ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsApprovingAdmission(false);
    }
  };

  const handleVerifyAdmissionPayment = async (
    appId: string,
    action: 'mark_paid' | 'mark_failed' | 'mark_unpaid',
    verifiedAmount?: number,
    note?: string
  ) => {
    if (action === 'mark_failed' && !note?.trim()) {
      showToast('পেমেন্ট বাতিল বা ভুল TrxID চিহ্নিত করতে রিভিউ নোট লিখুন।');
      return;
    }
    setIsVerifyingAdmissionPayment(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/admissions/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          admissionId: appId,
          action,
          verifiedAmount,
          note: note?.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Payment verification failed');
      }
      const nextPayStatus = json.paymentStatus || (action === 'mark_paid' ? 'paid' : action === 'mark_failed' ? 'failed' : 'unpaid');
      const updatedRecord = json.admission || {};
      setAdmissions((prev) =>
        prev.map((a) =>
          a.id === appId
            ? {
                ...a,
                payment_status: nextPayStatus,
                payment_amount: updatedRecord.payment_amount ?? a.payment_amount,
                paid_at: updatedRecord.paid_at ?? a.paid_at,
                review_notes: updatedRecord.review_notes ?? a.review_notes,
              }
            : a
        )
      );
      if (viewingAdmission && viewingAdmission.id === appId) {
        setViewingAdmission((prev: any) =>
          prev
            ? {
                ...prev,
                payment_status: nextPayStatus,
                payment_amount: updatedRecord.payment_amount ?? prev.payment_amount,
                paid_at: updatedRecord.paid_at ?? prev.paid_at,
                review_notes: updatedRecord.review_notes ?? prev.review_notes,
              }
            : null
        );
      }
      showToast(
        action === 'mark_paid'
          ? 'ভর্তি আবেদন ফি সফলভাবে যাচাইকৃত (Paid) হয়েছে'
          : action === 'mark_failed'
          ? 'পেমেন্ট যাচাই ব্যর্থ (Failed) হিসেবে চিহ্নিত হয়েছে'
          : 'পেমেন্ট স্ট্যাটাস অপরিশোধিত (Unpaid) করা হয়েছে'
      );
    } catch (err: any) {
      showToast('পেমেন্ট যাচাই ত্রুটি: ' + (err?.message || ''));
    } finally {
      setIsVerifyingAdmissionPayment(false);
    }
  };

  const handleExecuteDeleteAdmission = async (appId: string) => {
    const targetApp = admissions.find((a) => a.id === appId);
    setAdmissions((prev) => prev.filter((a) => a.id !== appId));
    setDeletingAdmission(null);
    if (viewingAdmission && viewingAdmission.id === appId) {
      setViewingAdmission(null);
    }
    try {
      await deleteSchoolRecord('student_admissions', appId, targetApp?.student_photo_url);
      showToast('ভর্তি আবেদন স্থায়ীভাবে মুছে ফেলা হয়েছে');
    } catch (err: any) {
      showToast('ভর্তি আবেদন মুছতে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  // --- MESSAGES CRUD ---
  const adminFilteredMessages = useMemo(() => {
    return inquiries.filter((m) => {
      const matchSearch =
        messageSearch.trim() === '' ||
        (m.sender_name && m.sender_name.toLowerCase().includes(messageSearch.toLowerCase())) ||
        (m.sender_email && m.sender_email.toLowerCase().includes(messageSearch.toLowerCase())) ||
        (m.sender_phone && m.sender_phone.includes(messageSearch.trim())) ||
        (m.subject && m.subject.toLowerCase().includes(messageSearch.toLowerCase())) ||
        (m.message && m.message.toLowerCase().includes(messageSearch.toLowerCase()));
      const matchStatus = messageStatusFilter === 'all' || m.status === messageStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [inquiries, messageSearch, messageStatusFilter]);

  const handleToggleMessageStatus = async (msgId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'unread' ? 'read' : 'unread';
    setInquiries((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: nextStatus } : m)));
    try {
      await updateSchoolRecord('contact_messages', msgId, { status: nextStatus });
      showToast(nextStatus === 'read' ? 'বার্তা পঠিত (Read) হিসেবে চিহ্নিত হয়েছে' : 'বার্তা অপঠিত (Unread) চিহ্নিত হয়েছে');
      if (viewingMessage && viewingMessage.id === msgId) {
        setViewingMessage((prev: any) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err: any) {
      showToast('বার্তা স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteMessage = async (msgId: string) => {
    setInquiries((prev) => prev.filter((m) => m.id !== msgId));
    setDeletingMessage(null);
    if (viewingMessage && viewingMessage.id === msgId) {
      setViewingMessage(null);
    }
    try {
      await deleteSchoolRecord('contact_messages', msgId);
      showToast('বার্তা মুছে ফেলা হয়েছে');
    } catch (err: any) {
      showToast('বার্তা মুছতে ত্রুটি: ' + (err?.message || ''));
      loadAllDashboardData();
    }
  };

  // --- DOWNLOADS CRUD ---
  const adminFilteredDownloads = useMemo(() => {
    return downloads.filter((d) => {
      const matchSearch =
        downloadSearch.trim() === '' ||
        d.title_bn.toLowerCase().includes(downloadSearch.toLowerCase()) ||
        (d.title_en && d.title_en.toLowerCase().includes(downloadSearch.toLowerCase())) ||
        (d.category && d.category.toLowerCase().includes(downloadSearch.toLowerCase()));
      const matchCategory = downloadCategoryFilter === 'all' || d.category === downloadCategoryFilter;
      return matchSearch && matchCategory;
    });
  }, [downloads, downloadSearch, downloadCategoryFilter]);

  const handleCreateDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!downloadForm.title_bn || !downloadForm.file_url) {
      showToast('ফাইলের শিরোনাম ও ডাউনলোড লিংক প্রদান করুন।');
      return;
    }
    const newDownload = {
      title_bn: downloadForm.title_bn,
      title_en: downloadForm.title_en || downloadForm.title_bn,
      category: downloadForm.category,
      file_url: downloadForm.file_url,
      file_size_bytes: Number(downloadForm.file_size_bytes) || 1024000,
      file_type: downloadForm.file_type || 'application/pdf',
      download_count: 0,
    };
    setIsDownloadModalOpen(false);
    try {
      await saveSchoolRecord('public_downloads', newDownload);
      showToast('শিক্ষামূলক ফাইল যুক্ত করা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ফাইল সংরক্ষণ ব্যর্থ হয়েছে'));
    }
    setDownloadForm({
      title_bn: '',
      title_en: '',
      category: 'syllabus',
      file_url: '',
      file_size_bytes: 1024000,
      file_type: 'application/pdf',
    });
  };

  const handleUpdateDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDownload || !editingDownload.title_bn) return;
    try {
      await updateSchoolRecord('public_downloads', editingDownload.id, {
        title_bn: editingDownload.title_bn,
        title_en: editingDownload.title_en || editingDownload.title_bn,
        category: editingDownload.category,
        file_url: editingDownload.file_url,
        file_size_bytes: Number(editingDownload.file_size_bytes) || 1024000,
        file_type: editingDownload.file_type || 'application/pdf',
        updated_at: new Date().toISOString(),
      });
      showToast('ফাইলের তথ্য আপডেট করা হয়েছে');
      setEditingDownload(null);
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'আপডেট ব্যর্থ হয়েছে'));
    }
  };

  const handleExecuteDeleteDownload = async (downloadId: string) => {
    setDownloads((prev) => prev.filter((d) => d.id !== downloadId));
    setDeletingDownload(null);
    try {
      await deleteSchoolRecord('public_downloads', downloadId);
      showToast('শিক্ষামূলক ফাইল মুছে ফেলা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ফাইল মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- NEWS, EVENTS & TESTIMONIALS CRUD ---
  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsForm.title_bn || !newsForm.content_bn) {
      showToast('সংবাদের শিরোনাম ও বিবরণ আবশ্যক।');
      return;
    }
    const newArticle = {
      title_bn: newsForm.title_bn,
      title_en: newsForm.title_en || newsForm.title_bn,
      summary_bn: newsForm.summary_bn || newsForm.title_bn,
      summary_en: newsForm.summary_en || newsForm.title_en || newsForm.title_bn,
      content_bn: newsForm.content_bn,
      content_en: newsForm.content_en || newsForm.content_bn,
      cover_image_url: newsForm.cover_image_url || null,
      status: newsForm.status || 'published',
      published_at: new Date().toISOString(),
    };
    setIsNewsModalOpen(false);
    try {
      await saveSchoolRecord('news_articles', newArticle);
      showToast('নতুন সংবাদ প্রকাশিত হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'সংবাদ সংরক্ষণ ব্যর্থ হয়েছে'));
    }
    setNewsForm({
      title_bn: '',
      title_en: '',
      summary_bn: '',
      summary_en: '',
      content_bn: '',
      content_en: '',
      cover_image_url: '',
      status: 'published',
    });
  };

  const handleUpdateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews || !editingNews.title_bn) return;
    try {
      await updateSchoolRecord('news_articles', editingNews.id, {
        title_bn: editingNews.title_bn,
        title_en: editingNews.title_en,
        summary_bn: editingNews.summary_bn,
        summary_en: editingNews.summary_en,
        content_bn: editingNews.content_bn,
        content_en: editingNews.content_en,
        cover_image_url: editingNews.cover_image_url || null,
        status: editingNews.status || 'published',
      });
      showToast('সংবাদের তথ্য আপডেট করা হয়েছে');
      setEditingNews(null);
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'সংবাদ আপডেট ব্যর্থ'));
    }
  };

  const handleExecuteDeleteNews = async (id: string) => {
    setNewsArticles((prev) => prev.filter((n) => n.id !== id));
    setDeletingNews(null);
    try {
      await deleteSchoolRecord('news_articles', id);
      showToast('সংবাদ স্থায়ীভাবে মুছে ফেলা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'সংবাদ মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.title_bn || !eventForm.start_date) {
      showToast('অনুষ্ঠানের শিরোনাম ও শুরুর তারিখ আবশ্যক।');
      return;
    }
    const newEvent = {
      title_bn: eventForm.title_bn,
      title_en: eventForm.title_en || eventForm.title_bn,
      description_bn: eventForm.description_bn || null,
      description_en: eventForm.description_en || null,
      start_date: eventForm.start_date,
      end_date: eventForm.end_date || null,
      location: eventForm.location || 'বিদ্যালয় প্রাঙ্গণ',
      status: eventForm.status || 'scheduled',
    };
    setIsEventModalOpen(false);
    try {
      await saveSchoolRecord('events', newEvent);
      showToast('নতুন ইভেন্ট তালিকাভুক্ত হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ইভেন্ট সংরক্ষণ ব্যর্থ'));
    }
    setEventForm({
      title_bn: '',
      title_en: '',
      description_bn: '',
      description_en: '',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      location: 'বিদ্যালয় মাঠ ও অডিটোরিয়াম',
      status: 'scheduled',
    });
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editingEvent.title_bn) return;
    try {
      await updateSchoolRecord('events', editingEvent.id, {
        title_bn: editingEvent.title_bn,
        title_en: editingEvent.title_en,
        description_bn: editingEvent.description_bn || null,
        description_en: editingEvent.description_en || null,
        start_date: editingEvent.start_date,
        end_date: editingEvent.end_date || null,
        location: editingEvent.location || 'বিদ্যালয় প্রাঙ্গণ',
        status: editingEvent.status || 'scheduled',
      });
      showToast('ইভেন্টের তথ্য আপডেট করা হয়েছে');
      setEditingEvent(null);
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ইভেন্ট আপডেট ব্যর্থ'));
    }
  };

  const handleExecuteDeleteEvent = async (id: string) => {
    setEventsList((prev) => prev.filter((e) => e.id !== id));
    setDeletingEvent(null);
    try {
      await deleteSchoolRecord('events', id);
      showToast('ইভেন্ট মুছে ফেলা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ইভেন্ট মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  const handleCreateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonialForm.authorBn.trim() || !testimonialForm.quoteBn.trim()) {
      showToast('অভিভাবকের নাম এবং মতামত আবশ্যক।');
      return;
    }
    const payload = {
      ...buildTestimonialPayload({
        authorBn: testimonialForm.authorBn,
        authorEn: testimonialForm.authorEn,
        roleBn: testimonialForm.roleBn,
        roleEn: testimonialForm.roleEn,
        relationBn: testimonialForm.relationBn,
        relationEn: testimonialForm.relationEn,
        quoteBn: testimonialForm.quoteBn,
        quoteEn: testimonialForm.quoteEn,
        order: Number(testimonialForm.order) || parentTestimonials.length + 1,
        status: testimonialForm.status,
      }),
      published_at: new Date().toISOString(),
    };
    setIsTestimonialModalOpen(false);
    try {
      await saveSchoolRecord('news_articles', payload);
      showToast('অভিভাবক মতামত সংরক্ষণ করা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'মতামত সংরক্ষণ ব্যর্থ হয়েছে'));
    }
    setTestimonialForm({
      authorBn: '',
      authorEn: '',
      roleBn: 'অভিভাবক',
      roleEn: 'Parent / Guardian',
      relationBn: '',
      relationEn: '',
      quoteBn: '',
      quoteEn: '',
      order: parentTestimonials.length + 2,
      status: 'published',
    });
  };

  const handleUpdateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial || !editingTestimonial.authorBn.trim() || !editingTestimonial.quoteBn.trim()) return;
    const payload = buildTestimonialPayload({
      authorBn: editingTestimonial.authorBn,
      authorEn: editingTestimonial.authorEn,
      roleBn: editingTestimonial.roleBn,
      roleEn: editingTestimonial.roleEn,
      relationBn: editingTestimonial.relationBn,
      relationEn: editingTestimonial.relationEn,
      quoteBn: editingTestimonial.quoteBn,
      quoteEn: editingTestimonial.quoteEn,
      photoUrl: editingTestimonial.photoUrl || null,
      order: Number(editingTestimonial.order) || 1,
      status: editingTestimonial.status,
    });
    try {
      await updateSchoolRecord('news_articles', editingTestimonial.id, payload);
      showToast('অভিভাবক মতামত আপডেট করা হয়েছে');
      setEditingTestimonial(null);
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'মতামত আপডেট ব্যর্থ'));
    }
  };

  const handleToggleTestimonialPublish = async (item: ParentTestimonialItem) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await updateSchoolRecord('news_articles', item.id, { status: nextStatus });
      showToast(nextStatus === 'published' ? 'মতামত ওয়েবসাইটে প্রকাশিত হয়েছে' : 'মতামত ড্রাফটে রাখা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'));
    }
  };

  const handleMoveTestimonial = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= parentTestimonials.length) return;
    const current = parentTestimonials[index];
    const neighbor = parentTestimonials[targetIndex];
    try {
      await Promise.all([
        updateSchoolRecord('news_articles', current.id, buildTestimonialPayload({ ...current, order: targetIndex + 1 })),
        updateSchoolRecord('news_articles', neighbor.id, buildTestimonialPayload({ ...neighbor, order: index + 1 })),
      ]);
      showToast('ক্রম আপডেট করা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ক্রম পরিবর্তন ব্যর্থ'));
    }
  };

  const handleExecuteDeleteTestimonial = async (id: string) => {
    setDeletingTestimonial(null);
    try {
      await deleteSchoolRecord('news_articles', id);
      showToast('অভিভাবক মতামত মুছে ফেলা হয়েছে');
      loadAllDashboardData();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'মতামত মোছা যায়নি'));
    }
  };

  const value: AdminPortalContextValue = {
    authChecking,
    cmsSession,
    loading,
    toastMessage,
    showToast,
    loadAllDashboardData,
    handleSignOut,
    schoolSettingsForm,
    setSchoolSettingsForm,
    isSavingSettings,
    isUploadingLogo,
    handleLogoFileUpload,
    handleSaveSchoolSettings,
    erpOverview,
    teachers,
    adminFilteredTeachers,
    teacherSearch,
    setTeacherSearch,
    teacherDesignationFilter,
    setTeacherDesignationFilter,
    isTeacherModalOpen,
    setIsTeacherModalOpen,
    editingTeacher,
    setEditingTeacher,
    deletingTeacher,
    setDeletingTeacher,
    isUploadingTeacherPhoto,
    teacherForm,
    setTeacherForm,
    handleCreateTeacher,
    handleUpdateTeacher,
    handleToggleTeacherActive,
    handleToggleTeacherPublish,
    handleExecuteDeleteTeacher,
    handleTeacherPhotoFileUpload,
    notices,
    adminFilteredNotices,
    noticeSearch,
    setNoticeSearch,
    noticeCategoryFilter,
    setNoticeCategoryFilter,
    isNoticeModalOpen,
    setIsNoticeModalOpen,
    editingNotice,
    setEditingNotice,
    deletingNotice,
    setDeletingNotice,
    isUploadingNoticeDoc,
    setIsUploadingNoticeDoc,
    noticeForm,
    setNoticeForm,
    handleCreateNotice,
    handleUpdateNotice,
    handleToggleNoticePin,
    handleToggleNoticePublish,
    handleExecuteDeleteNotice,
    galleryItems,
    isPhotoModalOpen,
    setIsPhotoModalOpen,
    editingGalleryItem,
    setEditingGalleryItem,
    deletingGalleryItem,
    setDeletingGalleryItem,
    isUploadingPhoto,
    isReplacingGalleryPhoto,
    uploadedGalleryFiles,
    setUploadedGalleryFiles,
    uploadPhotoTab,
    setUploadPhotoTab,
    photoForm,
    setPhotoForm,
    handleTogglePublish,
    handleSetHeroImage,
    handleSetAsHeaderLogo,
    handleExecuteDeleteGalleryItem,
    handlePhotoFileUpload,
    handleEditGalleryPhotoUpload,
    handleAddPhotoSubmit,
    handleUpdatePhotoSubmit,
    admissions,
    adminFilteredAdmissions,
    admissionSearch,
    setAdmissionSearch,
    admissionStatusFilter,
    setAdmissionStatusFilter,
    viewingAdmission,
    setViewingAdmission,
    deletingAdmission,
    setDeletingAdmission,
    admissionFeeInput,
    setAdmissionFeeInput,
    admissionRollInput,
    setAdmissionRollInput,
    isApprovingAdmission,
    isVerifyingAdmissionPayment,
    lastApprovedCredentials,
    setLastApprovedCredentials,
    handleUpdateAdmissionStatus,
    handleVerifyAdmissionPayment,
    handleOpenAdmissionPrivateDoc,
    handleRejectAdmission,
    handleApproveAdmissionAndEnroll,
    handleExecuteDeleteAdmission,
    inquiries,
    adminFilteredMessages,
    messageSearch,
    setMessageSearch,
    messageStatusFilter,
    setMessageStatusFilter,
    viewingMessage,
    setViewingMessage,
    deletingMessage,
    setDeletingMessage,
    handleToggleMessageStatus,
    handleExecuteDeleteMessage,
    downloads,
    adminFilteredDownloads,
    downloadSearch,
    setDownloadSearch,
    downloadCategoryFilter,
    setDownloadCategoryFilter,
    isDownloadModalOpen,
    setIsDownloadModalOpen,
    editingDownload,
    setEditingDownload,
    deletingDownload,
    setDeletingDownload,
    isUploadingDownloadDoc,
    setIsUploadingDownloadDoc,
    downloadForm,
    setDownloadForm,
    handleCreateDownload,
    handleUpdateDownload,
    handleExecuteDeleteDownload,
    newsArticles,
    regularNewsArticles,
    isNewsModalOpen,
    setIsNewsModalOpen,
    editingNews,
    setEditingNews,
    deletingNews,
    setDeletingNews,
    newsForm,
    setNewsForm,
    handleCreateNews,
    handleUpdateNews,
    handleExecuteDeleteNews,
    eventsList,
    isEventModalOpen,
    setIsEventModalOpen,
    editingEvent,
    setEditingEvent,
    deletingEvent,
    setDeletingEvent,
    eventForm,
    setEventForm,
    handleCreateEvent,
    handleUpdateEvent,
    handleExecuteDeleteEvent,
    parentTestimonials,
    isTestimonialModalOpen,
    setIsTestimonialModalOpen,
    editingTestimonial,
    setEditingTestimonial,
    deletingTestimonial,
    setDeletingTestimonial,
    testimonialForm,
    setTestimonialForm,
    handleCreateTestimonial,
    handleUpdateTestimonial,
    handleToggleTestimonialPublish,
    handleMoveTestimonial,
    handleExecuteDeleteTestimonial,
  };

  if (authChecking) {
    return (
      <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-7 h-7 text-[#15803D] animate-spin" />
        <p className="text-sm font-semibold text-[#64748B]">অ্যাডমিন ও সুপারভাইজার সেশন যাচাই করা হচ্ছে...</p>
      </div>
    );
  }

  return (
    <AdminPortalContext.Provider value={value}>
      {children}
      <AdminCmsModals />
    </AdminPortalContext.Provider>
  );
}
