'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  FileText, 
  Download, 
  Mail, 
  Plus, 
  LogOut, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Eye, 
  Database,
  ExternalLink,
  Camera,
  GraduationCap,
  Sparkles,
  Check,
  Star,
  Clock,
  UserCheck,
  Users,
  Award,
  Phone,
  RefreshCw,
  FolderOpen,
  Filter,
  Search,
  Edit3,
  Smartphone,
  Upload,
  Image as ImageIcon,
  X,
  Newspaper,
  Calendar
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { broadcastTableUpdate, subscribeToTable } from '@/lib/supabase/realtime';
import { GALLERY_CATEGORIES, type GalleryMediaItem } from '@/components/GallerySection';
import type { TeacherItem } from '@/components/TeachersSection';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'teachers' | 'notices' | 'gallery' | 'admissions' | 'messages' | 'downloads' | 'news_events' | 'database'>('overview');
  const [loading, setLoading] = useState(false);

  // 1. Notices state
  const [notices, setNotices] = useState<any[]>([]);
  const [editingNotice, setEditingNotice] = useState<any | null>(null);
  const [deletingNotice, setDeletingNotice] = useState<any | null>(null);
  const [noticeSearch, setNoticeSearch] = useState('');
  const [noticeCategoryFilter, setNoticeCategoryFilter] = useState('all');

  // 2. Teachers state
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);

  // 3. Gallery Media state
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);

  // 4. Online Admissions state
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [viewingAdmission, setViewingAdmission] = useState<any | null>(null);
  const [deletingAdmission, setDeletingAdmission] = useState<any | null>(null);
  const [admissionSearch, setAdmissionSearch] = useState('');
  const [admissionStatusFilter, setAdmissionStatusFilter] = useState('all');

  // 5. Contact Inquiries state
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [viewingMessage, setViewingMessage] = useState<any | null>(null);
  const [deletingMessage, setDeletingMessage] = useState<any | null>(null);
  const [messageSearch, setMessageSearch] = useState('');
  const [messageStatusFilter, setMessageStatusFilter] = useState('all');

  // 6. Public Downloads & Syllabus state
  const [downloads, setDownloads] = useState<any[]>([]);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [editingDownload, setEditingDownload] = useState<any | null>(null);
  const [deletingDownload, setDeletingDownload] = useState<any | null>(null);
  const [downloadSearch, setDownloadSearch] = useState('');
  const [downloadCategoryFilter, setDownloadCategoryFilter] = useState('all');
  const [downloadForm, setDownloadForm] = useState({
    title_bn: '',
    title_en: '',
    category: 'syllabus' as 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general',
    file_url: '',
    file_size_bytes: 1024000,
    file_type: 'application/pdf',
  });

  // 7. News & Events state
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

  // Modals state
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [deletingGalleryItem, setDeletingGalleryItem] = useState<GalleryMediaItem | null>(null);
  const [editingGalleryItem, setEditingGalleryItem] = useState<GalleryMediaItem | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadPhotoTab, setUploadPhotoTab] = useState<'upload' | 'url'>('upload');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [photoForm, setPhotoForm] = useState({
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

  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title_bn: '',
    title_en: '',
    content_bn: '',
    content_en: '',
    category: 'academic' as 'academic' | 'exam' | 'admission' | 'administrative',
    is_pinned: false,
  });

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
    qualification_bn: '',
    qualification_en: '',
    photo_url: '',
    phone: '',
    email: '',
    display_order: 1,
    is_active: true
  });

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // fallback
    }
    router.push('/admin/login');
  };

  // Comprehensive fetcher from Supabase
  const loadAllDashboardData = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const [gRes, nRes, tRes, aRes, mRes, dRes, newsRes, evRes] = await Promise.all([
        (supabase.from('gallery_media') as any).select('*').order('uploaded_at', { ascending: false }),
        (supabase.from('notices') as any).select('*').order('published_at', { ascending: false }),
        (supabase.from('teachers') as any).select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
        (supabase.from('student_admissions') as any).select('*').order('submission_date', { ascending: false }),
        (supabase.from('contact_messages') as any).select('*').order('created_at', { ascending: false }),
        (supabase.from('public_downloads') as any).select('*').order('created_at', { ascending: false }),
        (supabase.from('news_articles') as any).select('*').order('published_at', { ascending: false }),
        (supabase.from('events') as any).select('*').order('start_date', { ascending: false }),
      ]);
      if (gRes.data) setGalleryItems(gRes.data);
      if (nRes.data) setNotices(nRes.data);
      if (tRes.data) setTeachers(tRes.data);
      if (aRes.data) setAdmissions(aRes.data);
      if (mRes.data) setInquiries(mRes.data);
      if (dRes.data) setDownloads(dRes.data);
      if (newsRes.data) setNewsArticles(newsRes.data);
      if (evRes.data) setEventsList(evRes.data);
    } catch (err) {
      console.warn('Dashboard data fetch note:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function initialFetch() {
      try {
        const [gRes, nRes, tRes, aRes, mRes, dRes, newsRes, evRes] = await Promise.all([
          (supabase.from('gallery_media') as any).select('*').order('uploaded_at', { ascending: false }),
          (supabase.from('notices') as any).select('*').order('published_at', { ascending: false }),
          (supabase.from('teachers') as any).select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
          (supabase.from('student_admissions') as any).select('*').order('submission_date', { ascending: false }),
          (supabase.from('contact_messages') as any).select('*').order('created_at', { ascending: false }),
          (supabase.from('public_downloads') as any).select('*').order('created_at', { ascending: false }),
          (supabase.from('news_articles') as any).select('*').order('published_at', { ascending: false }),
          (supabase.from('events') as any).select('*').order('start_date', { ascending: false }),
        ]);
        if (!active) return;
        if (gRes.data) setGalleryItems(gRes.data);
        if (nRes.data) setNotices(nRes.data);
        if (tRes.data) setTeachers(tRes.data);
        if (aRes.data) setAdmissions(aRes.data);
        if (mRes.data) setInquiries(mRes.data);
        if (dRes.data) setDownloads(dRes.data);
        if (newsRes.data) setNewsArticles(newsRes.data);
        if (evRes.data) setEventsList(evRes.data);
      } catch (err) {
        console.warn('Initial fetch note:', err);
      }
    }

    initialFetch();

    // Subscribe to live updates across all tables
    const unsubNotices = subscribeToTable('notices', () => loadAllDashboardData());
    const unsubGallery = subscribeToTable('gallery_media', () => loadAllDashboardData());
    const unsubTeachers = subscribeToTable('teachers', () => loadAllDashboardData());
    const unsubAdmissions = subscribeToTable('student_admissions', () => loadAllDashboardData());
    const unsubMessages = subscribeToTable('contact_messages', () => loadAllDashboardData());
    const unsubDownloads = subscribeToTable('public_downloads', () => loadAllDashboardData());
    const unsubNews = subscribeToTable('news_articles', () => loadAllDashboardData());
    const unsubEvents = subscribeToTable('events', () => loadAllDashboardData());

    return () => {
      active = false;
      unsubNotices();
      unsubGallery();
      unsubTeachers();
      unsubAdmissions();
      unsubMessages();
      unsubDownloads();
      unsubNews();
      unsubEvents();
    };
  }, []);

  // --- TEACHER CRUD HANDLERS ---
  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.name_bn || !teacherForm.designation_bn) return;

    const newTeacher = {
      name_bn: teacherForm.name_bn,
      name_en: teacherForm.name_en || teacherForm.name_bn,
      designation_bn: teacherForm.designation_bn,
      designation_en: teacherForm.designation_en || teacherForm.designation_bn,
      department: teacherForm.department,
      qualification_bn: teacherForm.qualification_bn || null,
      qualification_en: teacherForm.qualification_en || null,
      photo_url: teacherForm.photo_url || null,
      phone: teacherForm.phone || null,
      email: teacherForm.email || null,
      display_order: Number(teacherForm.display_order) || 0,
      is_active: teacherForm.is_active,
    };

    setIsTeacherModalOpen(false);

    try {
      const { data, error } = await (supabase.from('teachers') as any)
        .insert([newTeacher])
        .select();

      if (error) {
        console.error('Error inserting teacher:', error);
      } else {
        broadcastTableUpdate('teachers');
        loadAllDashboardData();
      }
    } catch (err) {
      console.error('Teacher create error:', err);
    }

    setTeacherForm({
      name_bn: '',
      name_en: '',
      designation_bn: '',
      designation_en: '',
      department: 'বিজ্ঞান (Science)',
      qualification_bn: '',
      qualification_en: '',
      photo_url: '',
      phone: '',
      email: '',
      display_order: teachers.length + 1,
      is_active: true
    });
  };

  const handleToggleTeacherActive = async (teacherId: string, currentActive: boolean) => {
    try {
      const nextActive = !currentActive;
      setTeachers(prev => prev.map(t => t.id === teacherId ? { ...t, is_active: nextActive } : t));
      const { error } = await (supabase.from('teachers') as any)
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', teacherId);
      if (error) {
        console.error('Toggle active error:', error);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('teachers');
        showToast(nextActive ? '✓ শিক্ষক সক্রিয় করা হয়েছে' : '✓ শিক্ষক নিষ্ক্রিয় করা হয়েছে');
      }
    } catch (err) {
      console.error('Toggle active error:', err);
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteTeacher = async (teacherId: string) => {
    setTeachers(prev => prev.filter(t => t.id !== teacherId));
    setDeletingTeacher(null);
    try {
      const { error } = await (supabase.from('teachers') as any).delete().eq('id', teacherId);
      if (error) {
        console.error('Teacher delete error:', error);
        showToast('মুছে ফেলতে সমস্যা হয়েছে: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('teachers');
        showToast('✓ শিক্ষকের প্রোফাইল সফলভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err) {
      console.error('Teacher delete error:', err);
      loadAllDashboardData();
    }
  };

  const handleToggleTeacherPublish = async (teacherId: string, currentPublished: boolean) => {
    try {
      const nextPublished = !currentPublished;
      setTeachers(prev => prev.map(t => t.id === teacherId ? { ...t, is_published: nextPublished } : t));
      const { error } = await (supabase.from('teachers') as any)
        .update({ is_published: nextPublished, updated_at: new Date().toISOString() })
        .eq('id', teacherId);
      if (error) {
        console.error('Toggle publish error:', error);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('teachers');
        showToast(nextPublished ? '✓ শিক্ষকের প্রোফাইল প্রকাশিত হয়েছে' : '✓ শিক্ষকের প্রোফাইল অপ্রকাশিত করা হয়েছে');
      }
    } catch (err) {
      console.error('Toggle publish error:', err);
      loadAllDashboardData();
    }
  };

  const handleTeacherPhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEditing = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingTeacherPhoto(true);
    try {
      if (file.size > 5 * 1024 * 1024) {
        showToast('ছবির ফাইল সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।');
        setIsUploadingTeacherPhoto(false);
        return;
      }

      const ext = file.name.split('.').pop() || 'jpg';
      const safeFileName = `teacher_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('gallery')
        .upload(safeFileName, file, { upsert: true, cacheControl: '3600' });

      if (uploadErr) {
        console.warn('Storage upload note:', uploadErr);
        const reader = new FileReader();
        reader.onload = (re) => {
          const result = re.target?.result as string;
          if (isEditing) {
            setEditingTeacher(prev => prev ? { ...prev, photo_url: result } : null);
          } else {
            setTeacherForm(prev => ({ ...prev, photo_url: result }));
          }
          setIsUploadingTeacherPhoto(false);
          showToast('✓ শিক্ষকের ছবি যুক্ত করা হয়েছে');
        };
        reader.readAsDataURL(file);
        return;
      }

      const { data: urlData } = supabase.storage.from('gallery').getPublicUrl(safeFileName);
      if (isEditing) {
        setEditingTeacher(prev => prev ? { ...prev, photo_url: urlData.publicUrl } : null);
      } else {
        setTeacherForm(prev => ({ ...prev, photo_url: urlData.publicUrl }));
      }
      showToast('✓ ছবি সফলভাবে স্টোরেজে আপলোড হয়েছে');
    } catch (err) {
      console.error('Teacher photo upload error:', err);
      showToast('ছবি আপলোডে সমস্যা হয়েছে।');
    } finally {
      setIsUploadingTeacherPhoto(false);
    }
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    try {
      const updatedTeacher = {
        ...editingTeacher,
        qualification_bn: editingTeacher.qualification_bn || null,
        photo_url: editingTeacher.photo_url || null,
        phone: editingTeacher.phone || null,
        mobile_number: editingTeacher.mobile_number || editingTeacher.phone || null,
        display_order: Number(editingTeacher.display_order) || 0,
        is_active: editingTeacher.is_active,
        is_published: editingTeacher.is_published ?? true,
        updated_at: new Date().toISOString()
      };

      setTeachers(prev => prev.map(t => t.id === editingTeacher.id ? updatedTeacher : t));
      setEditingTeacher(null);

      const { error } = await (supabase.from('teachers') as any)
        .update({
          name_bn: updatedTeacher.name_bn,
          name_en: updatedTeacher.name_en,
          designation_bn: updatedTeacher.designation_bn,
          designation_en: updatedTeacher.designation_en,
          department: updatedTeacher.department,
          qualification_bn: updatedTeacher.qualification_bn,
          photo_url: updatedTeacher.photo_url,
          phone: updatedTeacher.phone,
          mobile_number: updatedTeacher.mobile_number,
          display_order: updatedTeacher.display_order,
          is_active: updatedTeacher.is_active,
          is_published: updatedTeacher.is_published,
          updated_at: updatedTeacher.updated_at
        })
        .eq('id', updatedTeacher.id);

      if (error) {
        console.error('Teacher update error:', error);
        showToast('তথ্য সংরক্ষণে সমস্যা হয়েছে: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('teachers');
        showToast('✓ শিক্ষকের তথ্য সফলভাবে আপডেট করা হয়েছে!');
      }
    } catch (err) {
      console.error('Teacher update error:', err);
      loadAllDashboardData();
    }
  };

  const adminFilteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const matchSearch =
        teacherSearch.trim() === '' ||
        t.name_bn.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        t.name_en.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        (t.serial_number && t.serial_number.toString().includes(teacherSearch.trim())) ||
        (t.phone && t.phone.includes(teacherSearch.trim())) ||
        (t.mobile_number && t.mobile_number.includes(teacherSearch.trim()));

      const isHead = t.designation_bn.includes('প্রধান শিক্ষক') && !t.designation_bn.includes('সহকারী');
      if (teacherDesignationFilter === 'head') return matchSearch && isHead;
      if (teacherDesignationFilter === 'assistant') return matchSearch && !isHead;
      return matchSearch;
    });
  }, [teachers, teacherSearch, teacherDesignationFilter]);

  // --- NOTICE CRUD HANDLERS & FILTERS ---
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

    const newNotice = {
      title_bn: noticeForm.title_bn,
      title_en: noticeForm.title_en || noticeForm.title_bn,
      content_bn: noticeForm.content_bn,
      content_en: noticeForm.content_en || noticeForm.content_bn,
      category: noticeForm.category,
      is_pinned: noticeForm.is_pinned,
      published_at: new Date().toISOString(),
      status: 'published'
    };

    setIsNoticeModalOpen(false);

    try {
      const { error } = await (supabase.from('notices') as any).insert([newNotice]);
      if (error) {
        showToast('বিজ্ঞপ্তি প্রকাশে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ নতুন বিজ্ঞপ্তি সফলভাবে প্রকাশিত হয়েছে!');
        broadcastTableUpdate('notices');
        loadAllDashboardData();
      }
    } catch (err: any) {
      console.error('Notice insert error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'বিজ্ঞপ্তি সংরক্ষণ করা যায়নি'));
    }

    setNoticeForm({
      title_bn: '',
      title_en: '',
      content_bn: '',
      content_en: '',
      category: 'academic',
      is_pinned: false,
    });
  };

  const handleUpdateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNotice || !editingNotice.title_bn) return;

    try {
      const { error } = await (supabase.from('notices') as any)
        .update({
          title_bn: editingNotice.title_bn,
          title_en: editingNotice.title_en || editingNotice.title_bn,
          content_bn: editingNotice.content_bn,
          content_en: editingNotice.content_en || editingNotice.content_bn,
          category: editingNotice.category,
          is_pinned: editingNotice.is_pinned,
          status: editingNotice.status || 'published',
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingNotice.id);

      if (error) {
        showToast('বিজ্ঞপ্তি আপডেটে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ বিজ্ঞপ্তির তথ্য সফলভাবে আপডেট করা হয়েছে!');
        setEditingNotice(null);
        broadcastTableUpdate('notices');
        loadAllDashboardData();
      }
    } catch (err: any) {
      console.error('Notice update error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'বিজ্ঞপ্তি আপডেট ব্যর্থ হয়েছে'));
    }
  };

  const handleToggleNoticePin = async (noticeId: string, currentPinned: boolean) => {
    const nextPinned = !currentPinned;
    setNotices(prev => prev.map(n => n.id === noticeId ? { ...n, is_pinned: nextPinned } : n));
    try {
      const { error } = await (supabase.from('notices') as any)
        .update({ is_pinned: nextPinned, updated_at: new Date().toISOString() })
        .eq('id', noticeId);
      if (error) {
        showToast('পিন স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('notices');
        showToast(nextPinned ? '✓ বিজ্ঞপ্তি শীর্ষে পিন করা হয়েছে' : '✓ বিজ্ঞপ্তি আনপিন করা হয়েছে');
      }
    } catch (err: any) {
      console.error('Toggle notice pin error:', err);
      loadAllDashboardData();
    }
  };

  const handleToggleNoticePublish = async (noticeId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
    setNotices(prev => prev.map(n => n.id === noticeId ? { ...n, status: nextStatus } : n));
    try {
      const { error } = await (supabase.from('notices') as any)
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', noticeId);
      if (error) {
        showToast('স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('notices');
        showToast(nextStatus === 'published' ? '✓ বিজ্ঞপ্তি প্রকাশিত হয়েছে' : '✓ বিজ্ঞপ্তি অপ্রকাশিত (Draft) করা হয়েছে');
      }
    } catch (err: any) {
      console.error('Toggle notice status error:', err);
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteNotice = async (noticeId: string) => {
    setNotices(prev => prev.filter(n => n.id !== noticeId));
    setDeletingNotice(null);
    try {
      const { error } = await (supabase.from('notices') as any).delete().eq('id', noticeId);
      if (error) {
        showToast('বিজ্ঞপ্তি মুছে ফেলতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('notices');
        showToast('✓ বিজ্ঞপ্তি স্থায়ীভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      console.error('Notice delete error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'বিজ্ঞপ্তি মুছে ফেলা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- GALLERY CRUD HANDLERS ---
  const handleTogglePublish = async (imageId: string) => {
    const targetItem = galleryItems.find(i => i.image_id === imageId);
    if (!targetItem) return;
    const nextPublished = !targetItem.is_published;

    // 1. Optimistic UI update
    setGalleryItems(prev =>
      prev.map(i => (i.image_id === imageId ? { ...i, is_published: nextPublished } : i))
    );

    try {
      const { error } = await (supabase.from('gallery_media') as any)
        .update({ is_published: nextPublished, updated_at: new Date().toISOString() })
        .eq('image_id', imageId);

      if (error) {
        console.error('Gallery publish update error:', error);
        showToast('স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('gallery_media');
        showToast(nextPublished ? '✓ ছবিটি ওয়েবসাইটে প্রকাশিত হয়েছে' : '✓ ছবিটি অপ্রকাশিত করা হয়েছে');
      }
    } catch (err: any) {
      console.error('Gallery publish update error:', err);
      loadAllDashboardData();
    }
  };

  const handleSetHeroImage = async (imageId: string) => {
    // 1. Optimistic UI update
    setGalleryItems(prev =>
      prev.map(i => ({
        ...i,
        is_hero: i.image_id === imageId,
        is_published: i.image_id === imageId ? true : i.is_published,
      }))
    );

    try {
      // Unset previous hero
      await (supabase.from('gallery_media') as any)
        .update({ is_hero: false })
        .neq('image_id', imageId);

      // Set new hero & published
      const { error } = await (supabase.from('gallery_media') as any)
        .update({ is_hero: true, is_published: true, updated_at: new Date().toISOString() })
        .eq('image_id', imageId);

      if (error) {
        console.error('Hero update error:', error);
        showToast('হিরো ইমেজ পরিবর্তনে ত্রুটি');
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('gallery_media');
        showToast('✓ ছবিটি প্রধান হোমপেজ হিরো ব্যানার হিসেবে সক্রিয় করা হয়েছে!');
      }
    } catch (err: any) {
      console.error('Hero update error:', err);
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteGalleryItem = async (imageId: string) => {
    // 1. Optimistic UI update
    setGalleryItems(prev => prev.filter(i => i.image_id !== imageId));
    setDeletingGalleryItem(null);

    try {
      const { error } = await (supabase.from('gallery_media') as any)
        .delete()
        .eq('image_id', imageId);

      if (error) {
        console.error('Gallery delete error:', error);
        showToast('ছবি মুছে ফেলতে সমস্যা হয়েছে: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('gallery_media');
        showToast('✓ ছবিটি গ্যালারি থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      console.error('Gallery delete error:', err);
      loadAllDashboardData();
    }
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      if (file.size > 10 * 1024 * 1024) {
        showToast('ছবির ফাইল সাইজ সর্বোচ্চ ১০ মেগাবাইট হতে পারবে।');
        setIsUploadingPhoto(false);
        return;
      }

      const ext = file.name.split('.').pop() || 'jpg';
      const safeFileName = `gallery_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('gallery')
        .upload(safeFileName, file, { upsert: true, cacheControl: '3600' });

      if (uploadErr) {
        console.warn('Supabase storage upload note:', uploadErr);
        // Fallback to FileReader DataURL for local preview & persistence
        const reader = new FileReader();
        reader.onload = (re) => {
          const result = re.target?.result as string;
          setPhotoForm(prev => ({ ...prev, storage_path: result }));
          setIsUploadingPhoto(false);
          showToast('✓ ছবি সিলেক্ট ও প্রসেস করা হয়েছে');
        };
        reader.readAsDataURL(file);
        return;
      }

      const { data: urlData } = supabase.storage.from('gallery').getPublicUrl(safeFileName);
      setPhotoForm(prev => ({ ...prev, storage_path: urlData.publicUrl }));
      showToast('✓ ছবি সফলভাবে স্টোরেজে আপলোড হয়েছে');
    } catch (err: any) {
      console.error('File upload error:', err);
      showToast('ছবি আপলোডে সমস্যা হয়েছে।');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoForm.title_bn || !photoForm.storage_path) {
      showToast('দয়া করে ছবির শিরোনাম ও ছবি নির্বাচন করুন');
      return;
    }

    const newImageId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;

    const newPhotoItem: any = {
      ...(newImageId ? { image_id: newImageId } : {}),
      title_bn: photoForm.title_bn,
      title_en: photoForm.title_en || photoForm.title_bn,
      description_bn: photoForm.description_bn || '',
      description_en: photoForm.description_en || photoForm.description_bn || '',
      category: photoForm.category || 'School Campus',
      storage_path: photoForm.storage_path,
      source_url: photoForm.source_url || '',
      copyright_owner: photoForm.copyright_owner || 'Madanpur Rahmania High School',
      attribution: photoForm.attribution || 'Verified Campus Photograph',
      rights_status: photoForm.rights_status || 'owned_by_school',
      consent_status: photoForm.consent_status || 'no_identifiable_minors',
      approval_status: 'approved',
      is_published: photoForm.is_published,
      is_hero: photoForm.is_hero,
      uploaded_at: new Date().toISOString()
    };

    setIsPhotoModalOpen(false);

    try {
      if (newPhotoItem.is_hero) {
        await (supabase.from('gallery_media') as any)
          .update({ is_hero: false })
          .neq('image_id', '00000000-0000-0000-0000-000000000000');
      }

      const { data, error } = await (supabase.from('gallery_media') as any)
        .insert([newPhotoItem])
        .select();

      if (error) {
        console.error('Supabase photo insert error:', error);
        showToast('ছবি সংরক্ষণে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        const inserted = data?.[0] || newPhotoItem;
        setGalleryItems(prev => [inserted, ...prev]);
        broadcastTableUpdate('gallery_media');
        showToast('✓ নতুন ছবি সফলভাবে গ্যালারিতে প্রকাশিত হয়েছে!');
        // Reset form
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
      }
    } catch (err: any) {
      console.error('Supabase photo insert error:', err);
      showToast('ছবি সংরক্ষণে সমস্যা হয়েছে');
      loadAllDashboardData();
    }
  };

  const handleUpdatePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGalleryItem) return;

    try {
      if (editingGalleryItem.is_hero) {
        await (supabase.from('gallery_media') as any)
          .update({ is_hero: false })
          .neq('image_id', editingGalleryItem.image_id);
      }

      const { error } = await (supabase.from('gallery_media') as any)
        .update({
          title_bn: editingGalleryItem.title_bn,
          title_en: editingGalleryItem.title_en,
          category: editingGalleryItem.category,
          description_bn: editingGalleryItem.description_bn,
          description_en: editingGalleryItem.description_en,
          storage_path: editingGalleryItem.storage_path,
          is_hero: editingGalleryItem.is_hero,
          is_published: editingGalleryItem.is_published,
          updated_at: new Date().toISOString()
        })
        .eq('image_id', editingGalleryItem.image_id);

      if (error) {
        console.error('Update photo error:', error);
        showToast('আপডেট করতে সমস্যা হয়েছে: ' + error.message);
      } else {
        setGalleryItems(prev =>
          prev.map(i => (i.image_id === editingGalleryItem.image_id ? editingGalleryItem : (editingGalleryItem.is_hero ? { ...i, is_hero: false } : i)))
        );
        broadcastTableUpdate('gallery_media');
        showToast('✓ ছবির তথ্য সফলভাবে আপডেট করা হয়েছে!');
        setEditingGalleryItem(null);
      }
    } catch (err: any) {
      console.error('Update photo error:', err);
      showToast('আপডেটে সমস্যা হয়েছে');
    }
  };

  // --- ADMISSIONS CRUD HANDLERS & FILTERS ---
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

  const handleUpdateAdmissionStatus = async (appId: string, nextStatus: string, reviewNotes?: string) => {
    setAdmissions(prev =>
      prev.map(a =>
        a.id === appId
          ? { ...a, status: nextStatus, ...(reviewNotes !== undefined ? { review_notes: reviewNotes } : {}) }
          : a
      )
    );
    try {
      const updateData: any = { status: nextStatus };
      if (reviewNotes !== undefined) updateData.review_notes = reviewNotes;

      const { error } = await (supabase.from('student_admissions') as any)
        .update(updateData)
        .eq('id', appId);

      if (error) {
        console.error('Admission status update error:', error);
        showToast('স্ট্যাটাস সংরক্ষণে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('student_admissions');
        showToast('✓ ভর্তি আবেদনের স্ট্যাটাস আপডেট হয়েছে (' + nextStatus + ')');
        if (viewingAdmission && viewingAdmission.id === appId) {
          setViewingAdmission((prev: any) => (prev ? { ...prev, ...updateData } : null));
        }
      }
    } catch (err: any) {
      console.error('Admission status update error:', err);
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteAdmission = async (appId: string) => {
    setAdmissions(prev => prev.filter(a => a.id !== appId));
    setDeletingAdmission(null);
    if (viewingAdmission && viewingAdmission.id === appId) {
      setViewingAdmission(null);
    }
    try {
      const { error } = await (supabase.from('student_admissions') as any).delete().eq('id', appId);
      if (error) {
        showToast('ভর্তি আবেদন মুছতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('student_admissions');
        showToast('✓ ভর্তি আবেদন স্থায়ীভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      console.error('Admission delete error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'আবেদন মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- MESSAGES CRUD HANDLERS & FILTERS ---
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
    setInquiries(prev => prev.map(m => (m.id === msgId ? { ...m, status: nextStatus } : m)));
    try {
      const { error } = await (supabase.from('contact_messages') as any)
        .update({ status: nextStatus })
        .eq('id', msgId);
      if (error) {
        showToast('বার্তা স্ট্যাটাস পরিবর্তনে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('contact_messages');
        showToast(nextStatus === 'read' ? '✓ বার্তা পঠিত (Read) হিসেবে চিহ্নিত হয়েছে' : '✓ বার্তা অপঠিত (Unread) চিহ্নিত হয়েছে');
        if (viewingMessage && viewingMessage.id === msgId) {
          setViewingMessage((prev: any) => (prev ? { ...prev, status: nextStatus } : null));
        }
      }
    } catch (err: any) {
      console.error('Message status update error:', err);
      loadAllDashboardData();
    }
  };

  const handleExecuteDeleteMessage = async (msgId: string) => {
    setInquiries(prev => prev.filter(m => m.id !== msgId));
    setDeletingMessage(null);
    if (viewingMessage && viewingMessage.id === msgId) {
      setViewingMessage(null);
    }
    try {
      const { error } = await (supabase.from('contact_messages') as any).delete().eq('id', msgId);
      if (error) {
        showToast('বার্তা মুছতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('contact_messages');
        showToast('✓ বার্তা সফলভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      console.error('Message delete error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'বার্তা মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- DOWNLOADS CRUD HANDLERS & FILTERS ---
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
      download_count: 0
    };

    setIsDownloadModalOpen(false);

    try {
      const { error } = await (supabase.from('public_downloads') as any).insert([newDownload]);
      if (error) {
        showToast('ডাউনলোড সংযোজনে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ শিক্ষামূলক ফাইল সফলভাবে যুক্ত করা হয়েছে!');
        broadcastTableUpdate('public_downloads');
        loadAllDashboardData();
      }
    } catch (err: any) {
      console.error('Download insert error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'ফাইল সংরক্ষণ ব্যর্থ হয়েছে'));
    }

    setDownloadForm({
      title_bn: '',
      title_en: '',
      category: 'syllabus',
      file_url: '',
      file_size_bytes: 1024000,
      file_type: 'application/pdf'
    });
  };

  const handleUpdateDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDownload || !editingDownload.title_bn) return;

    try {
      const { error } = await (supabase.from('public_downloads') as any)
        .update({
          title_bn: editingDownload.title_bn,
          title_en: editingDownload.title_en || editingDownload.title_bn,
          category: editingDownload.category,
          file_url: editingDownload.file_url,
          file_size_bytes: Number(editingDownload.file_size_bytes) || 1024000,
          file_type: editingDownload.file_type || 'application/pdf',
          updated_at: new Date().toISOString()
        })
        .eq('id', editingDownload.id);

      if (error) {
        showToast('ডাউনলোড আপডেটে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ ফাইলের তথ্য সফলভাবে আপডেট করা হয়েছে!');
        setEditingDownload(null);
        broadcastTableUpdate('public_downloads');
        loadAllDashboardData();
      }
    } catch (err: any) {
      console.error('Download update error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'আপডেট ব্যর্থ হয়েছে'));
    }
  };

  const handleExecuteDeleteDownload = async (downloadId: string) => {
    setDownloads(prev => prev.filter(d => d.id !== downloadId));
    setDeletingDownload(null);
    try {
      const { error } = await (supabase.from('public_downloads') as any).delete().eq('id', downloadId);
      if (error) {
        showToast('ডাউনলোড ফাইল মুছতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('public_downloads');
        showToast('✓ শিক্ষামূলক ফাইল সফলভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      console.error('Download delete error:', err);
      showToast('ত্রুটি: ' + (err?.message || 'ফাইল মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- NEWS ARTICLES CRUD HANDLERS ---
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
      published_at: new Date().toISOString()
    };
    setIsNewsModalOpen(false);
    try {
      const { error } = await (supabase.from('news_articles') as any).insert([newArticle]);
      if (error) {
        showToast('সংবাদ প্রকাশে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ নতুন সংবাদ সফলভাবে প্রকাশিত হয়েছে!');
        broadcastTableUpdate('news_articles');
        loadAllDashboardData();
      }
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
      status: 'published'
    });
  };

  const handleUpdateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews || !editingNews.title_bn) return;
    try {
      const { error } = await (supabase.from('news_articles') as any)
        .update({
          title_bn: editingNews.title_bn,
          title_en: editingNews.title_en,
          summary_bn: editingNews.summary_bn,
          summary_en: editingNews.summary_en,
          content_bn: editingNews.content_bn,
          content_en: editingNews.content_en,
          cover_image_url: editingNews.cover_image_url || null,
          status: editingNews.status || 'published'
        })
        .eq('id', editingNews.id);
      if (error) {
        showToast('সংবাদ আপডেটে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ সংবাদের তথ্য আপডেট করা হয়েছে!');
        setEditingNews(null);
        broadcastTableUpdate('news_articles');
        loadAllDashboardData();
      }
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'সংবাদ আপডেট ব্যর্থ'));
    }
  };

  const handleExecuteDeleteNews = async (id: string) => {
    setNewsArticles(prev => prev.filter(n => n.id !== id));
    setDeletingNews(null);
    try {
      const { error } = await (supabase.from('news_articles') as any).delete().eq('id', id);
      if (error) {
        showToast('সংবাদ মুছতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('news_articles');
        showToast('✓ সংবাদ স্থায়ীভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'সংবাদ মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  // --- EVENTS CRUD HANDLERS ---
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
      status: eventForm.status || 'scheduled'
    };
    setIsEventModalOpen(false);
    try {
      const { error } = await (supabase.from('events') as any).insert([newEvent]);
      if (error) {
        showToast('ইভেন্ট তৈরিতে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ নতুন ইভেন্ট সফলভাবে তালিকাভুক্ত হয়েছে!');
        broadcastTableUpdate('events');
        loadAllDashboardData();
      }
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
      status: 'scheduled'
    });
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editingEvent.title_bn) return;
    try {
      const { error } = await (supabase.from('events') as any)
        .update({
          title_bn: editingEvent.title_bn,
          title_en: editingEvent.title_en,
          description_bn: editingEvent.description_bn || null,
          description_en: editingEvent.description_en || null,
          start_date: editingEvent.start_date,
          end_date: editingEvent.end_date || null,
          location: editingEvent.location || 'বিদ্যালয় প্রাঙ্গণ',
          status: editingEvent.status || 'scheduled'
        })
        .eq('id', editingEvent.id);
      if (error) {
        showToast('ইভেন্ট আপডেটে ত্রুটি: ' + error.message);
      } else {
        showToast('✓ ইভেন্টের তথ্য আপডেট করা হয়েছে!');
        setEditingEvent(null);
        broadcastTableUpdate('events');
        loadAllDashboardData();
      }
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ইভেন্ট আপডেট ব্যর্থ'));
    }
  };

  const handleExecuteDeleteEvent = async (id: string) => {
    setEventsList(prev => prev.filter(e => e.id !== id));
    setDeletingEvent(null);
    try {
      const { error } = await (supabase.from('events') as any).delete().eq('id', id);
      if (error) {
        showToast('ইভেন্ট মুছতে ত্রুটি: ' + error.message);
        loadAllDashboardData();
      } else {
        broadcastTableUpdate('events');
        showToast('✓ ইভেন্ট সফলভাবে মুছে ফেলা হয়েছে');
      }
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'ইভেন্ট মোছা যায়নি'));
      loadAllDashboardData();
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      
      {/* Admin Navbar */}
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9">
              <Image
                src="/assets/images/madanpur_school_crest_clean.png"
                alt="Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain filter drop-shadow"
              />
            </div>
            <div>
              <div className="font-bold text-sm text-white flex items-center gap-2">
                <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয়</span>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800/60 px-1.5 py-0.2 rounded">
                  EIIN 112380
                </span>
              </div>
              <div className="text-[11px] text-slate-400">সেন্ট্রালাইজড স্কুল ম্যানেজমেন্ট ও অ্যাডমিন CMS</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => loadAllDashboardData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors border border-slate-700"
              title="তথ্য রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-850 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-750 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>ওয়েবসাইট দেখুন</span>
            </Link>

            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4 mb-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'overview'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            সারসংক্ষেপ (Overview)
          </button>
          <button
            onClick={() => setActiveTab('teachers')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'teachers'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>শিক্ষক ও কর্মকর্তা ({teachers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('notices')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'notices'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>বিজ্ঞপ্তি ব্যবস্থাপনা ({notices.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('gallery')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'gallery'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>ফটো গ্যালারি ও হিরো ব্যানার ({galleryItems.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('admissions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'admissions'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>ভর্তি আবেদনসমূহ ({admissions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'messages'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>অভিভাবক বার্তা ({inquiries.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('downloads')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'downloads'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>ডাউনলোড ও সিলেবাস ({downloads.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('news_events')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'news_events'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>সংবাদ ও ইভেন্টস ({newsArticles.length + eventsList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('database')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'database'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>ডাটাবেজ ও নিরাপত্তা (Supabase)</span>
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">শিক্ষক ও কর্মকর্তা</span>
                  <Users className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{teachers.length} জন</div>
                <div className="text-xs text-slate-400 mt-1">সক্রিয় প্রোফাইল: {teachers.filter(t => t.is_active).length} জন</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">অনুমোদিত ফটো মিডিয়া</span>
                  <Camera className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{galleryItems.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">হিরো ব্যানার সক্রিয়: {galleryItems.filter(i => i.is_hero).length ? 'হ্যাঁ' : 'না'}</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">ভর্তি আবেদন দাখিল</span>
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{admissions.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">অনলাইন পোর্টাল থেকে সংগৃহীত</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">সক্রিয় বিজ্ঞপ্তি</span>
                  <FileText className="w-5 h-5 text-sky-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{notices.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">পিন করা নোটিশ: {notices.filter(n => n.is_pinned).length} টি</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">প্রাপ্ত বার্তা</span>
                  <Mail className="w-5 h-5 text-purple-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{inquiries.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">অপঠিত: {inquiries.filter(m => m.status === 'unread').length} টি</div>
              </div>
            </div>

            {/* Quick Hero Banner Notice */}
            <div className="bg-gradient-to-r from-[#0F2C59] to-[#163a75] rounded-2xl p-6 border border-sky-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span>হোমপেজ হিরো ব্যানার ও ফটো পরিবর্তন</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  গ্যালারির অনুমোদিত ছবি থেকে যেকোনো একটিকে সরাসরি ওয়েবসাইটের প্রধান পূর্ণ-প্রস্থের হিরো ব্যানার হিসেবে নির্ধারণ করা যাবে।
                </p>
              </div>
              <button
                onClick={() => setActiveTab('gallery')}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors shadow-lg flex-shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>গ্যালারি ও হিরো ম্যানেজার</span>
              </button>
            </div>

            {/* Quick Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-3">
                    <Users className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-white">শিক্ষক ও কর্মকর্তা যুক্ত করুন</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    শিক্ষক পরিষদের সম্মানিত সদস্য, বিষয়ভিত্তিক শিক্ষক ও প্রশাসনিক কর্মকর্তাদের প্রোফাইল তৈরি করুন।
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('teachers');
                    setIsTeacherModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন শিক্ষক যোগ করুন</span>
                </button>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center mb-3">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-white">নতুন বিজ্ঞপ্তি প্রকাশ</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    পরীক্ষা, ভর্তি, ছুটি বা প্রশাসনিক কোনো জরুরি নোটিশ তাৎক্ষণিকভাবে হোমপেজ ও নোটিশ বোর্ডে প্রকাশ করুন।
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('notices');
                    setIsNoticeModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
                >
                  <Plus className="w-4 h-4" />
                  <span>বিজ্ঞপ্তি লিখুন</span>
                </button>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                    <Camera className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-white">ক্যাম্পাস ফটো আপলোড</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    বিদ্যালয়ের নতুন ভবনের ছবি, বিজ্ঞানাগার, মাঠ বা পুরস্কার বিতরণী অনুষ্ঠানের চিত্র আপলোড করুন।
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('gallery');
                    setIsPhotoModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
                >
                  <Plus className="w-4 h-4" />
                  <span>ছবি আপলোড করুন</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Teachers & Staff Management */}
        {activeTab === 'teachers' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-400" />
                  <span>শিক্ষক পরিষদ ও কর্মকর্তা ব্যবস্থাপনা (মোট {teachers.length} জন)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  এখানে সংরক্ষিত তথ্যাদি সরাসরি মূল ওয়েবসাইটের শিক্ষক পাতায় ও হোমপেজে রিয়েল-টাইমে প্রদর্শিত হয়।
                </p>
              </div>

              <button
                onClick={() => setIsTeacherModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন শিক্ষক প্রোফাইল যোগ করুন</span>
              </button>
            </div>

            {/* Admin Search & Filters */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="নাম, মোবাইল বা ক্রমিক দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-slate-400 flex items-center gap-1 font-semibold">
                  <Filter className="w-3.5 h-3.5" />
                  <span>ফিল্টার:</span>
                </span>
                <button
                  onClick={() => setTeacherDesignationFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teacherDesignationFilter === 'all'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-650'
                  }`}
                >
                  সকল ({teachers.length})
                </button>
                <button
                  onClick={() => setTeacherDesignationFilter('head')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teacherDesignationFilter === 'head'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-650'
                  }`}
                >
                  প্রধান শিক্ষক (১)
                </button>
                <button
                  onClick={() => setTeacherDesignationFilter('assistant')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teacherDesignationFilter === 'assistant'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-650'
                  }`}
                >
                  সহকারী শিক্ষক ({teachers.filter(t => t.designation_bn.includes('সহকারী')).length})
                </button>
              </div>
            </div>

            {adminFilteredTeachers.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
                <Users className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">অনুসন্ধান অনুযায়ী কোনো শিক্ষক পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  অন্য কোনো নাম বা ক্রমিক দিয়ে অনুসন্ধান করুন অথবা ফিল্টার পরিবর্তন করুন।
                </p>
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="px-4 py-3 text-center">ক্রমিক</th>
                      <th className="px-6 py-3">শিক্ষকের নাম</th>
                      <th className="px-6 py-3">পদবি</th>
                      <th className="px-6 py-3">মোবাইল নম্বর (অ্যাডমিন)</th>
                      <th className="px-4 py-3 text-center">অর্ডার</th>
                      <th className="px-6 py-3">স্ট্যাটাস</th>
                      <th className="px-6 py-3 text-right">কার্যক্রম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {adminFilteredTeachers.map((teacher) => (
                      <tr key={teacher.id} className="hover:bg-slate-750">
                        <td className="px-4 py-4 text-center font-mono font-bold text-slate-400">
                          #{teacher.serial_number ? (teacher.serial_number < 10 ? `0${teacher.serial_number}` : teacher.serial_number) : '—'}
                        </td>
                        <td className="px-6 py-4 font-semibold text-white">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden flex-shrink-0 border border-slate-600">
                              {teacher.photo_url ? (
                                <Image
                                  src={teacher.photo_url}
                                  alt={teacher.name_bn}
                                  width={36}
                                  height={36}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <GraduationCap className="w-4 h-4 text-sky-400" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-100">{teacher.name_bn}</span>
                                {teacher.needs_verification && (
                                  <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-800 px-1 rounded">যাচাইকৃত</span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">{teacher.name_en}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-bold text-sky-300">
                          <span className={`px-2.5 py-1 rounded-md text-[11px] ${
                            teacher.designation_bn.includes('প্রধান শিক্ষক') && !teacher.designation_bn.includes('সহকারী')
                              ? 'bg-amber-950/80 text-amber-300 border border-amber-800'
                              : 'bg-slate-700 text-slate-200'
                          }`}>
                            {teacher.designation_bn}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-amber-300">
                          <div className="flex items-center gap-1.5">
                            <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                            <span>{teacher.mobile_number || teacher.phone || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center font-mono text-slate-400">
                          {teacher.display_order}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleToggleTeacherActive(teacher.id, teacher.is_active)}
                              className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                                teacher.is_active
                                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                                  : 'bg-slate-700 text-slate-400'
                              }`}
                              title="সক্রিয়/নিষ্ক্রিয় টগল"
                            >
                              {teacher.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                            </button>
                            <button
                              onClick={() => handleToggleTeacherPublish(teacher.id, teacher.is_published ?? true)}
                              className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                                (teacher.is_published ?? true)
                                  ? 'bg-sky-950/80 text-sky-300 border border-sky-800'
                                  : 'bg-slate-700 text-slate-400'
                              }`}
                              title="প্রকাশিত/অপ্রকাশিত টগল"
                            >
                              {(teacher.is_published ?? true) ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setEditingTeacher(teacher)}
                              className="p-1.5 text-sky-300 hover:bg-sky-950/60 rounded-md transition-colors"
                              title="তথ্য সম্পাদনা করুন"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingTeacher(teacher)}
                              className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Notices Manager */}
        {activeTab === 'notices' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-amber-400" />
                  <span>সকল প্রজ্ঞাপন ও দাপ্তরিক সার্কুলার</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">ওয়েবসাইটের নোটিশ বোর্ড ও টিকার কনটেন্ট নিয়ন্ত্রণ করুন</p>
              </div>
              <button
                onClick={() => setIsNoticeModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন বিজ্ঞপ্তি প্রকাশ করুন</span>
              </button>
            </div>

            {/* Notice Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={noticeSearch}
                  onChange={(e) => setNoticeSearch(e.target.value)}
                  placeholder="বিজ্ঞপ্তির শিরোনাম বা বিবরণ দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={noticeCategoryFilter}
                  onChange={(e) => setNoticeCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">সকল বিভাগ (All Categories)</option>
                  <option value="academic">একাডেমিক (Academic)</option>
                  <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                  <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                  <option value="administrative">প্রশাসনিক (Administrative)</option>
                </select>
              </div>
            </div>

            {adminFilteredNotices.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
                <FileText className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">কোনো বিজ্ঞপ্তি পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-400 mt-1">অনুসন্ধানের শর্ত পরিবর্তন করুন অথবা নতুন বিজ্ঞপ্তি তৈরি করুন।</p>
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="px-6 py-3">বিজ্ঞপ্তির শিরোনাম</th>
                      <th className="px-6 py-3">বিভাগ</th>
                      <th className="px-6 py-3">প্রকাশের তারিখ</th>
                      <th className="px-6 py-3">স্ট্যাটাস</th>
                      <th className="px-6 py-3">পিন স্ট্যাটাস</th>
                      <th className="px-6 py-3 text-right">কার্যক্রম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {adminFilteredNotices.map((n) => (
                      <tr key={n.id} className="hover:bg-slate-750 transition-colors">
                        <td className="px-6 py-4 font-semibold text-white max-w-md">
                          <div className="line-clamp-2">{n.title_bn}</div>
                          {n.title_en && <div className="text-[10px] text-slate-400 truncate">{n.title_en}</div>}
                        </td>
                        <td className="px-6 py-4 uppercase font-mono text-slate-400">
                          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-750 text-[10px] font-bold">
                            {n.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400">
                          {n.published_at ? new Date(n.published_at).toLocaleDateString('bn-BD') : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggleNoticePublish(n.id, n.status || 'published')}
                            className={`px-2.5 py-1 rounded font-bold text-[10px] transition-colors ${
                              n.status === 'published'
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 hover:bg-emerald-900/60'
                                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                            }`}
                            title="স্ট্যাটাস পরিবর্তন করুন"
                          >
                            {n.status === 'published' ? '✓ প্রকাশিত (Live)' : 'ড্রাফট (Draft)'}
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggleNoticePin(n.id, !!n.is_pinned)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold text-[10px] transition-colors ${
                              n.is_pinned
                                ? 'text-amber-400 bg-amber-950/80 border border-amber-800/60'
                                : 'text-slate-500 bg-slate-800/60 border border-slate-750 hover:text-slate-300'
                            }`}
                            title="পিন টগল করুন"
                          >
                            <Star className={`w-3 h-3 ${n.is_pinned ? 'fill-amber-400' : ''}`} />
                            <span>{n.is_pinned ? 'Pinned' : 'Normal'}</span>
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setEditingNotice({ ...n })}
                              className="p-1.5 text-amber-400 hover:bg-amber-950/60 rounded-md transition-colors"
                              title="সম্পাদনা করুন"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingNotice(n)}
                              className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Gallery & Hero Image Management */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Camera className="w-5 h-5 text-amber-400" />
                  <span>স্কুল ফটো গ্যালারি ও হোমপেজ হিরো নির্বাচন কনসোল</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  সকল ছবির লাইসেন্স, অভিভাবক সম্মতি ও অনুমোদন স্ট্যাটাস নিশ্চিত করে প্রকাশ করুন।
                </p>
              </div>

              <button
                onClick={() => setIsPhotoModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন অনুমোদিত ছবি যোগ করুন</span>
              </button>
            </div>

            {/* List of Gallery Media Items */}
            {galleryItems.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-3xl p-12 text-center">
                <Camera className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">গ্যালারিতে বর্তমানে কোনো ছবি নেই</h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-5">
                  আপনি উপরোক্ত &ldquo;নতুন অনুমোদিত ছবি যোগ করুন&rdquo; বোতামে ক্লিক করে সরাসরি আপনার ডিভাইস থেকে নতুন ছবি আপলোড বা যুক্ত করতে পারেন।
                </p>
                <button
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>প্রথম ছবি আপলোড করুন</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {galleryItems.map((item) => (
                  <div
                    key={item.image_id}
                    className={`bg-slate-800 border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${
                      item.is_hero ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-slate-700'
                    }`}
                  >
                    <div className="relative h-48 bg-slate-950">
                      <Image
                        src={item.storage_path}
                        alt={item.title_bn}
                        fill
                        className="object-cover"
                      />

                      {item.is_hero && (
                        <span className="absolute top-2.5 left-2.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded shadow flex items-center gap-1">
                          <Star className="w-3 h-3 fill-slate-950" />
                          <span>সক্রিয় হোমপেজ হিরো</span>
                        </span>
                      )}

                      <span className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded">
                        {item.category}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h4 className="font-bold text-white text-sm leading-snug">{item.title_bn}</h4>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.description_bn || 'কোনো বিবরণ নেই'}</p>
                      </div>

                      <div className="text-[10px] space-y-1 bg-slate-900/60 p-2.5 rounded-lg border border-slate-750 text-slate-400">
                        <div><span className="text-slate-500 font-medium">স্বত্বাধিকারী:</span> {item.copyright_owner}</div>
                        <div><span className="text-slate-500 font-medium">ব্যবহারস্বত্ব:</span> <span className="text-emerald-300">{item.rights_status}</span></div>
                      </div>

                      <div className="pt-2 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetHeroImage(item.image_id)}
                          disabled={item.is_hero}
                          className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-colors ${
                            item.is_hero
                              ? 'bg-amber-500/20 text-amber-400 cursor-default'
                              : 'bg-slate-700 hover:bg-slate-600 text-white'
                          }`}
                          title="এই ছবিটিকে ওয়েবসাইটের প্রধান হিরো ব্যানার বানান"
                        >
                          <Star className="w-3 h-3" />
                          <span>{item.is_hero ? 'হিরো সক্রিয়' : 'হিরো ব্যানার'}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(item.image_id)}
                            className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
                              item.is_published
                                ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800'
                                : 'bg-rose-950 text-rose-300 hover:bg-rose-900 border border-rose-800'
                            }`}
                            title="ওয়েবসাইটে প্রদর্শন বা লুকানোর টগল"
                          >
                            {item.is_published ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingGalleryItem({ ...item })}
                            className="p-1.5 text-sky-400 hover:bg-sky-950/60 rounded-lg transition-colors"
                            title="ছবির তথ্য সম্পাদনা করুন"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingGalleryItem(item)}
                            className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-lg transition-colors"
                            title="স্থায়ীভাবে মুছে ফেলুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Online Admissions Manager */}
        {activeTab === 'admissions' && (
          <div className="space-y-6">
            <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                  <span>শিক্ষার্থী ভর্তি আবেদন ও যাচাইকরণ তালিকা</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  অনলাইন পোর্টালের মাধ্যমে দাখিলকৃত শিক্ষার্থী তথ্য পর্যালোচনা করুন।
                </p>
              </div>
            </div>

            {/* Admission Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={admissionSearch}
                  onChange={(e) => setAdmissionSearch(e.target.value)}
                  placeholder="আবেদন নম্বর, শিক্ষার্থীর নাম বা ফোন নম্বর দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={admissionStatusFilter}
                  onChange={(e) => setAdmissionStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-400"
                >
                  <option value="all">সকল স্ট্যাটাস (All Applications)</option>
                  <option value="submitted">দাখিলকৃত (Submitted)</option>
                  <option value="verified">যাচাইকৃত (Verified)</option>
                  <option value="approved">অনুমোদিত (Approved)</option>
                  <option value="rejected">বাতিল (Rejected)</option>
                </select>
              </div>
            </div>

            {adminFilteredAdmissions.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
                <GraduationCap className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">কোনো ভর্তি আবেদন পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  পাবলিক ভর্তি পোর্টাল (<code className="text-amber-400">/admission-portal</code>) থেকে শিক্ষার্থীরা আবেদন করলে তা এখানে তাৎক্ষণিকভাবে জমা হবে।
                </p>
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="px-6 py-3">আবেদন ট্র্যাকিং নম্বর</th>
                      <th className="px-6 py-3">শিক্ষার্থীর নাম</th>
                      <th className="px-6 py-3">শ্রেণি ও শাখা</th>
                      <th className="px-6 py-3">অভিভাবক ফোন</th>
                      <th className="px-6 py-3">দাখিলের তারিখ</th>
                      <th className="px-6 py-3">স্ট্যাটাস</th>
                      <th className="px-6 py-3 text-right">কার্যক্রম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {adminFilteredAdmissions.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-750 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-amber-400">
                          {app.application_no}
                        </td>
                        <td className="px-6 py-4 font-semibold text-white">
                          <div>{app.student_name_bn}</div>
                          <div className="text-[10px] text-slate-400">{app.student_name_en}</div>
                        </td>
                        <td className="px-6 py-4 font-bold text-sky-300">
                          {app.applying_for_class} {app.desired_stream ? `(${app.desired_stream})` : ''}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-300">
                          {app.guardian_phone}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400">
                          {app.submission_date ? new Date(app.submission_date).toLocaleDateString('bn-BD') : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={app.status || 'submitted'}
                            onChange={(e) => handleUpdateAdmissionStatus(app.id, e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-emerald-300 font-bold focus:outline-none focus:border-emerald-400"
                          >
                            <option value="submitted">দাখিলকৃত (Submitted)</option>
                            <option value="verified">যাচাইকৃত (Verified)</option>
                            <option value="approved">অনুমোদিত (Approved)</option>
                            <option value="rejected">বাতিল (Rejected)</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setViewingAdmission(app)}
                              className="p-1.5 text-sky-400 hover:bg-sky-950/60 rounded-md transition-colors"
                              title="সম্পূর্ণ আবেদন পর্যালোচনা করুন"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingAdmission(app)}
                              className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 6: Messages Manager */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Mail className="w-5 h-5 text-amber-400" />
                <span>প্রাপ্ত বার্তা ও অভিভাবক অনুসন্ধান</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                ওয়েবসাইটের যোগাযোগ ফর্ম থেকে দাখিলকৃত বার্তাসমূহ (সরাসরি হেল্পলাইন: ০১৮৫৫-৯০৮২০১)
              </p>
            </div>

            {/* Message Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  placeholder="প্রেরকের নাম, ইমেইল, ফোন বা বিষয় দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={messageStatusFilter}
                  onChange={(e) => setMessageStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">সকল বার্তা (All Messages)</option>
                  <option value="unread">অপঠিত (Unread)</option>
                  <option value="read">পঠিত (Read)</option>
                </select>
              </div>
            </div>

            {adminFilteredMessages.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
                <Mail className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">কোনো বার্তা পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  পাবলিক ওয়েবসাইট থেকে কেউ মেসেজ পাঠালে তা এখানে সরাসরি চলে আসবে।
                </p>
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="px-6 py-3">প্রেরক</th>
                      <th className="px-6 py-3">ইমেইল / ফোন</th>
                      <th className="px-6 py-3">বিষয় ও বার্তা</th>
                      <th className="px-6 py-3">তারিখ</th>
                      <th className="px-6 py-3">স্ট্যাটাস</th>
                      <th className="px-6 py-3 text-right">কার্যক্রম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {adminFilteredMessages.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-750 transition-colors">
                        <td className="px-6 py-4 font-semibold text-white">
                          {m.sender_name}
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          <div>{m.sender_email}</div>
                          <div className="text-[11px] font-mono text-emerald-300">{m.sender_phone || '—'}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-200 max-w-md">
                          <div className="font-bold text-white">{m.subject}</div>
                          <div className="text-slate-400 text-[11px] line-clamp-2 mt-0.5">{m.message}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400">
                          {m.created_at ? new Date(m.created_at).toLocaleDateString('bn-BD') : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggleMessageStatus(m.id, m.status)}
                            className={`px-2.5 py-1 rounded font-bold text-[10px] uppercase transition-colors ${
                              m.status === 'unread'
                                ? 'bg-amber-950/80 text-amber-300 border border-amber-800 hover:bg-amber-900/60'
                                : 'bg-slate-750 text-slate-400 border border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            {m.status === 'unread' ? 'অপঠিত (Unread)' : 'পঠিত (Read)'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setViewingMessage(m)}
                              className="p-1.5 text-sky-400 hover:bg-sky-950/60 rounded-md transition-colors"
                              title="সম্পূর্ণ বার্তা দেখুন"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingMessage(m)}
                              className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab: Public Downloads & Academic Resources */}
        {activeTab === 'downloads' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Download className="w-5 h-5 text-amber-400" />
                  <span>পাবলিক ডাউনলোড ও একাডেমিক রিসোর্স সেন্টার</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  সিলেবাস, ক্লাস রুটিন, বার্ষিক ছুটির তালিকা ও ভর্তি ফরম নিয়ন্ত্রণ করুন (পাবলিক পেইজ: /downloads)
                </p>
              </div>
              <button
                onClick={() => setIsDownloadModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন ফাইল যুক্ত করুন</span>
              </button>
            </div>

            {/* Downloads Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={downloadSearch}
                  onChange={(e) => setDownloadSearch(e.target.value)}
                  placeholder="ফাইলের নাম বা বিষয়বস্তু দিয়ে অনুসন্ধান করুন..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={downloadCategoryFilter}
                  onChange={(e) => setDownloadCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">সকল ক্যাটাগরি (All Categories)</option>
                  <option value="syllabus">সিলেবাস (Syllabus)</option>
                  <option value="routine">ক্লাস/পরীক্ষা রুটিন (Routine)</option>
                  <option value="calendar">একাডেমিক ক্যালেন্ডার (Calendar)</option>
                  <option value="admission">ভর্তি নির্দেশিকা (Admission)</option>
                  <option value="form">অফিসিয়াল ফরম (Form)</option>
                  <option value="general">সাধারণ নির্দেশিকা (General)</option>
                </select>
              </div>
            </div>

            {adminFilteredDownloads.length === 0 ? (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
                <Download className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-white">কোনো ফাইল পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-400 mt-1">নতুন সিলেবাস বা রুটিন যোগ করতে উপরের বাটনে ক্লিক করুন।</p>
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="px-6 py-3">ডকুমেন্ট / ফাইলের নাম</th>
                      <th className="px-6 py-3">ক্যাটাগরি</th>
                      <th className="px-6 py-3">ফাইল টাইপ ও সাইজ</th>
                      <th className="px-6 py-3">মোট ডাউনলোড</th>
                      <th className="px-6 py-3 text-right">কার্যক্রম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {adminFilteredDownloads.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-750 transition-colors">
                        <td className="px-6 py-4 font-semibold text-white max-w-md">
                          <div>{d.title_bn}</div>
                          {d.title_en && <div className="text-[10px] text-slate-400 truncate">{d.title_en}</div>}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-750 text-[10px] font-mono uppercase text-amber-300">
                            {d.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400">
                          <div>{d.file_type || 'PDF'}</div>
                          <div className="text-[10px] text-slate-500">{(d.file_size_bytes / (1024 * 1024)).toFixed(2)} MB</div>
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-emerald-400">
                          {d.download_count || 0} বার
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {d.file_url && (
                              <a
                                href={d.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-sky-400 hover:bg-sky-950/60 rounded-md transition-colors"
                                title="ফাইল ডাউনলোড/দেখুন"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              onClick={() => setEditingDownload({ ...d })}
                              className="p-1.5 text-amber-400 hover:bg-amber-950/60 rounded-md transition-colors"
                              title="সম্পাদনা করুন"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingDownload(d)}
                              className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab: News Articles & Academic Events */}
        {activeTab === 'news_events' && (
          <div className="space-y-8">
            {/* News Section */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Newspaper className="w-5 h-5 text-amber-400" />
                    <span>বিদ্যালয় সংবাদ ও প্রেস বিজ্ঞপ্তি</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">জাতীয় দিবস, বার্ষিক ক্রীড়া ও প্রাতিষ্ঠানিক অর্জনসমূহ</p>
                </div>
                <button
                  onClick={() => setIsNewsModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন সংবাদ তৈরি করুন</span>
                </button>
              </div>

              {newsArticles.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
                  <p className="text-xs text-slate-400">বর্তমানে কোনো সংবাদ তালিকাভুক্ত নেই। নতুন সংবাদ যোগ করুন।</p>
                </div>
              ) : (
                <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <tr>
                        <th className="px-6 py-3">সংবাদের শিরোনাম</th>
                        <th className="px-6 py-3">সারাংশ</th>
                        <th className="px-6 py-3">প্রকাশের তারিখ</th>
                        <th className="px-6 py-3">স্ট্যাটাস</th>
                        <th className="px-6 py-3 text-right">কার্যক্রম</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {newsArticles.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-750">
                          <td className="px-6 py-4 font-semibold text-white max-w-xs truncate">
                            {item.title_bn}
                          </td>
                          <td className="px-6 py-4 text-slate-400 max-w-md truncate">
                            {item.summary_bn || item.content_bn}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-400">
                            {item.published_at ? new Date(item.published_at).toLocaleDateString('bn-BD') : '—'}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 text-[10px] font-bold">
                              {item.status || 'published'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setEditingNews({ ...item })}
                                className="p-1.5 text-amber-400 hover:bg-amber-950/60 rounded-md transition-colors"
                                title="সম্পাদনা করুন"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingNews(item)}
                                className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Events Section */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-400" />
                    <span>বার্ষিক অনুষ্ঠান ও একাডেমিক ইভেন্ট</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">পুরস্কার বিতরণী, খেলাধুলা ও সাংস্কৃতিক অনুষ্ঠান সূচি</p>
                </div>
                <button
                  onClick={() => setIsEventModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন ইভেন্ট যুক্ত করুন</span>
                </button>
              </div>

              {eventsList.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
                  <p className="text-xs text-slate-400">বর্তমানে কোনো ইভেন্ট তালিকাভুক্ত নেই। নতুন ইভেন্ট যোগ করুন।</p>
                </div>
              ) : (
                <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <tr>
                        <th className="px-6 py-3">ইভেন্টের নাম</th>
                        <th className="px-6 py-3">তারিখ ও সময়</th>
                        <th className="px-6 py-3">স্থান</th>
                        <th className="px-6 py-3">স্ট্যাটাস</th>
                        <th className="px-6 py-3 text-right">কার্যক্রম</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {eventsList.map((ev) => (
                        <tr key={ev.id} className="hover:bg-slate-750">
                          <td className="px-6 py-4 font-semibold text-white max-w-xs truncate">
                            {ev.title_bn}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-300">
                            {ev.start_date} {ev.end_date ? `হতে ${ev.end_date}` : ''}
                          </td>
                          <td className="px-6 py-4 text-slate-400">
                            {ev.location || 'বিদ্যালয় মাঠ'}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 rounded bg-sky-950/80 text-sky-300 border border-sky-800/80 text-[10px] font-bold">
                              {ev.status || 'scheduled'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setEditingEvent({ ...ev })}
                                className="p-1.5 text-amber-400 hover:bg-amber-950/60 rounded-md transition-colors"
                                title="সম্পাদনা করুন"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingEvent(ev)}
                                className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 7: Database & Security Status */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                <Database className="w-5 h-5 text-amber-400" />
                <span>Supabase PostgreSQL আরকিটেকচার ও লাইভ সংযোগ স্থিতি</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
                প্রকল্পের বাস্তবায়নে কোনো ফেক ডাটাবেজ ব্যবহার করা হয়নি। সমস্ত স্কিমা <code className="text-amber-300">supabase/migrations/</code> ফাইলে সংজ্ঞায়িত এবং কঠোর রো লেভেল সিকিউরিটি (RLS) দ্বারা সংরক্ষিত।
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 space-y-2">
                  <div className="text-slate-400 font-sans font-bold">তৈরি ও সংযুক্ত ১৩টি লাইভ টেবিল:</div>
                  <div className="text-emerald-400">✓ teachers (শিক্ষক ও কর্মচারী পরিষদ)</div>
                  <div className="text-emerald-400">✓ notices (বিজ্ঞপ্তি ও সার্কুলার)</div>
                  <div className="text-emerald-400">✓ student_admissions (অনলাইন ভর্তি)</div>
                  <div className="text-emerald-400">✓ gallery_media (ফটো গ্যালারি ও হিরো ব্যানার)</div>
                  <div className="text-emerald-400">✓ contact_messages (যোগাযোগ ও বার্তা)</div>
                  <div className="text-emerald-400">✓ public_downloads (সিলেবাস ও রুটিন)</div>
                  <div className="text-emerald-400">✓ news_articles (সংবাদ ও প্রজ্ঞাপন)</div>
                  <div className="text-emerald-400">✓ events (বার্ষিক অনুষ্ঠান ও ক্রীড়া)</div>
                  <div className="text-emerald-400">✓ profiles (ইউজার প্রোফাইল)</div>
                  <div className="text-emerald-400">✓ user_roles (অ্যাডমিন পারমিশন)</div>
                  <div className="text-emerald-400">✓ audit_logs (নিরাপত্তা নিরীক্ষা)</div>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 space-y-2">
                  <div className="text-slate-400 font-sans font-bold">নিরাপত্তা ও রিয়েলটাইম সংযোগ:</div>
                  <div className="text-slate-300">লাইভ ডাটাবেজ URL: <span className="text-amber-300">utsthbhcioreztqxvnza.supabase.co</span></div>
                  <div className="text-slate-300">RLS Status: <span className="text-emerald-400">সক্রিয় (ENABLED on all tables)</span></div>
                  <div className="text-slate-300">Minor Privacy: <span className="text-emerald-400">সুরক্ষিত ও নিয়ন্ত্রিত</span></div>
                  <div className="text-slate-300">Anon Role: <span className="text-sky-400">SELECT (শুধুমাত্র অনুমোদিত ডেটা)</span></div>
                  <div className="text-slate-300">Realtime WebSockets: <span className="text-emerald-400">সক্রিয় (Live Broadcast enabled)</span></div>
                  <div className="text-slate-300">অ্যাডমিন ব্যবহারকারী: <span className="text-amber-400">admin@mrhs.edu.bd</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* MODAL 1: Add Teacher Modal */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              <span>নতুন শিক্ষক / কর্মকর্তার প্রোফাইল যুক্ত করুন</span>
            </h3>

            <form onSubmit={handleCreateTeacher} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">শিক্ষকের নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.name_bn}
                    onChange={(e) => setTeacherForm({ ...teacherForm, name_bn: e.target.value })}
                    placeholder="যেমন: মো. নজরুল ইসলাম"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Teacher Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.name_en}
                    onChange={(e) => setTeacherForm({ ...teacherForm, name_en: e.target.value })}
                    placeholder="MD. NAZRUL ISLAM"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">পদবি (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.designation_bn}
                    onChange={(e) => setTeacherForm({ ...teacherForm, designation_bn: e.target.value })}
                    placeholder="যেমন: সিনিয়র শিক্ষক (বিজ্ঞান)"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Designation (English) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.designation_en}
                    onChange={(e) => setTeacherForm({ ...teacherForm, designation_en: e.target.value })}
                    placeholder="Senior Teacher (Science)"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">বিভাগ (Department) *</label>
                  <select
                    value={teacherForm.department}
                    onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="বিজ্ঞান (Science)">বিজ্ঞান (Science)</option>
                    <option value="ব্যবসায় শিক্ষা (Business)">ব্যবসায় শিক্ষা (Business)</option>
                    <option value="মানবিক (Humanities)">মানবিক (Humanities)</option>
                    <option value="ভাষা ও সাহিত্য (Languages)">ভাষা ও সাহিত্য (Languages)</option>
                    <option value="প্রশাসন ও সাধারণ (Administration)">প্রশাসন ও সাধারণ (Administration)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">প্রদর্শন ক্রম (Order Number)</label>
                  <input
                    type="number"
                    value={teacherForm.display_order}
                    onChange={(e) => setTeacherForm({ ...teacherForm, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">শিক্ষাগত যোগ্যতা (বাংলায়)</label>
                <input
                  type="text"
                  value={teacherForm.qualification_bn}
                  onChange={(e) => setTeacherForm({ ...teacherForm, qualification_bn: e.target.value })}
                  placeholder="যেমন: এম.এসসি (পদার্থবিজ্ঞান), বি.এড"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">মোবাইল নম্বর (ঐচ্ছিক)</label>
                  <input
                    type="tel"
                    value={teacherForm.phone}
                    onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                    placeholder="০১৭১১-xxxxxx"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">অফিসিয়াল ইমেইল (ঐচ্ছিক)</label>
                  <input
                    type="email"
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                    placeholder="teacher@mrhs.edu.bd"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">প্রোফাইল ছবি (Upload or URL)</label>
                <div className="flex items-center gap-3">
                  {teacherForm.photo_url && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex-shrink-0">
                      <Image src={teacherForm.photo_url} alt="Teacher Preview" fill className="object-cover" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium text-xs transition-colors">
                        {isUploadingTeacherPhoto ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingTeacherPhoto ? 'ছবি আপলোড হচ্ছে...' : 'ডিভাইস থেকে ছবি আপলোড করুন'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleTeacherPhotoFileUpload(e, false)}
                        />
                      </label>
                      {teacherForm.photo_url && (
                        <button
                          type="button"
                          onClick={() => setTeacherForm({ ...teacherForm, photo_url: '' })}
                          className="text-rose-400 hover:text-rose-300 text-xs"
                        >
                          ছবি সরান ✕
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={teacherForm.photo_url}
                      onChange={(e) => setTeacherForm({ ...teacherForm, photo_url: e.target.value })}
                      placeholder="বা ছবির সরাসরি অনলাইন লিংক দিন (https://...)"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="activeCheck"
                  checked={teacherForm.is_active}
                  onChange={(e) => setTeacherForm({ ...teacherForm, is_active: e.target.checked })}
                  className="rounded text-amber-500"
                />
                <label htmlFor="activeCheck" className="text-slate-300 font-medium">
                  ওয়েবসাইটে সক্রিয়ভাবে প্রদর্শন করুন (Active on Website)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsTeacherModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Teacher Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <span>শিক্ষকের তথ্য সম্পাদনা করুন (আইডি: #{editingTeacher.serial_number || '—'})</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-700"
              >
                বন্ধ ✕
              </button>
            </div>

            <form onSubmit={handleUpdateTeacher} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">শিক্ষকের নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.name_bn}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, name_bn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Teacher Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.name_en}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, name_en: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">পদবি (বাংলায়) *</label>
                  <select
                    value={editingTeacher.designation_bn}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingTeacher({
                        ...editingTeacher,
                        designation_bn: val,
                        designation_en: val === 'প্রধান শিক্ষক' ? 'Head Teacher' : 'Assistant Teacher'
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="প্রধান শিক্ষক">প্রধান শিক্ষক (Head Teacher)</option>
                    <option value="সহকারী শিক্ষক">সহকারী শিক্ষক (Assistant Teacher)</option>
                    <option value="সিনিয়র শিক্ষক">সিনিয়র শিক্ষক (Senior Teacher)</option>
                    <option value="সহকারী প্রধান শিক্ষক">সহকারী প্রধান শিক্ষক</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Designation (English) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.designation_en}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, designation_en: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">মোবাইল নম্বর (অ্যাডমিন সংরক্ষিত)</label>
                  <input
                    type="tel"
                    value={editingTeacher.mobile_number || editingTeacher.phone || ''}
                    onChange={(e) => setEditingTeacher({ 
                      ...editingTeacher, 
                      mobile_number: e.target.value,
                      phone: e.target.value 
                    })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">প্রদর্শন ক্রম (Display Order)</label>
                  <input
                    type="number"
                    value={editingTeacher.display_order}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">বিভাগ (Department)</label>
                  <input
                    type="text"
                    value={editingTeacher.department || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, department: e.target.value })}
                    placeholder="যেমন: সাধারণ, বিজ্ঞান, মানবিক"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">শিক্ষাগত যোগ্যতা</label>
                  <input
                    type="text"
                    value={editingTeacher.qualification_bn || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, qualification_bn: e.target.value })}
                    placeholder="যেমন: বি.এস.সি, বি.এড"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">প্রোফাইল ছবি (Upload or URL)</label>
                <div className="flex items-center gap-3">
                  {editingTeacher.photo_url && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex-shrink-0">
                      <Image src={editingTeacher.photo_url} alt="Teacher Preview" fill className="object-cover" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium text-xs transition-colors">
                        {isUploadingTeacherPhoto ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingTeacherPhoto ? 'ছবি আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড করুন'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleTeacherPhotoFileUpload(e, true)}
                        />
                      </label>
                      {editingTeacher.photo_url && (
                        <button
                          type="button"
                          onClick={() => setEditingTeacher({ ...editingTeacher, photo_url: '' })}
                          className="text-rose-400 hover:text-rose-300 text-xs"
                        >
                          ছবি সরান ✕
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editingTeacher.photo_url || ''}
                      onChange={(e) => setEditingTeacher({ ...editingTeacher, photo_url: e.target.value })}
                      placeholder="বা ছবির সরাসরি অনলাইন লিংক দিন (https://...)"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTeacher.is_active}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, is_active: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-slate-200 font-semibold">সক্রিয় প্রোফাইল (Active)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTeacher.is_published ?? true}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, is_published: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-slate-200 font-semibold">ওয়েবসাইটে প্রকাশিত (Published)</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Teacher Confirmation Modal (In-UI modal avoiding window.confirm) */}
      {deletingTeacher && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">শিক্ষক প্রোফাইল মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300 leading-relaxed">
              আপনি কি নিশ্চিতভাবে এই শিক্ষকের প্রোফাইল ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 flex-shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-white truncate">{deletingTeacher.name_bn}</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {deletingTeacher.designation_bn} · ক্রমিক #{deletingTeacher.serial_number || '—'}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTeacher(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteTeacher(deletingTeacher.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Add Photo Modal (with Direct File Upload + URL support) */}
      {isPhotoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Camera className="w-5 h-5 text-amber-400" />
                <span>নতুন অনুমোদিত ছবি যোগ করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-700"
              >
                বন্ধ ✕
              </button>
            </div>

            <form onSubmit={handleAddPhotoSubmit} className="space-y-4 text-xs">
              {/* Upload Source Toggle: File Upload vs URL/Path */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">ছবির উৎস নির্বাচন করুন (Image Source) *</label>
                <div className="flex rounded-lg bg-slate-900 p-1 border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setUploadPhotoTab('upload')}
                    className={`flex-1 py-1.5 rounded-md font-semibold text-center transition-all flex items-center justify-center gap-1.5 ${
                      uploadPhotoTab === 'upload'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>ডিভাইস থেকে ফাইল আপলোড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadPhotoTab('url')}
                    className={`flex-1 py-1.5 rounded-md font-semibold text-center transition-all flex items-center justify-center gap-1.5 ${
                      uploadPhotoTab === 'url'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>অনলাইন লিংক / পাথ</span>
                  </button>
                </div>
              </div>

              {uploadPhotoTab === 'upload' ? (
                <div className="space-y-2">
                  <label className="block text-slate-300 font-semibold">আপনার কম্পিউটার বা ফোন থেকে ছবি নির্বাচন করুন</label>
                  <div className="border-2 border-dashed border-slate-650 hover:border-amber-400/60 rounded-2xl p-4 text-center bg-slate-900/60 transition-colors">
                    <input
                      type="file"
                      id="photoFileInput"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePhotoFileUpload}
                      className="hidden"
                    />
                    <label htmlFor="photoFileInput" className="cursor-pointer block">
                      <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2">
                        {isUploadingPhoto ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                      </div>
                      <div className="text-white font-bold text-xs">
                        {isUploadingPhoto ? 'ছবি আপলোড হচ্ছে...' : 'ছবি বেছে নিন (Click to browse)'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        সাপোর্টেড ফরম্যাট: JPG, PNG, WEBP (সর্বোচ্চ ১০ মেগাবাইট)
                      </div>
                    </label>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ছবির লিংক বা পাথ (Storage Path / Image URL) *</label>
                  <input
                    type="text"
                    required
                    value={photoForm.storage_path}
                    onChange={(e) => setPhotoForm({ ...photoForm, storage_path: e.target.value })}
                    placeholder="https://... বা /assets/images/campus.jpg"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-[11px]"
                  />
                </div>
              )}

              {/* Photo Preview if storage_path exists */}
              {photoForm.storage_path && (
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-700 flex items-center gap-3">
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-slate-950 flex-shrink-0">
                    <Image
                      src={photoForm.storage_path}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="text-[11px] overflow-hidden">
                    <div className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>ছবি সফলভাবে সংযুক্ত হয়েছে</span>
                    </div>
                    <div className="text-slate-400 truncate mt-0.5 max-w-xs">{photoForm.storage_path}</div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ছবির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_bn}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_bn: e.target.value })}
                  placeholder="যেমন: বিদ্যালয়ের নতুন একাডেমিক ভবন ও প্রাঙ্গণ"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Image Title (English) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_en}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_en: e.target.value })}
                  placeholder="e.g. New Academic Building and Campus Courtyard"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">বিভাগ (Category) *</label>
                  <select
                    value={photoForm.category}
                    onChange={(e) => setPhotoForm({ ...photoForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    {GALLERY_CATEGORIES.filter(c => c !== 'All').map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">স্বত্বাধিকারী (Copyright Owner)</label>
                  <input
                    type="text"
                    value={photoForm.copyright_owner}
                    onChange={(e) => setPhotoForm({ ...photoForm, copyright_owner: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংক্ষিপ্ত বিবরণ (বাংলায়)</label>
                <textarea
                  rows={2}
                  value={photoForm.description_bn}
                  onChange={(e) => setPhotoForm({ ...photoForm, description_bn: e.target.value })}
                  placeholder="ছবি সম্পর্কিত প্রাসঙ্গিক বিবরণ লিখুন..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoForm.is_published}
                    onChange={(e) => setPhotoForm({ ...photoForm, is_published: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-emerald-400 font-semibold">ওয়েবসাইটের গ্যালারিতে প্রকাশ করুন (Published)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoForm.is_hero}
                    onChange={(e) => setPhotoForm({ ...photoForm, is_hero: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-amber-300 font-semibold">হোমপেজের প্রধান হিরো ব্যানার হিসেবে নির্ধারণ করুন</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={!photoForm.storage_path || isUploadingPhoto}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow disabled:opacity-50"
                >
                  ছবি সংরক্ষণ ও প্রকাশ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Gallery Item Modal */}
      {editingGalleryItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <span>ছবির তথ্য সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingGalleryItem(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-700"
              >
                বন্ধ ✕
              </button>
            </div>

            <form onSubmit={handleUpdatePhotoSubmit} className="space-y-4 text-xs">
              <div className="flex items-center gap-3 p-3 bg-slate-900 rounded-xl border border-slate-700">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-slate-950 flex-shrink-0">
                  <Image src={editingGalleryItem.storage_path} alt={editingGalleryItem.title_bn} fill className="object-cover" />
                </div>
                <div className="flex-1">
                  <label className="block text-slate-400 text-[10px] mb-1">ছবির পাথ বা URL</label>
                  <input
                    type="text"
                    value={editingGalleryItem.storage_path}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, storage_path: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-white font-mono text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ছবির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingGalleryItem.title_bn}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Image Title (English) *</label>
                <input
                  type="text"
                  required
                  value={editingGalleryItem.title_en}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিভাগ (Category) *</label>
                <select
                  value={editingGalleryItem.category}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, category: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                >
                  {GALLERY_CATEGORIES.filter(c => c !== 'All').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিবরণ (বাংলায়)</label>
                <textarea
                  rows={2}
                  value={editingGalleryItem.description_bn || ''}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, description_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingGalleryItem.is_published}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, is_published: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-emerald-400 font-semibold">ওয়েবসাইটে প্রকাশিত (Published)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingGalleryItem.is_hero}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, is_hero: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-amber-300 font-semibold">হোমপেজের প্রধান হিরো ব্যানার</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingGalleryItem(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Gallery Item Confirmation (In-UI modal avoiding window.confirm) */}
      {deletingGalleryItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">ছবি মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই ছবিটি গ্যালারি ও ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750 flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-950 flex-shrink-0">
                <Image src={deletingGalleryItem.storage_path} alt={deletingGalleryItem.title_bn} fill className="object-cover" />
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-white truncate">{deletingGalleryItem.title_bn}</div>
                <div className="text-[10px] text-slate-400">{deletingGalleryItem.category}</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingGalleryItem(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteGalleryItem(deletingGalleryItem.image_id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Add Notice Modal */}
      {isNoticeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4">
            <h3 className="text-lg font-bold text-white">নতুন বিজ্ঞপ্তি প্রকাশ করুন</h3>
            
            <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title_bn}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  placeholder="যেমন: এসএসসির ফরম পূরণ সংক্রান্ত জরুরি বিজ্ঞপ্তি"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিভাগ নির্বাচন করুন *</label>
                <select
                  value={noticeForm.category}
                  onChange={(e: any) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                >
                  <option value="academic">একাডেমিক (Academic)</option>
                  <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                  <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                  <option value="administrative">প্রশাসনিক (Administrative)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির বিস্তারিত বিবরণ *</label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.content_bn}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  placeholder="বিজ্ঞপ্তির মূল বিষয়বস্তু লিখুন..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pinCheck"
                  checked={noticeForm.is_pinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, is_pinned: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500"
                />
                <label htmlFor="pinCheck" className="text-slate-300 font-medium">
                  শীর্ষে পিন করে রাখুন (Pin to top)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsNoticeModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg"
                >
                  প্রকাশ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Notice Modal */}
      {editingNotice && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>বিজ্ঞপ্তি সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingNotice(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateNotice} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingNotice.title_bn}
                  onChange={(e) => setEditingNotice({ ...editingNotice, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির শিরোনাম (English)</label>
                <input
                  type="text"
                  value={editingNotice.title_en || ''}
                  onChange={(e) => setEditingNotice({ ...editingNotice, title_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">বিভাগ নির্বাচন করুন *</label>
                  <select
                    value={editingNotice.category}
                    onChange={(e: any) => setEditingNotice({ ...editingNotice, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="academic">একাডেমিক (Academic)</option>
                    <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                    <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                    <option value="administrative">প্রশাসনিক (Administrative)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">স্ট্যাটাস *</label>
                  <select
                    value={editingNotice.status || 'published'}
                    onChange={(e: any) => setEditingNotice({ ...editingNotice, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="published">প্রকাশিত (Published)</option>
                    <option value="draft">ড্রাফট (Draft)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির বিস্তারিত বিবরণ *</label>
                <textarea
                  required
                  rows={4}
                  value={editingNotice.content_bn}
                  onChange={(e) => setEditingNotice({ ...editingNotice, content_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="editPinCheck"
                  checked={!!editingNotice.is_pinned}
                  onChange={(e) => setEditingNotice({ ...editingNotice, is_pinned: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500"
                />
                <label htmlFor="editPinCheck" className="text-slate-300 font-medium">
                  শীর্ষে পিন করে রাখুন (Pin to top)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingNotice(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Notice Confirmation */}
      {deletingNotice && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">বিজ্ঞপ্তি মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই বিজ্ঞপ্তিটি ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান? এটি আর পুনরুদ্ধার করা যাবে না।
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">{deletingNotice.title_bn}</div>
              <div className="text-[10px] text-slate-400 mt-1 uppercase font-mono">{deletingNotice.category}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingNotice(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteNotice(deletingNotice.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View Admission Application Details */}
      {viewingAdmission && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 bg-amber-950/80 border border-amber-800/80 px-2 py-0.5 rounded">
                  আবেদন ট্র্যাকিং #{viewingAdmission.application_no}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">শিক্ষার্থী ভর্তি আবেদনপত্র</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-750 space-y-2">
                <div className="text-amber-400 font-bold uppercase tracking-wider text-[10px]">শিক্ষার্থীর তথ্য</div>
                <div><span className="text-slate-400">নাম (বাংলা):</span> <span className="font-semibold text-white">{viewingAdmission.student_name_bn}</span></div>
                <div><span className="text-slate-400">Name (English):</span> <span className="font-semibold text-white">{viewingAdmission.student_name_en}</span></div>
                <div><span className="text-slate-400">আবেদিত শ্রেণি:</span> <span className="font-bold text-sky-300">{viewingAdmission.applying_for_class}</span></div>
                <div><span className="text-slate-400">শাখা/বিভাগ:</span> <span className="text-slate-200">{viewingAdmission.desired_stream || 'সাধারণ (General)'}</span></div>
                <div><span className="text-slate-400">লিঙ্গ:</span> <span className="text-slate-200 uppercase">{viewingAdmission.gender}</span></div>
                <div><span className="text-slate-400">জন্ম তারিখ:</span> <span className="font-mono text-slate-200">{viewingAdmission.date_of_birth || '—'}</span></div>
                <div><span className="text-slate-400">জন্ম নিবন্ধন নম্বর:</span> <span className="font-mono text-amber-300">{viewingAdmission.birth_registration_no || '—'}</span></div>
              </div>

              <div className="bg-slate-900 p-4 rounded-xl border border-slate-750 space-y-2">
                <div className="text-emerald-400 font-bold uppercase tracking-wider text-[10px]">অভিভাবক ও যোগাযোগ</div>
                <div><span className="text-slate-400">পিতার নাম:</span> <span className="text-slate-200">{viewingAdmission.father_name}</span></div>
                <div><span className="text-slate-400">মাতার নাম:</span> <span className="text-slate-200">{viewingAdmission.mother_name}</span></div>
                <div><span className="text-slate-400">অভিভাবক ফোন:</span> <span className="font-mono text-emerald-300 font-bold">{viewingAdmission.guardian_phone}</span></div>
                <div><span className="text-slate-400">ইমেইল:</span> <span className="text-slate-200">{viewingAdmission.guardian_email || '—'}</span></div>
                <div><span className="text-slate-400">বর্তমান ঠিকানা:</span> <span className="text-slate-200">{viewingAdmission.present_address || '—'}</span></div>
                <div><span className="text-slate-400">পূর্ববর্তী বিদ্যালয়:</span> <span className="text-slate-200">{viewingAdmission.previous_school_name || '—'}</span></div>
                <div><span className="text-slate-400">পূর্ববর্তী GPA/ফলাফল:</span> <span className="font-mono text-amber-300">{viewingAdmission.previous_exam_gpa || '—'}</span></div>
              </div>
            </div>

            {/* Status Update & Review Notes */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-750 space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="font-bold text-white">আবেদন স্ট্যাটাস পরিবর্তন করুন:</div>
                <select
                  value={viewingAdmission.status || 'submitted'}
                  onChange={(e) => handleUpdateAdmissionStatus(viewingAdmission.id, e.target.value, viewingAdmission.review_notes)}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-emerald-300 font-bold focus:outline-none"
                >
                  <option value="submitted">দাখিলকৃত (Submitted)</option>
                  <option value="verified">যাচাইকৃত (Verified)</option>
                  <option value="approved">অনুমোদিত (Approved)</option>
                  <option value="rejected">বাতিল (Rejected)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">অফিসিয়াল মন্তব্য / রিভিউ নোট:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={viewingAdmission.review_notes || ''}
                    onChange={(e) => setViewingAdmission({ ...viewingAdmission, review_notes: e.target.value })}
                    placeholder="যেমন: কাগজপত্র সঠিক আছে, সাক্ষাৎকারের জন্য ডাকা হয়েছে"
                    className="flex-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateAdmissionStatus(viewingAdmission.id, viewingAdmission.status, viewingAdmission.review_notes)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                  >
                    নোট সংরক্ষণ
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setDeletingAdmission(viewingAdmission);
                }}
                className="px-3 py-1.5 text-rose-400 hover:bg-rose-950/60 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>আবেদন মুছে ফেলুন</span>
              </button>

              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Admission Confirmation */}
      {deletingAdmission && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">ভর্তি আবেদন মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই ভর্তি আবেদনপত্রটি স্থায়ীভাবে মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">{deletingAdmission.student_name_bn} ({deletingAdmission.student_name_en})</div>
              <div className="text-[10px] text-slate-400 mt-1">ট্র্যাকিং নম্বর: <span className="font-mono text-amber-400 font-bold">{deletingAdmission.application_no}</span> · শ্রেণি: {deletingAdmission.applying_for_class}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAdmission(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteAdmission(deletingAdmission.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View Contact Message Details */}
      {viewingMessage && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-400" />
                <h3 className="text-base font-bold text-white">প্রাপ্ত বার্তা পর্যালোচনা</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingMessage(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-750 space-y-1.5">
                <div><span className="text-slate-400">প্রেরকের নাম:</span> <span className="font-bold text-white">{viewingMessage.sender_name}</span></div>
                <div><span className="text-slate-400">ইমেইল:</span> <span className="text-slate-200">{viewingMessage.sender_email}</span></div>
                <div><span className="text-slate-400">ফোন নম্বর:</span> <span className="font-mono text-emerald-300">{viewingMessage.sender_phone || '—'}</span></div>
                <div><span className="text-slate-400">প্রাপ্তির সময়:</span> <span className="font-mono text-slate-400">{viewingMessage.created_at ? new Date(viewingMessage.created_at).toLocaleString('bn-BD') : '—'}</span></div>
              </div>

              <div>
                <div className="text-slate-400 mb-1 font-semibold">বিষয়:</div>
                <div className="p-2.5 bg-slate-900 rounded-lg text-amber-300 font-bold border border-slate-750">
                  {viewingMessage.subject}
                </div>
              </div>

              <div>
                <div className="text-slate-400 mb-1 font-semibold">বার্তার বিবরণ:</div>
                <div className="p-3 bg-slate-900 rounded-lg text-slate-200 border border-slate-750 whitespace-pre-wrap leading-relaxed">
                  {viewingMessage.message}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-700">
              <button
                type="button"
                onClick={() => handleToggleMessageStatus(viewingMessage.id, viewingMessage.status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  viewingMessage.status === 'unread'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                }`}
              >
                {viewingMessage.status === 'unread' ? '✓ পঠিত হিসেবে চিহ্নিত করুন' : 'অপঠিত চিহ্নিত করুন'}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingMessage(viewingMessage)}
                  className="px-3 py-1.5 text-rose-400 hover:bg-rose-950/60 rounded-lg text-xs font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingMessage(null)}
                  className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Message Confirmation */}
      {deletingMessage && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">বার্তা মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই অভিভাবক বার্তাটি ডাটাবেজ থেকে মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">প্রেরক: {deletingMessage.sender_name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">বিষয়: {deletingMessage.subject}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingMessage(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteMessage(deletingMessage.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add Public Download File */}
      {isDownloadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-amber-400" />
                <span>নতুন একাডেমিক ডাউনলোড ফাইল যুক্ত করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDownloadModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDownload} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ফাইলের নাম / শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={downloadForm.title_bn}
                  onChange={(e) => setDownloadForm({ ...downloadForm, title_bn: e.target.value })}
                  placeholder="যেমন: ২০২৬ শিক্ষাবর্ষের অর্ধবার্ষিক পরীক্ষার সময়সূচি"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">File Title (English)</label>
                <input
                  type="text"
                  value={downloadForm.title_en}
                  onChange={(e) => setDownloadForm({ ...downloadForm, title_en: e.target.value })}
                  placeholder="Half-Yearly Exam Routine 2026"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ক্যাটাগরি *</label>
                  <select
                    value={downloadForm.category}
                    onChange={(e: any) => setDownloadForm({ ...downloadForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="syllabus">সিলেবাস (Syllabus)</option>
                    <option value="routine">ক্লাস/পরীক্ষা রুটিন (Routine)</option>
                    <option value="calendar">একাডেমিক ক্যালেন্ডার (Calendar)</option>
                    <option value="admission">ভর্তি নির্দেশিকা (Admission)</option>
                    <option value="form">অফিসিয়াল ফরম (Form)</option>
                    <option value="general">সাধারণ নির্দেশিকা (General)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ফাইল টাইপ</label>
                  <input
                    type="text"
                    value={downloadForm.file_type}
                    onChange={(e) => setDownloadForm({ ...downloadForm, file_type: e.target.value })}
                    placeholder="application/pdf"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ফাইলের ডাউনলোড লিংক (URL বা পাথ) *</label>
                <input
                  type="text"
                  required
                  value={downloadForm.file_url}
                  onChange={(e) => setDownloadForm({ ...downloadForm, file_url: e.target.value })}
                  placeholder="/assets/aistudio/... অথবা https://..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ফাইল সাইজ (Bytes)</label>
                <input
                  type="number"
                  value={downloadForm.file_size_bytes}
                  onChange={(e) => setDownloadForm({ ...downloadForm, file_size_bytes: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsDownloadModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Download File */}
      {editingDownload && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>ডাউনলোড ফাইলের তথ্য সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingDownload(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateDownload} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ফাইলের নাম / শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingDownload.title_bn}
                  onChange={(e) => setEditingDownload({ ...editingDownload, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">File Title (English)</label>
                <input
                  type="text"
                  value={editingDownload.title_en || ''}
                  onChange={(e) => setEditingDownload({ ...editingDownload, title_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ক্যাটাগরি *</label>
                  <select
                    value={editingDownload.category}
                    onChange={(e: any) => setEditingDownload({ ...editingDownload, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="syllabus">সিলেবাস (Syllabus)</option>
                    <option value="routine">ক্লাস/পরীক্ষা রুটিন (Routine)</option>
                    <option value="calendar">একাডেমিক ক্যালেন্ডার (Calendar)</option>
                    <option value="admission">ভর্তি নির্দেশিকা (Admission)</option>
                    <option value="form">অফিসিয়াল ফরম (Form)</option>
                    <option value="general">সাধারণ নির্দেশিকা (General)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ফাইল টাইপ</label>
                  <input
                    type="text"
                    value={editingDownload.file_type || 'application/pdf'}
                    onChange={(e) => setEditingDownload({ ...editingDownload, file_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ফাইলের ডাউনলোড লিংক (URL বা পাথ) *</label>
                <input
                  type="text"
                  required
                  value={editingDownload.file_url}
                  onChange={(e) => setEditingDownload({ ...editingDownload, file_url: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingDownload(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Download Confirmation */}
      {deletingDownload && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">ফাইল মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই শিক্ষামূলক ডকুমেন্টটি স্থায়ীভাবে মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">{deletingDownload.title_bn}</div>
              <div className="text-[10px] text-amber-300 mt-1 uppercase font-mono">{deletingDownload.category}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingDownload(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteDownload(deletingDownload.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add News Article */}
      {isNewsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-amber-400" />
                <span>নতুন সংবাদ প্রকাশ করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsNewsModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNews} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংবাদের শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={newsForm.title_bn}
                  onChange={(e) => setNewsForm({ ...newsForm, title_bn: e.target.value })}
                  placeholder="যেমন: বার্ষিক ক্রীড়া প্রতিযোগিতা ও পুরস্কার বিতরণী অনুষ্ঠান সম্পন্ন"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংক্ষিপ্ত সারাংশ</label>
                <input
                  type="text"
                  value={newsForm.summary_bn}
                  onChange={(e) => setNewsForm({ ...newsForm, summary_bn: e.target.value })}
                  placeholder="সংবাদের মূল সারাংশ এক বা দুই লাইনে লিখুন"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংবাদের বিস্তারিত বিষয়বস্তু *</label>
                <textarea
                  required
                  rows={4}
                  value={newsForm.content_bn}
                  onChange={(e) => setNewsForm({ ...newsForm, content_bn: e.target.value })}
                  placeholder="বিস্তারিত সংবাদ লিখুন..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsNewsModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  প্রকাশ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit News Article */}
      {editingNews && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>সংবাদ সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingNews(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateNews} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংবাদের শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingNews.title_bn}
                  onChange={(e) => setEditingNews({ ...editingNews, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংক্ষিপ্ত সারাংশ</label>
                <input
                  type="text"
                  value={editingNews.summary_bn || ''}
                  onChange={(e) => setEditingNews({ ...editingNews, summary_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">সংবাদের বিস্তারিত বিষয়বস্তু *</label>
                <textarea
                  required
                  rows={4}
                  value={editingNews.content_bn || ''}
                  onChange={(e) => setEditingNews({ ...editingNews, content_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingNews(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete News Confirmation */}
      {deletingNews && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">সংবাদ মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই সংবাদটি মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">{deletingNews.title_bn}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingNews(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteNews(deletingNews.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add Event */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>নতুন ইভেন্ট তালিকাভুক্ত করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEventModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ইভেন্টের নাম / শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={eventForm.title_bn}
                  onChange={(e) => setEventForm({ ...eventForm, title_bn: e.target.value })}
                  placeholder="যেমন: মহান স্বাধীনতা ও জাতীয় দিবস উদযাপন ২০২৬"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">শুরুর তারিখ *</label>
                  <input
                    type="date"
                    required
                    value={eventForm.start_date}
                    onChange={(e) => setEventForm({ ...eventForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">সমাপ্তির তারিখ</label>
                  <input
                    type="date"
                    value={eventForm.end_date}
                    onChange={(e) => setEventForm({ ...eventForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">স্থান (Location)</label>
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  placeholder="বিদ্যালয় মাঠ ও অডিটোরিয়াম"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ইভেন্টের সংক্ষিপ্ত বিবরণ</label>
                <textarea
                  rows={3}
                  value={eventForm.description_bn}
                  onChange={(e) => setEventForm({ ...eventForm, description_bn: e.target.value })}
                  placeholder="অনুষ্ঠানের সূচি বা বিশেষ নির্দেশনা..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  ইভেন্ট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Event */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>ইভেন্ট সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEvent} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ইভেন্টের নাম / শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingEvent.title_bn}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">শুরুর তারিখ *</label>
                  <input
                    type="date"
                    required
                    value={editingEvent.start_date}
                    onChange={(e) => setEditingEvent({ ...editingEvent, start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">সমাপ্তির তারিখ</label>
                  <input
                    type="date"
                    value={editingEvent.end_date || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, end_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">স্থান (Location)</label>
                <input
                  type="text"
                  value={editingEvent.location || ''}
                  onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ইভেন্টের সংক্ষিপ্ত বিবরণ</label>
                <textarea
                  rows={3}
                  value={editingEvent.description_bn || ''}
                  onChange={(e) => setEditingEvent({ ...editingEvent, description_bn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Event Confirmation */}
      {deletingEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <h4 className="text-base font-bold text-white">ইভেন্ট মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            
            <p className="text-xs text-slate-300">
              আপনি কি নিশ্চিতভাবে এই ইভেন্টটি মুছে ফেলতে চান?
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-750">
              <div className="text-xs font-bold text-white">{deletingEvent.title_bn}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">তারিখ: {deletingEvent.start_date}</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingEvent(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteEvent(deletingEvent.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-amber-500/50 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 text-xs animate-in slide-in-from-bottom">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
