'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Mail,
  MessageSquareQuote,
  Newspaper,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { uploadDocumentToStorage, resolveStorageUrl } from '@/lib/supabase/storage';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import {
  buildTeacherBioWithMeta,
  canOptimizeWithNextImage,
  parseTeacherProfileMeta,
  TEACHER_BIO_MAX_LENGTH,
} from '@/lib/data/teacher-profile';
import { GALLERY_CATEGORIES } from '@/components/GallerySection';
import { useAdminPortal } from '../AdminPortalContext';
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
  erpTextarea,
} from '../ui/erp-styles';

export function AdminCmsModals() {
  const {
    showToast,
    isTeacherModalOpen,
    setIsTeacherModalOpen,
    teacherForm,
    setTeacherForm,
    handleCreateTeacher,
    editingTeacher,
    setEditingTeacher,
    handleUpdateTeacher,
    deletingTeacher,
    setDeletingTeacher,
    handleExecuteDeleteTeacher,
    isUploadingTeacherPhoto,
    handleTeacherPhotoFileUpload,
    isPhotoModalOpen,
    setIsPhotoModalOpen,
    uploadPhotoTab,
    setUploadPhotoTab,
    uploadedGalleryFiles,
    setUploadedGalleryFiles,
    photoForm,
    setPhotoForm,
    isUploadingPhoto,
    handlePhotoFileUpload,
    handleAddPhotoSubmit,
    editingGalleryItem,
    setEditingGalleryItem,
    isReplacingGalleryPhoto,
    handleEditGalleryPhotoUpload,
    handleUpdatePhotoSubmit,
    deletingGalleryItem,
    setDeletingGalleryItem,
    handleExecuteDeleteGalleryItem,
    isNoticeModalOpen,
    setIsNoticeModalOpen,
    noticeForm,
    setNoticeForm,
    isUploadingNoticeDoc,
    setIsUploadingNoticeDoc,
    handleCreateNotice,
    editingNotice,
    setEditingNotice,
    handleUpdateNotice,
    deletingNotice,
    setDeletingNotice,
    handleExecuteDeleteNotice,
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
    viewingMessage,
    setViewingMessage,
    deletingMessage,
    setDeletingMessage,
    handleToggleMessageStatus,
    handleExecuteDeleteMessage,
    isDownloadModalOpen,
    setIsDownloadModalOpen,
    downloadForm,
    setDownloadForm,
    isUploadingDownloadDoc,
    setIsUploadingDownloadDoc,
    handleCreateDownload,
    editingDownload,
    setEditingDownload,
    handleUpdateDownload,
    deletingDownload,
    setDeletingDownload,
    handleExecuteDeleteDownload,
    isNewsModalOpen,
    setIsNewsModalOpen,
    newsForm,
    setNewsForm,
    handleCreateNews,
    editingNews,
    setEditingNews,
    handleUpdateNews,
    deletingNews,
    setDeletingNews,
    handleExecuteDeleteNews,
    isEventModalOpen,
    setIsEventModalOpen,
    eventForm,
    setEventForm,
    handleCreateEvent,
    editingEvent,
    setEditingEvent,
    handleUpdateEvent,
    deletingEvent,
    setDeletingEvent,
    handleExecuteDeleteEvent,
    isTestimonialModalOpen,
    setIsTestimonialModalOpen,
    testimonialForm,
    setTestimonialForm,
    handleCreateTestimonial,
    editingTestimonial,
    setEditingTestimonial,
    handleUpdateTestimonial,
    deletingTestimonial,
    setDeletingTestimonial,
    handleExecuteDeleteTestimonial,
  } = useAdminPortal();

  const [paymentFeeDraft, setPaymentFeeDraft] = useState<{ id: string; amount: string } | null>(null);
  const [autoCreateStudentLogin, setAutoCreateStudentLogin] = useState(true);
  const [copiedStudentCreds, setCopiedStudentCreds] = useState(false);

  return (
    <>
      {/* 1. Add Teacher Modal */}
      {isTeacherModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#15803D]" />
                <span>নতুন শিক্ষক / কর্মকর্তার প্রোফাইল যুক্ত করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTeacher} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>শিক্ষকের নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.name_bn}
                    onChange={(e) => setTeacherForm({ ...teacherForm, name_bn: e.target.value })}
                    placeholder="যেমন: মো. নজরুল ইসলাম"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Teacher Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.name_en}
                    onChange={(e) => setTeacherForm({ ...teacherForm, name_en: e.target.value })}
                    placeholder="MD. NAZRUL ISLAM"
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>পদবি (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.designation_bn}
                    onChange={(e) => setTeacherForm({ ...teacherForm, designation_bn: e.target.value })}
                    placeholder="যেমন: সিনিয়র শিক্ষক (বিজ্ঞান)"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Designation (English) *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.designation_en}
                    onChange={(e) => setTeacherForm({ ...teacherForm, designation_en: e.target.value })}
                    placeholder="Senior Teacher (Science)"
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>বিভাগ (Department) *</label>
                  <select
                    value={teacherForm.department}
                    onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
                    className={`w-full ${erpSelect}`}
                  >
                    <option value="বিজ্ঞান (Science)">বিজ্ঞান (Science)</option>
                    <option value="ব্যবসায় শিক্ষা (Business)">ব্যবসায় শিক্ষা (Business)</option>
                    <option value="মানবিক (Humanities)">মানবিক (Humanities)</option>
                    <option value="ভাষা ও সাহিত্য (Languages)">ভাষা ও সাহিত্য (Languages)</option>
                    <option value="প্রশাসন ও সাধারণ (Administration)">প্রশাসন ও সাধারণ (Administration)</option>
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>প্রদর্শন ক্রম (Order Number)</label>
                  <input
                    type="number"
                    value={teacherForm.display_order}
                    onChange={(e) => setTeacherForm({ ...teacherForm, display_order: Number(e.target.value) })}
                    className={`${erpInput} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>পাঠদানের বিষয় (Teaching Subject)</label>
                  <input
                    type="text"
                    value={teacherForm.subject}
                    onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}
                    placeholder="যেমন: গণিত, ইংরেজি"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>শিক্ষাগত যোগ্যতা (বাংলায়)</label>
                  <input
                    type="text"
                    value={teacherForm.qualification_bn}
                    onChange={(e) => setTeacherForm({ ...teacherForm, qualification_bn: e.target.value })}
                    placeholder="যেমন: এম.এসসি, বি.এড"
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={erpLabel}>Qualification (English)</label>
                  <input
                    type="text"
                    value={teacherForm.qualification_en}
                    onChange={(e) => setTeacherForm({ ...teacherForm, qualification_en: e.target.value })}
                    placeholder="M.Sc, B.Ed"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>অভিজ্ঞতা (Experience)</label>
                  <input
                    type="text"
                    value={teacherForm.experience}
                    onChange={(e) => setTeacherForm({ ...teacherForm, experience: e.target.value })}
                    placeholder="যেমন: ১২+ বছর"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>যোগদানের সাল (Joining Year)</label>
                  <input
                    type="text"
                    value={teacherForm.joining_year}
                    onChange={(e) => setTeacherForm({ ...teacherForm, joining_year: e.target.value })}
                    placeholder="যেমন: ২০১৪"
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>মোবাইল নম্বর (শুধুমাত্র অ্যাডমিন)</label>
                  <input
                    type="tel"
                    value={teacherForm.phone}
                    onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                    placeholder="০১৭১১-xxxxxx"
                    className={`${erpInput} font-mono`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>অফিসিয়াল ইমেইল (ঐচ্ছিক)</label>
                  <input
                    type="email"
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                    placeholder="teacher@mrhs.edu.bd"
                    className={erpInput}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className={erpLabel}>সংক্ষিপ্ত পরিচিতি / পেশাগত বিবরণ (Bio)</label>
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                    {teacherForm.bio.length}/{TEACHER_BIO_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={TEACHER_BIO_MAX_LENGTH}
                  value={teacherForm.bio}
                  onChange={(e) => setTeacherForm({ ...teacherForm, bio: e.target.value })}
                  placeholder="২–৩ বাক্যে সংক্ষিপ্ত পাঠদান অভিজ্ঞতা ও পরিচিতি..."
                  className={erpTextarea}
                />
              </div>

              <div>
                <label className={erpLabel}>প্রোফাইল ছবি (Upload or URL)</label>
                <div className="flex items-center gap-3">
                  {teacherForm.photo_url && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0">
                      {canOptimizeWithNextImage(teacherForm.photo_url) ? (
                        <Image src={teacherForm.photo_url} alt="Teacher Preview" fill referrerPolicy="no-referrer" className="object-cover" />
                      ) : (
                        <div
                          role="img"
                          aria-label="Teacher Preview"
                          className="w-full h-full bg-cover bg-center"
                          style={{ backgroundImage: `url(${JSON.stringify(teacherForm.photo_url)})` }}
                        />
                      )}
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className={`${erpBtnSecondary} cursor-pointer`}>
                        {isUploadingTeacherPhoto ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingTeacherPhoto ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}</span>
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
                          className="text-[#DC2626] hover:underline text-xs font-medium"
                        >
                          ছবি সরান
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={teacherForm.photo_url}
                      onChange={(e) => setTeacherForm({ ...teacherForm, photo_url: e.target.value })}
                      placeholder="বা ছবির সরাসরি লিংক (https://...)"
                      className={`${erpInput} font-mono text-[11px]`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teacherForm.is_active}
                    onChange={(e) => setTeacherForm({ ...teacherForm, is_active: e.target.checked })}
                    className="rounded border-[#CBD5E1] accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-medium">সক্রিয় প্রোফাইল (Active)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teacherForm.is_published}
                    onChange={(e) => setTeacherForm({ ...teacherForm, is_published: e.target.checked })}
                    className="rounded border-[#CBD5E1] accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-medium">ওয়েবসাইটে প্রকাশিত (Published)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsTeacherModalOpen(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Edit Teacher Modal */}
      {editingTeacher && (() => {
        const editMeta = parseTeacherProfileMeta(editingTeacher);
        return (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>শিক্ষকের তথ্য সম্পাদনা (ক্রমিক: {editingTeacher.serial_number || '—'})</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeacher} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>শিক্ষকের নাম (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.name_bn}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, name_bn: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Teacher Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.name_en}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, name_en: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>পদবি (বাংলায়) *</label>
                  <input
                    type="text"
                    required
                    list="teacher-designation-presets"
                    value={editingTeacher.designation_bn}
                    onChange={(e) => {
                      const val = e.target.value;
                      let autoEn = editingTeacher.designation_en;
                      if (val === 'প্রধান শিক্ষক') autoEn = 'Head Teacher';
                      else if (val === 'সহকারী প্রধান শিক্ষক') autoEn = 'Assistant Head Teacher';
                      else if (val === 'সিনিয়র শিক্ষক') autoEn = 'Senior Teacher';
                      else if (val === 'সহকারী শিক্ষক') autoEn = 'Assistant Teacher';
                      setEditingTeacher({
                        ...editingTeacher,
                        designation_bn: val,
                        designation_en: autoEn,
                      });
                    }}
                    className={erpInput}
                  />
                  <datalist id="teacher-designation-presets">
                    <option value="প্রধান শিক্ষক" />
                    <option value="সহকারী প্রধান শিক্ষক" />
                    <option value="সিনিয়র শিক্ষক" />
                    <option value="সহকারী শিক্ষক" />
                    <option value="প্রদর্শক" />
                    <option value="গ্রন্থাগারিক" />
                  </datalist>
                </div>
                <div>
                  <label className={erpLabel}>Designation (English) *</label>
                  <input
                    type="text"
                    required
                    value={editingTeacher.designation_en}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, designation_en: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>মোবাইল নম্বর (শুধুমাত্র অ্যাডমিন)</label>
                  <input
                    type="tel"
                    value={editingTeacher.mobile_number || editingTeacher.phone || ''}
                    onChange={(e) =>
                      setEditingTeacher({
                        ...editingTeacher,
                        mobile_number: e.target.value,
                        phone: e.target.value,
                      })
                    }
                    className={`${erpInput} font-mono`}
                  />
                </div>
                <div>
                  <label className={erpLabel}>প্রদর্শন ক্রম (Display Order)</label>
                  <input
                    type="number"
                    value={editingTeacher.display_order}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, display_order: Number(e.target.value) })}
                    className={`${erpInput} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>বিভাগ (Department)</label>
                  <input
                    type="text"
                    value={editingTeacher.department || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, department: e.target.value })}
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>পাঠদানের বিষয় (Teaching Subject)</label>
                  <input
                    type="text"
                    value={editingTeacher.subject || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, subject: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>শিক্ষাগত যোগ্যতা (বাংলায়)</label>
                  <input
                    type="text"
                    value={editingTeacher.qualification_bn || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, qualification_bn: e.target.value })}
                    placeholder="যেমন: এম.এসসি, বি.এড"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>Qualification (English)</label>
                  <input
                    type="text"
                    value={editingTeacher.qualification_en || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, qualification_en: e.target.value })}
                    placeholder="M.Sc, B.Ed"
                    className={erpInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={erpLabel}>অফিসিয়াল ইমেইল</label>
                  <input
                    type="email"
                    value={editingTeacher.email || ''}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })}
                    placeholder="teacher@mrhs.edu.bd"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>অভিজ্ঞতা (Experience)</label>
                  <input
                    type="text"
                    value={editMeta.experience || ''}
                    onChange={(e) =>
                      setEditingTeacher({
                        ...editingTeacher,
                        bio: buildTeacherBioWithMeta({
                          bio: editMeta.bioText,
                          experience: e.target.value,
                          joiningYear: editMeta.joiningYear,
                        }),
                      })
                    }
                    placeholder="যেমন: ১২+ বছর"
                    className={erpInput}
                  />
                </div>
                <div>
                  <label className={erpLabel}>যোগদানের সাল (Joining Year)</label>
                  <input
                    type="text"
                    value={editMeta.joiningYear || ''}
                    onChange={(e) =>
                      setEditingTeacher({
                        ...editingTeacher,
                        bio: buildTeacherBioWithMeta({
                          bio: editMeta.bioText,
                          experience: editMeta.experience,
                          joiningYear: e.target.value,
                        }),
                      })
                    }
                    placeholder="যেমন: ২০১৪"
                    className={erpInput}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className={erpLabel}>সংক্ষিপ্ত পরিচিতি / পেশাগত বিবরণ (Bio)</label>
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                    {(editMeta.bioText || '').length}/{TEACHER_BIO_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={TEACHER_BIO_MAX_LENGTH}
                  value={editMeta.bioText || ''}
                  onChange={(e) =>
                    setEditingTeacher({
                      ...editingTeacher,
                      bio: buildTeacherBioWithMeta({
                        bio: e.target.value,
                        experience: editMeta.experience,
                        joiningYear: editMeta.joiningYear,
                      }),
                    })
                  }
                  placeholder="২–৩ বাক্যে সংক্ষিপ্ত পাঠদান অভিজ্ঞতা ও পরিচিতি..."
                  className={erpTextarea}
                />
              </div>

              <div>
                <label className={erpLabel}>প্রোফাইল ছবি (Upload or URL)</label>
                <div className="flex items-center gap-3">
                  {editingTeacher.photo_url && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0">
                      {canOptimizeWithNextImage(editingTeacher.photo_url) ? (
                        <Image src={editingTeacher.photo_url} alt="Teacher Preview" fill referrerPolicy="no-referrer" className="object-cover" />
                      ) : (
                        <div
                          role="img"
                          aria-label="Teacher Preview"
                          className="w-full h-full bg-cover bg-center"
                          style={{ backgroundImage: `url(${JSON.stringify(editingTeacher.photo_url)})` }}
                        />
                      )}
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className={`${erpBtnSecondary} cursor-pointer`}>
                        {isUploadingTeacherPhoto ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingTeacherPhoto ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড'}</span>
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
                          className="text-[#DC2626] hover:underline text-xs font-medium"
                        >
                          ছবি সরান
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editingTeacher.photo_url || ''}
                      onChange={(e) => setEditingTeacher({ ...editingTeacher, photo_url: e.target.value })}
                      className={`${erpInput} font-mono text-[11px]`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTeacher.is_active}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, is_active: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-semibold">সক্রিয় প্রোফাইল (Active)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTeacher.is_published ?? true}
                    onChange={(e) => setEditingTeacher({ ...editingTeacher, is_published: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-semibold">ওয়েবসাইটে প্রকাশিত (Published)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingTeacher(null)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* 3. Delete Teacher Modal */}
      {deletingTeacher && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">শিক্ষক প্রোফাইল মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              আপনি কি নিশ্চিতভাবে এই শিক্ষকের প্রোফাইল ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান?
            </p>
            <div className={`${erpSubCard} p-3 flex items-center gap-3`}>
              <div className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#15803D] shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#172033] truncate">{deletingTeacher.name_bn}</div>
                <div className="text-[11px] text-[#64748B] font-mono">
                  {deletingTeacher.designation_bn} · ক্রমিক {deletingTeacher.serial_number || '—'}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingTeacher(null)} className={erpBtnSecondary}>
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteTeacher(deletingTeacher.id)}
                className={erpBtnDanger}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Add Photo Modal */}
      {isPhotoModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#15803D]" />
                <span>নতুন অনুমোদিত ছবি যোগ করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPhotoSubmit} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>ছবির উৎস নির্বাচন করুন *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadPhotoTab('upload')}
                    className={uploadPhotoTab === 'upload' ? erpBtnPrimary : erpBtnSecondary}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>ডিভাইস থেকে আপলোড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadPhotoTab('url')}
                    className={uploadPhotoTab === 'url' ? erpBtnPrimary : erpBtnSecondary}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>অনলাইন লিংক / পাথ</span>
                  </button>
                </div>
              </div>

              {uploadPhotoTab === 'upload' ? (
                <div className="border-2 border-dashed border-[#CBD5E1] hover:border-[#15803D] rounded-xl p-5 text-center bg-[#F8FAFC] transition-colors">
                  <input
                    type="file"
                    id="photoFileInput"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handlePhotoFileUpload}
                    className="hidden"
                  />
                  <label htmlFor="photoFileInput" className="cursor-pointer block">
                    <div className="w-10 h-10 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center mx-auto mb-2">
                      {isUploadingPhoto ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    </div>
                    <div className="text-[#172033] font-bold text-xs">
                      {isUploadingPhoto ? 'Supabase স্টোরেজে আপলোড হচ্ছে...' : 'একাধিক ছবি বেছে নিন'}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-1">JPG, PNG, WEBP, GIF (সর্বোচ্চ ১০ MB)</div>
                  </label>
                </div>
              ) : (
                <div>
                  <label className={erpLabel}>ছবির লিংক বা পাথ *</label>
                  <input
                    type="text"
                    required={uploadPhotoTab === 'url'}
                    value={photoForm.storage_path}
                    onChange={(e) => setPhotoForm({ ...photoForm, storage_path: e.target.value })}
                    placeholder="https://... বা /assets/images/campus.jpg"
                    className={`${erpInput} font-mono text-[11px]`}
                  />
                </div>
              )}

              {uploadPhotoTab === 'upload' && uploadedGalleryFiles.length > 0 && (
                <div className={`${erpSubCard} p-3 space-y-2`}>
                  <div className="text-[11px] text-[#15803D] font-semibold flex items-center justify-between">
                    <span>{uploadedGalleryFiles.length}টি ছবি স্টোরেজে আপলোড হয়েছে</span>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedGalleryFiles([]);
                        setPhotoForm((prev) => ({ ...prev, storage_path: '' }));
                      }}
                      className="text-[#DC2626] hover:underline text-[11px]"
                    >
                      সব সরান
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {uploadedGalleryFiles.map((fileItem, idx) => (
                      <div key={fileItem.url + idx} className="relative aspect-square rounded-lg overflow-hidden bg-white border border-[#E2E8F0]">
                        <Image src={fileItem.url} alt={fileItem.name} fill referrerPolicy="no-referrer" className="object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            const next = uploadedGalleryFiles.filter((_, i) => i !== idx);
                            setUploadedGalleryFiles(next);
                            setPhotoForm((prev) => ({ ...prev, storage_path: next[0]?.url || '' }));
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center text-[10px]"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className={erpLabel}>ছবির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_bn}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_bn: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div>
                <label className={erpLabel}>Image Title (English) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_en}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_en: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>বিভাগ (Category) *</label>
                  <select
                    value={photoForm.category}
                    onChange={(e) => setPhotoForm({ ...photoForm, category: e.target.value })}
                    className={`w-full ${erpSelect}`}
                  >
                    {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>স্বত্বাধিকারী (Copyright Owner)</label>
                  <input
                    type="text"
                    value={photoForm.copyright_owner}
                    onChange={(e) => setPhotoForm({ ...photoForm, copyright_owner: e.target.value })}
                    className={erpInput}
                  />
                </div>
              </div>

              <div>
                <label className={erpLabel}>সংক্ষিপ্ত বিবরণ (বাংলায়)</label>
                <textarea
                  rows={2}
                  value={photoForm.description_bn}
                  onChange={(e) => setPhotoForm({ ...photoForm, description_bn: e.target.value })}
                  className={erpTextarea}
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoForm.is_published}
                    onChange={(e) => setPhotoForm({ ...photoForm, is_published: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-semibold">গ্যালারিতে প্রকাশ করুন (Published)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoForm.is_hero}
                    onChange={(e) => setPhotoForm({ ...photoForm, is_hero: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#15803D] font-semibold">প্রধান হিরো ব্যানার হিসেবে সেট করুন</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsPhotoModalOpen(false)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={
                    isUploadingPhoto ||
                    (uploadPhotoTab === 'upload'
                      ? uploadedGalleryFiles.length === 0 && !photoForm.storage_path
                      : !photoForm.storage_path)
                  }
                  className={erpBtnPrimary}
                >
                  ছবি সংরক্ষণ ও প্রকাশ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Edit Gallery Item Modal */}
      {editingGalleryItem && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>ছবির তথ্য সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingGalleryItem(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdatePhotoSubmit} className="space-y-4 text-xs">
              <div className={`${erpSubCard} p-3 flex items-center gap-3`}>
                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-white border border-[#E2E8F0] shrink-0">
                  <Image
                    src={resolveStorageUrl(editingGalleryItem.storage_path) || editingGalleryItem.storage_path}
                    alt={editingGalleryItem.title_bn}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <label className={`${erpBtnSecondary} cursor-pointer`}>
                    {isReplacingGalleryPhoto ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isReplacingGalleryPhoto ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={handleEditGalleryPhotoUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={editingGalleryItem.storage_path}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, storage_path: e.target.value })}
                    className={`${erpInput} font-mono text-[11px]`}
                  />
                </div>
              </div>

              <div>
                <label className={erpLabel}>ছবির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingGalleryItem.title_bn}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title_bn: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div>
                <label className={erpLabel}>Image Title (English) *</label>
                <input
                  type="text"
                  required
                  value={editingGalleryItem.title_en}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title_en: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div>
                <label className={erpLabel}>বিভাগ (Category) *</label>
                <select
                  value={editingGalleryItem.category}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, category: e.target.value })}
                  className={`w-full ${erpSelect}`}
                >
                  {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={erpLabel}>বিবরণ (বাংলায়)</label>
                <textarea
                  rows={2}
                  value={editingGalleryItem.description_bn || ''}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, description_bn: e.target.value })}
                  className={erpTextarea}
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingGalleryItem.is_published}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, is_published: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#172033] font-semibold">ওয়েবসাইটে প্রকাশিত</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingGalleryItem.is_hero}
                    onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, is_hero: e.target.checked })}
                    className="rounded accent-[#15803D]"
                  />
                  <span className="text-[#15803D] font-semibold">প্রধান হিরো ব্যানার</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingGalleryItem(null)} className={erpBtnSecondary}>
                  বাতিল
                </button>
                <button type="submit" className={erpBtnPrimary}>
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Delete Gallery Item Modal */}
      {deletingGalleryItem && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">ছবি মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B]">আপনি কি নিশ্চিতভাবে এই ছবিটি স্থায়ীভাবে মুছে ফেলতে চান?</p>
            <div className={`${erpSubCard} p-3 flex items-center gap-3`}>
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#E2E8F0] shrink-0">
                <Image src={deletingGalleryItem.storage_path} alt={deletingGalleryItem.title_bn} fill referrerPolicy="no-referrer" className="object-cover" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#172033] truncate">{deletingGalleryItem.title_bn}</div>
                <div className="text-[11px] text-[#64748B]">{deletingGalleryItem.category}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingGalleryItem(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteGalleryItem(deletingGalleryItem.image_id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Add Notice Modal */}
      {isNoticeModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033]">নতুন বিজ্ঞপ্তি প্রকাশ করুন</h3>
              <button
                type="button"
                onClick={() => setIsNoticeModalOpen(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>বিজ্ঞপ্তির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title_bn}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title_bn: e.target.value })}
                  placeholder="যেমন: এসএসসি ফরম পূরণ সংক্রান্ত বিজ্ঞপ্তি"
                  className={erpInput}
                />
              </div>

              <div>
                <label className={erpLabel}>বিভাগ নির্বাচন করুন *</label>
                <select
                  value={noticeForm.category}
                  onChange={(e: any) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                  className={`w-full ${erpSelect}`}
                >
                  <option value="academic">একাডেমিক (Academic)</option>
                  <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                  <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                  <option value="administrative">প্রশাসনিক (Administrative)</option>
                </select>
              </div>

              <div>
                <label className={erpLabel}>বিজ্ঞপ্তির বিস্তারিত বিবরণ *</label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.content_bn}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content_bn: e.target.value })}
                  placeholder="বিজ্ঞপ্তির মূল বিষয়বস্তু লিখুন..."
                  className={erpTextarea}
                />
              </div>

              <div>
                <label className={erpLabel}>সংযুক্ত PDF / ডকুমেন্ট (ঐচ্ছিক)</label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className={`${erpBtnSecondary} cursor-pointer`}>
                    {isUploadingNoticeDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isUploadingNoticeDoc ? 'আপলোড হচ্ছে...' : 'PDF/ডকুমেন্ট আপলোড'}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      className="hidden"
                      disabled={isUploadingNoticeDoc}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsUploadingNoticeDoc(true);
                        try {
                          const { publicUrl } = await uploadDocumentToStorage(file, 'notices');
                          setNoticeForm((prev) => ({ ...prev, file_url: publicUrl, file_name: file.name }));
                          showToast('বিজ্ঞপ্তির ফাইল আপলোড হয়েছে');
                        } catch (err: any) {
                          showToast('ফাইল আপলোড ব্যর্থ: ' + (err?.message || ''));
                        } finally {
                          setIsUploadingNoticeDoc(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                  {noticeForm.file_url && (
                    <span className="text-[11px] text-[#15803D] font-medium truncate max-w-[200px]">
                      ✓ {noticeForm.file_name || 'ফাইল যুক্ত'}
                    </span>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noticeForm.is_pinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, is_pinned: e.target.checked })}
                  className="rounded accent-[#15803D]"
                />
                <span className="text-[#172033] font-medium">শীর্ষে পিন করে রাখুন (Pin to top)</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsNoticeModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>প্রকাশ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Edit Notice Modal */}
      {editingNotice && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>বিজ্ঞপ্তি সম্পাদনা করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingNotice(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateNotice} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>বিজ্ঞপ্তির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingNotice.title_bn}
                  onChange={(e) => setEditingNotice({ ...editingNotice, title_bn: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div>
                <label className={erpLabel}>বিজ্ঞপ্তির শিরোনাম (English)</label>
                <input
                  type="text"
                  value={editingNotice.title_en || ''}
                  onChange={(e) => setEditingNotice({ ...editingNotice, title_en: e.target.value })}
                  className={erpInput}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>বিভাগ নির্বাচন করুন *</label>
                  <select
                    value={editingNotice.category}
                    onChange={(e: any) => setEditingNotice({ ...editingNotice, category: e.target.value })}
                    className={`w-full ${erpSelect}`}
                  >
                    <option value="academic">একাডেমিক (Academic)</option>
                    <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                    <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                    <option value="administrative">প্রশাসনিক (Administrative)</option>
                  </select>
                </div>
                <div>
                  <label className={erpLabel}>স্ট্যাটাস *</label>
                  <select
                    value={editingNotice.status || 'published'}
                    onChange={(e: any) => setEditingNotice({ ...editingNotice, status: e.target.value })}
                    className={`w-full ${erpSelect}`}
                  >
                    <option value="published">প্রকাশিত (Published)</option>
                    <option value="draft">ড্রাফট (Draft)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={erpLabel}>বিজ্ঞপ্তির বিস্তারিত বিবরণ *</label>
                <textarea
                  required
                  rows={4}
                  value={editingNotice.content_bn}
                  onChange={(e) => setEditingNotice({ ...editingNotice, content_bn: e.target.value })}
                  className={erpTextarea}
                />
              </div>

              <div>
                <label className={erpLabel}>সংযুক্ত PDF / ডকুমেন্ট</label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className={`${erpBtnSecondary} cursor-pointer`}>
                    {isUploadingNoticeDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isUploadingNoticeDoc ? 'আপলোড হচ্ছে...' : 'নতুন ফাইল আপলোড'}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      className="hidden"
                      disabled={isUploadingNoticeDoc}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsUploadingNoticeDoc(true);
                        try {
                          const { publicUrl } = await uploadDocumentToStorage(file, 'notices');
                          setEditingNotice((prev: any) => (prev ? { ...prev, file_url: publicUrl, file_name: file.name } : null));
                          showToast('ফাইল যুক্ত হয়েছে — আপডেট সংরক্ষণ করুন');
                        } catch (err: any) {
                          showToast('ফাইল আপলোড ব্যর্থ: ' + (err?.message || ''));
                        } finally {
                          setIsUploadingNoticeDoc(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                  {sanitizeHttpUrl(editingNotice.file_url) && (
                    <a
                      href={sanitizeHttpUrl(editingNotice.file_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#15803D] hover:underline truncate max-w-[200px]"
                    >
                      {editingNotice.file_name || 'সংযুক্ত ফাইল দেখুন'}
                    </a>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!editingNotice.is_pinned}
                  onChange={(e) => setEditingNotice({ ...editingNotice, is_pinned: e.target.checked })}
                  className="rounded accent-[#15803D]"
                />
                <span className="text-[#172033] font-medium">শীর্ষে পিন করে রাখুন (Pin to top)</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingNotice(null)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>আপডেট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. Delete Notice Modal */}
      {deletingNotice && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">বিজ্ঞপ্তি মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B]">আপনি কি নিশ্চিতভাবে এই বিজ্ঞপ্তিটি স্থায়ীভাবে মুছে ফেলতে চান?</p>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">{deletingNotice.title_bn}</div>
              <div className="text-[11px] text-[#64748B] mt-1 uppercase font-mono">{deletingNotice.category}</div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingNotice(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteNotice(deletingNotice.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. View Admission Application Modal */}
      {viewingAdmission && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-2xl p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <span className="text-[11px] font-mono font-bold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] px-2 py-0.5 rounded">
                  আবেদন ট্র্যাকিং #{viewingAdmission.application_no}
                </span>
                <h3 className="text-base font-bold text-[#172033] mt-1">শিক্ষার্থী ভর্তি আবেদনপত্র</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resolveStorageUrl(viewingAdmission.student_photo_url) && (
              <div className={`${erpSubCard} p-3.5 flex items-center gap-4`}>
                <div className="relative w-16 h-20 rounded-lg overflow-hidden bg-white border border-[#E2E8F0] shrink-0">
                  <Image
                    src={resolveStorageUrl(viewingAdmission.student_photo_url) || ''}
                    alt={viewingAdmission.student_name_bn}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-[#172033]">{viewingAdmission.student_name_bn}</div>
                  <div className="text-[#64748B] font-mono text-[11px]">{viewingAdmission.student_name_en}</div>
                  {sanitizeHttpUrl(resolveStorageUrl(viewingAdmission.student_photo_url)) && (
                    <a
                      href={sanitizeHttpUrl(resolveStorageUrl(viewingAdmission.student_photo_url))!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#15803D] hover:underline text-[11px] font-semibold mt-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>পূর্ণাঙ্গ ছবি দেখুন</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className={`${erpSubCard} p-3.5 space-y-1.5`}>
                <div className="text-[#15803D] font-bold uppercase tracking-wider text-[10px]">শিক্ষার্থীর তথ্য</div>
                <div><span className="text-[#64748B]">নাম (বাংলা):</span> <span className="font-semibold text-[#172033]">{viewingAdmission.student_name_bn}</span></div>
                <div><span className="text-[#64748B]">Name (English):</span> <span className="font-semibold text-[#172033]">{viewingAdmission.student_name_en}</span></div>
                <div><span className="text-[#64748B]">আবেদিত শ্রেণি:</span> <span className="font-bold text-[#17203D]">{viewingAdmission.applying_for_class}</span></div>
                <div><span className="text-[#64748B]">শাখা/বিভাগ:</span> <span className="text-[#172033]">{viewingAdmission.desired_stream || 'সাধারণ'}</span></div>
                <div><span className="text-[#64748B]">লিঙ্গ:</span> <span className="text-[#172033] uppercase">{viewingAdmission.gender}</span></div>
                <div><span className="text-[#64748B]">জন্ম তারিখ:</span> <span className="font-mono text-[#172033] tabular-nums">{viewingAdmission.date_of_birth || '—'}</span></div>
                <div><span className="text-[#64748B]">জন্ম নিবন্ধন:</span> <span className="font-mono text-[#172033] tabular-nums">{viewingAdmission.birth_registration_no || '—'}</span></div>
              </div>

              <div className={`${erpSubCard} p-3.5 space-y-1.5`}>
                <div className="text-[#15803D] font-bold uppercase tracking-wider text-[10px]">অভিভাবক ও যোগাযোগ</div>
                <div><span className="text-[#64748B]">অভিভাবক / পিতা:</span> <span className="text-[#172033]">{viewingAdmission.guardian_name || viewingAdmission.father_name || '—'}</span></div>
                <div><span className="text-[#64748B]">মাতার নাম:</span> <span className="text-[#172033]">{viewingAdmission.mother_name || '—'}</span></div>
                <div><span className="text-[#64748B]">অভিভাবক ফোন:</span> <span className="font-mono text-[#15803D] font-bold tabular-nums">{viewingAdmission.guardian_phone}</span></div>
                <div><span className="text-[#64748B]">শিক্ষাবর্ষ ও পেমেন্ট:</span> <span className="font-mono text-[#172033] tabular-nums">{viewingAdmission.academic_year || 2026} · {(viewingAdmission.payment_status || 'unpaid').toUpperCase()}</span></div>
                <div><span className="text-[#64748B]">ঠিকানা:</span> <span className="text-[#172033]">{viewingAdmission.present_address || '—'}</span></div>
                <div><span className="text-[#64748B]">পূর্ববর্তী বিদ্যালয়:</span> <span className="text-[#172033]">{viewingAdmission.previous_school_name || '—'}</span></div>
                <div><span className="text-[#64748B]">পূর্ববর্তী GPA:</span> <span className="font-mono text-[#172033] tabular-nums">{viewingAdmission.previous_exam_gpa || '—'}</span></div>
              </div>
            </div>

            {(viewingAdmission.birth_certificate_url ||
              (Array.isArray(viewingAdmission.extra_documents) && viewingAdmission.extra_documents.length > 0)) && (
              <div className={`${erpSubCard} p-3.5 space-y-2 text-xs`}>
                <div className="text-[#64748B] font-bold uppercase tracking-wider text-[10px]">দাখিলকৃত প্রাইভেট ডকুমেন্ট</div>
                <div className="flex flex-wrap gap-2">
                  {viewingAdmission.birth_certificate_url && (
                    <button
                      type="button"
                      onClick={() => handleOpenAdmissionPrivateDoc(viewingAdmission.birth_certificate_url, viewingAdmission.id)}
                      className={erpBtnSecondary}
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>জন্ম নিবন্ধন সনদ দেখুন</span>
                    </button>
                  )}
                  {Array.isArray(viewingAdmission.extra_documents) &&
                    viewingAdmission.extra_documents.map((docItem: any, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleOpenAdmissionPrivateDoc(docItem.ref, viewingAdmission.id)}
                        className={erpBtnSecondary}
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{docItem.fileName || docItem.title || 'সহায়ক নথি'}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className={`${erpSubCard} p-4 space-y-3 text-xs border border-[#E2E8F0]`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#172033] flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-[#15803D]" />
                  <span>ভর্তি আবেদন ফি ও অনলাইন পেমেন্ট যাচাই (বিকাশ / নগদ / উপায় / রকেট)</span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                    viewingAdmission.payment_status === 'paid'
                      ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                      : viewingAdmission.payment_status === 'pending'
                      ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
                      : viewingAdmission.payment_status === 'failed'
                      ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                  }`}
                >
                  {viewingAdmission.payment_status === 'paid'
                    ? 'যাচাইকৃত (Paid)'
                    : viewingAdmission.payment_status === 'pending'
                    ? 'TrxID যাচাই বাকি (Pending)'
                    : viewingAdmission.payment_status === 'failed'
                    ? 'ভুল TrxID / বাতিল (Failed)'
                    : 'স্কুল অফিসে দেয় (Unpaid)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white rounded-lg border border-[#E2E8F0] p-3">
                <div>
                  <div className="text-[10px] text-[#64748B] font-bold uppercase">পেমেন্ট মাধ্যম</div>
                  <div className="font-semibold text-[#172033] mt-0.5">
                    {viewingAdmission.payment_method === 'bkash'
                      ? 'বিকাশ (bKash)'
                      : viewingAdmission.payment_method === 'nagad'
                      ? 'নগদ (Nagad)'
                      : viewingAdmission.payment_method === 'upay'
                      ? 'উপায় (Upay)'
                      : viewingAdmission.payment_method === 'rocket'
                      ? 'রকেট (Rocket)'
                      : 'স্কুল অফিস'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#64748B] font-bold uppercase">আবেদন ফি</div>
                  <div className="font-mono font-bold text-[#172033] tabular-nums mt-0.5">
                    ৳{Number(viewingAdmission.payment_amount || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#64748B] font-bold uppercase">প্রেরক নম্বর</div>
                  <div className="font-mono font-semibold text-[#172033] tabular-nums mt-0.5">
                    {viewingAdmission.payment_sender_number || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#64748B] font-bold uppercase">Transaction ID (TrxID)</div>
                  <div className="font-mono font-bold text-[#0F2C59] mt-0.5 break-all">
                    {viewingAdmission.transaction_id || '—'}
                  </div>
                </div>
              </div>

              {viewingAdmission.paid_at && (
                <div className="text-[11px] text-[#15803D] font-medium">
                  পেমেন্ট যাচাইয়ের সময়: {new Date(viewingAdmission.paid_at).toLocaleString('bn-BD')}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                <div className="sm:w-40">
                  <label className="sr-only" htmlFor="verify-admission-fee-amount">
                    যাচাইকৃত ফি (BDT)
                  </label>
                  <input
                    id="verify-admission-fee-amount"
                    type="number"
                    min={0}
                    value={
                      paymentFeeDraft && paymentFeeDraft.id === viewingAdmission.id
                        ? paymentFeeDraft.amount
                        : String(viewingAdmission.payment_amount || '')
                    }
                    onChange={(e) =>
                      setPaymentFeeDraft({ id: viewingAdmission.id, amount: e.target.value })
                    }
                    placeholder="ফি (৳)"
                    className={`${erpInput} font-mono tabular-nums`}
                  />
                </div>
                <button
                  type="button"
                  disabled={isVerifyingAdmissionPayment}
                  onClick={() => {
                    const rawAmount =
                      paymentFeeDraft && paymentFeeDraft.id === viewingAdmission.id
                        ? paymentFeeDraft.amount
                        : String(viewingAdmission.payment_amount || '');
                    const parsed = rawAmount.trim() !== '' ? Number(rawAmount) : undefined;
                    handleVerifyAdmissionPayment(
                      viewingAdmission.id,
                      'mark_paid',
                      Number.isFinite(parsed) ? parsed : undefined,
                      viewingAdmission.review_notes
                    );
                  }}
                  className={erpBtnPrimary}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isVerifyingAdmissionPayment ? 'যাচাই হচ্ছে...' : 'পেমেন্ট যাচাই সম্পন্ন (Paid)'}</span>
                </button>
                <button
                  type="button"
                  disabled={isVerifyingAdmissionPayment}
                  onClick={() =>
                    handleVerifyAdmissionPayment(
                      viewingAdmission.id,
                      'mark_failed',
                      undefined,
                      viewingAdmission.review_notes
                    )
                  }
                  className={erpBtnDanger}
                >
                  ভুল TrxID / বাতিল (Failed)
                </button>
                <button
                  type="button"
                  disabled={isVerifyingAdmissionPayment}
                  onClick={() =>
                    handleVerifyAdmissionPayment(
                      viewingAdmission.id,
                      'mark_unpaid',
                      undefined,
                      viewingAdmission.review_notes
                    )
                  }
                  className={erpBtnSecondary}
                >
                  অপরিশোধিত (Unpaid)
                </button>
              </div>
              <p className="text-[11px] text-[#64748B]">
                টিপস: ভুল TrxID বা বাতিল (Failed) চিহ্নিত করার আগে নিচের অফিসিয়াল রিভিউ নোটে কারণ লিখুন, যাতে অভিভাবক স্ট্যাটাস চেক করে সঠিক TrxID পুনরায় জমা দিতে পারেন।
              </p>
            </div>

            <div className={`${erpSubCard} p-4 space-y-3 text-xs`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="font-bold text-[#172033]">আবেদন স্ট্যাটাস পরিবর্তন:</div>
                <select
                  value={viewingAdmission.status || 'submitted'}
                  onChange={(e) => handleUpdateAdmissionStatus(viewingAdmission.id, e.target.value, viewingAdmission.review_notes)}
                  className={erpSelect}
                >
                  <option value="submitted">দাখিলকৃত (Submitted)</option>
                  <option value="under_review">পর্যালোচনাধীন (Under Review)</option>
                  <option value="verified">যাচাইকৃত (Verified)</option>
                  <option value="payment_pending">ফি অপেক্ষমাণ (Payment Pending)</option>
                  <option value="approved">অনুমোদিত (Approved)</option>
                  <option value="enrolled">ভর্তি সম্পন্ন (Enrolled)</option>
                  <option value="rejected">বাতিল (Rejected)</option>
                </select>
              </div>

              <div>
                <label className={erpLabel}>অফিসিয়াল মন্তব্য / রিভিউ নোট:</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={viewingAdmission.review_notes || ''}
                    onChange={(e) => setViewingAdmission({ ...viewingAdmission, review_notes: e.target.value })}
                    placeholder="যেমন: কাগজপত্র সঠিক আছে..."
                    className={`flex-1 ${erpInput}`}
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateAdmissionStatus(viewingAdmission.id, viewingAdmission.status, viewingAdmission.review_notes)}
                    className={erpBtnSecondary}
                  >
                    নোট সংরক্ষণ
                  </button>
                  <button
                    type="button"
                    disabled={isApprovingAdmission}
                    onClick={() => handleRejectAdmission(viewingAdmission.id, viewingAdmission.review_notes)}
                    className={erpBtnDanger}
                  >
                    বাতিল করুন (Reject)
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                <div className="font-bold text-[#15803D]">চূড়ান্ত ভর্তি অনুমোদন ও স্টুডেন্ট আইডি/রোল/চালান তৈরি:</div>
                <label className="flex items-center gap-2 cursor-pointer text-[11px] font-medium text-[#172033]">
                  <input
                    type="checkbox"
                    checked={autoCreateStudentLogin}
                    onChange={(e) => setAutoCreateStudentLogin(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#15803D] focus:ring-[#15803D]"
                  />
                  <span>অ্যাপ্রুভ করার সাথে সাথে স্টুডেন্ট পোর্টাল লগইন (Student ID + পাসওয়ার্ড) অটো তৈরি করুন</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    min={0}
                    value={admissionFeeInput}
                    onChange={(e) => setAdmissionFeeInput(e.target.value)}
                    placeholder="ভর্তি ফি (BDT)"
                    className={`sm:w-32 ${erpInput} font-mono tabular-nums`}
                  />
                  <input
                    type="number"
                    min={1}
                    value={admissionRollInput}
                    onChange={(e) => setAdmissionRollInput(e.target.value)}
                    placeholder="রোল (ঐচ্ছিক)"
                    className={`sm:w-36 ${erpInput} font-mono tabular-nums`}
                  />
                  <button
                    type="button"
                    disabled={isApprovingAdmission}
                    onClick={() =>
                      handleApproveAdmissionAndEnroll(viewingAdmission.id, {
                        autoCreatePortalAccount: autoCreateStudentLogin,
                      })
                    }
                    className={`flex-1 ${erpBtnPrimary}`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isApprovingAdmission ? 'প্রক্রিয়াকরণ হচ্ছে...' : 'অনুমোদন ও ভর্তি সম্পন্ন'}</span>
                  </button>
                </div>

                {lastApprovedCredentials && lastApprovedCredentials.admissionId === viewingAdmission.id && (
                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-[#15803D] flex items-center gap-1.5 text-xs">
                        <KeyRound className="w-4 h-4 shrink-0" />
                        <span>স্বয়ংক্রিয় স্টুডেন্ট পোর্টাল লগইন তথ্য (একবার দেখানো হচ্ছে)</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const creds = lastApprovedCredentials;
                          if (!creds) return;
                          const text = `Student ID: ${creds.studentCode}\nPortal Login: /portal/login\nEmail / ID: ${creds.email}\nTemporary Password: ${creds.temporaryPassword}`;
                          try {
                            await navigator.clipboard.writeText(text);
                            setCopiedStudentCreds(true);
                            setTimeout(() => setCopiedStudentCreds(false), 2500);
                          } catch {
                            showToast('কপি করা যায়নি, অনুগ্রহ করে হাতে লিখে সংরক্ষণ করুন');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#BBF7D0] text-[#15803D] hover:bg-[#DCFCE7] text-[11px] font-bold cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedStudentCreds ? 'কপি হয়েছে!' : 'কপি করুন'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] bg-white rounded-lg border border-[#DCFCE7] p-2.5">
                      <div>
                        <div className="text-[#64748B]">Student ID (লগইন আইডি)</div>
                        <div className="font-mono font-bold text-[#172033] select-all">
                          {lastApprovedCredentials.studentCode}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#64748B]">পোর্টাল ইমেইল</div>
                        <div className="font-mono font-semibold text-[#172033] break-all select-all">
                          {lastApprovedCredentials.email}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#64748B]">অস্থায়ী পাসওয়ার্ড</div>
                        <div className="font-mono font-bold text-[#0F2C59] select-all">
                          {lastApprovedCredentials.temporaryPassword}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#166534]">
                      অভিভাবক বা শিক্ষার্থী <span className="font-mono font-bold">/portal/login</span> পেজে সরাসরি{' '}
                      <span className="font-mono font-bold">{lastApprovedCredentials.studentCode}</span> অথবা উপরের ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করতে পারবেন। নিরাপত্তার জন্য রসিদ প্রিন্টের সময় এটি হস্তান্তর করুন।
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center gap-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeletingAdmission(viewingAdmission)}
                className="text-[#DC2626] hover:underline text-xs font-semibold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>আবেদন মুছে ফেলুন</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewingAdmission(null);
                  setLastApprovedCredentials(null);
                }}
                className={erpBtnSecondary}
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Delete Admission Modal */}
      {deletingAdmission && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">ভর্তি আবেদন মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B]">আপনি কি নিশ্চিতভাবে এই ভর্তি আবেদনপত্রটি স্থায়ীভাবে মুছে ফেলতে চান?</p>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">{deletingAdmission.student_name_bn} ({deletingAdmission.student_name_en})</div>
              <div className="text-[11px] text-[#64748B] mt-1">
                ট্র্যাকিং: <span className="font-mono font-bold text-[#15803D]">{deletingAdmission.application_no}</span> · {deletingAdmission.applying_for_class}
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingAdmission(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteAdmission(deletingAdmission.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. View Contact Message Modal */}
      {viewingMessage && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#15803D]" />
                <h3 className="text-base font-bold text-[#172033]">প্রাপ্ত বার্তা পর্যালোচনা</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingMessage(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className={`${erpSubCard} p-3.5 space-y-1`}>
                <div><span className="text-[#64748B]">প্রেরকের নাম:</span> <span className="font-bold text-[#172033]">{viewingMessage.sender_name}</span></div>
                <div><span className="text-[#64748B]">ইমেইল:</span> <span className="text-[#172033] break-all">{viewingMessage.sender_email}</span></div>
                <div><span className="text-[#64748B]">ফোন নম্বর:</span> <span className="font-mono text-[#15803D]">{viewingMessage.sender_phone || '—'}</span></div>
                <div><span className="text-[#64748B]">সময়:</span> <span className="font-mono text-[#64748B] tabular-nums">{viewingMessage.created_at ? new Date(viewingMessage.created_at).toLocaleString('bn-BD') : '—'}</span></div>
              </div>
              <div>
                <div className="text-[#64748B] mb-1 font-semibold">বিষয়:</div>
                <div className={`${erpSubCard} p-2.5 text-[#172033] font-bold`}>{viewingMessage.subject}</div>
              </div>
              <div>
                <div className="text-[#64748B] mb-1 font-semibold">বার্তার বিবরণ:</div>
                <div className={`${erpSubCard} p-3 text-[#172033] whitespace-pre-wrap leading-relaxed`}>{viewingMessage.message}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => handleToggleMessageStatus(viewingMessage.id, viewingMessage.status)}
                className={viewingMessage.status === 'unread' ? erpBtnPrimary : erpBtnSecondary}
              >
                {viewingMessage.status === 'unread' ? 'পঠিত হিসেবে চিহ্নিত করুন' : 'অপঠিত চিহ্নিত করুন'}
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDeletingMessage(viewingMessage)} className={erpBtnDanger}>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
                <button type="button" onClick={() => setViewingMessage(null)} className={erpBtnSecondary}>বন্ধ করুন</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 13. Delete Contact Message Modal */}
      {deletingMessage && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">বার্তা মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B]">আপনি কি নিশ্চিতভাবে এই বার্তাটি মুছে ফেলতে চান?</p>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">প্রেরক: {deletingMessage.sender_name}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5 truncate">বিষয়: {deletingMessage.subject}</div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingMessage(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteMessage(deletingMessage.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. Add Download Modal */}
      {isDownloadModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Download className="w-4 h-4 text-[#15803D]" />
                <span>নতুন ডাউনলোড ফাইল যুক্ত করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDownloadModalOpen(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDownload} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>ফাইলের নাম / শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={downloadForm.title_bn}
                  onChange={(e) => setDownloadForm({ ...downloadForm, title_bn: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div>
                <label className={erpLabel}>File Title (English)</label>
                <input
                  type="text"
                  value={downloadForm.title_en}
                  onChange={(e) => setDownloadForm({ ...downloadForm, title_en: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ক্যাটাগরি *</label>
                  <select
                    value={downloadForm.category}
                    onChange={(e: any) => setDownloadForm({ ...downloadForm, category: e.target.value })}
                    className={`w-full ${erpSelect}`}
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
                  <label className={erpLabel}>ফাইল টাইপ</label>
                  <input
                    type="text"
                    value={downloadForm.file_type}
                    onChange={(e) => setDownloadForm({ ...downloadForm, file_type: e.target.value })}
                    className={`${erpInput} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={erpLabel}>ফাইল আপলোড বা ডাউনলোড লিংক *</label>
                <div className="mb-2">
                  <label className={`${erpBtnSecondary} cursor-pointer`}>
                    {isUploadingDownloadDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isUploadingDownloadDoc ? 'আপলোড হচ্ছে...' : 'PDF/ফাইল আপলোড'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,image/*"
                      className="hidden"
                      disabled={isUploadingDownloadDoc}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsUploadingDownloadDoc(true);
                        try {
                          const res = await uploadDocumentToStorage(file, 'downloads');
                          setDownloadForm((prev) => ({
                            ...prev,
                            file_url: res.publicUrl,
                            file_size_bytes: res.sizeBytes,
                            file_type: res.contentType,
                          }));
                          showToast('ডকুমেন্ট স্টোরেজে আপলোড হয়েছে');
                        } catch (err: any) {
                          showToast('ফাইল আপলোড ব্যর্থ: ' + (err?.message || ''));
                        } finally {
                          setIsUploadingDownloadDoc(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={downloadForm.file_url}
                  onChange={(e) => setDownloadForm({ ...downloadForm, file_url: e.target.value })}
                  placeholder="https://..."
                  className={`${erpInput} font-mono`}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsDownloadModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 15. Edit Download Modal */}
      {editingDownload && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>ডাউনলোড ফাইলের তথ্য সম্পাদনা</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingDownload(null)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateDownload} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>ফাইলের নাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={editingDownload.title_bn}
                  onChange={(e) => setEditingDownload({ ...editingDownload, title_bn: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div>
                <label className={erpLabel}>File Title (English)</label>
                <input
                  type="text"
                  value={editingDownload.title_en || ''}
                  onChange={(e) => setEditingDownload({ ...editingDownload, title_en: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ক্যাটাগরি *</label>
                  <select
                    value={editingDownload.category}
                    onChange={(e: any) => setEditingDownload({ ...editingDownload, category: e.target.value })}
                    className={`w-full ${erpSelect}`}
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
                  <label className={erpLabel}>ফাইল টাইপ</label>
                  <input
                    type="text"
                    value={editingDownload.file_type || 'application/pdf'}
                    onChange={(e) => setEditingDownload({ ...editingDownload, file_type: e.target.value })}
                    className={`${erpInput} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={erpLabel}>ডাউনলোড লিংক *</label>
                <input
                  type="text"
                  required
                  value={editingDownload.file_url}
                  onChange={(e) => setEditingDownload({ ...editingDownload, file_url: e.target.value })}
                  className={`${erpInput} font-mono`}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingDownload(null)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>আপডেট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 16. Delete Download Modal */}
      {deletingDownload && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">ফাইল মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <p className="text-xs text-[#64748B]">আপনি কি নিশ্চিতভাবে এই ডকুমেন্টটি মুছে ফেলতে চান?</p>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">{deletingDownload.title_bn}</div>
              <div className="text-[11px] text-[#64748B] mt-1 uppercase font-mono">{deletingDownload.category}</div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingDownload(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteDownload(deletingDownload.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>স্থায়ীভাবে মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 17. Add / Edit / Delete News Modals */}
      {isNewsModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#15803D]" />
                <span>নতুন সংবাদ প্রকাশ করুন</span>
              </h3>
              <button type="button" onClick={() => setIsNewsModalOpen(false)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNews} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>সংবাদের শিরোনাম (বাংলায়) *</label>
                <input type="text" required value={newsForm.title_bn} onChange={(e) => setNewsForm({ ...newsForm, title_bn: e.target.value })} className={erpInput} />
              </div>
              <div>
                <label className={erpLabel}>সংক্ষিপ্ত সারাংশ</label>
                <input type="text" value={newsForm.summary_bn} onChange={(e) => setNewsForm({ ...newsForm, summary_bn: e.target.value })} className={erpInput} />
              </div>
              <div>
                <label className={erpLabel}>সংবাদের বিস্তারিত বিষয়বস্তু *</label>
                <textarea required rows={4} value={newsForm.content_bn} onChange={(e) => setNewsForm({ ...newsForm, content_bn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsNewsModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>প্রকাশ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingNews && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>সংবাদ সম্পাদনা করুন</span>
              </h3>
              <button type="button" onClick={() => setEditingNews(null)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateNews} className="space-y-4 text-xs">
              <div>
                <label className={erpLabel}>সংবাদের শিরোনাম (বাংলায়) *</label>
                <input type="text" required value={editingNews.title_bn} onChange={(e) => setEditingNews({ ...editingNews, title_bn: e.target.value })} className={erpInput} />
              </div>
              <div>
                <label className={erpLabel}>সংক্ষিপ্ত সারাংশ</label>
                <input type="text" value={editingNews.summary_bn || ''} onChange={(e) => setEditingNews({ ...editingNews, summary_bn: e.target.value })} className={erpInput} />
              </div>
              <div>
                <label className={erpLabel}>সংবাদের বিস্তারিত বিষয়বস্তু *</label>
                <textarea required rows={4} value={editingNews.content_bn || ''} onChange={(e) => setEditingNews({ ...editingNews, content_bn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingNews(null)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>আপডেট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingNews && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">সংবাদ মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <div className={`${erpSubCard} p-3 text-xs font-bold text-[#172033]`}>{deletingNews.title_bn}</div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingNews(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteNews(deletingNews.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 18. Add / Edit / Delete Event Modals */}
      {isEventModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#15803D]" />
                <span>নতুন ইভেন্ট তালিকাভুক্ত করুন</span>
              </h3>
              <button type="button" onClick={() => setIsEventModalOpen(false)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ইভেন্টের নাম (বাংলায়) *</label>
                  <input type="text" required value={eventForm.title_bn} onChange={(e) => setEventForm({ ...eventForm, title_bn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Title (English)</label>
                  <input type="text" value={eventForm.title_en} onChange={(e) => setEventForm({ ...eventForm, title_en: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>শুরুর তারিখ *</label>
                  <input type="date" required value={eventForm.start_date} onChange={(e) => setEventForm({ ...eventForm, start_date: e.target.value })} className={`${erpInput} font-mono`} />
                </div>
                <div>
                  <label className={erpLabel}>সমাপ্তির তারিখ</label>
                  <input type="date" value={eventForm.end_date} onChange={(e) => setEventForm({ ...eventForm, end_date: e.target.value })} className={`${erpInput} font-mono`} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>স্থান (Location)</label>
                  <input type="text" value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>স্ট্যাটাস</label>
                  <select value={eventForm.status} onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })} className={`w-full ${erpSelect}`}>
                    <option value="scheduled">নির্ধারিত (Scheduled)</option>
                    <option value="ongoing">চলমান (Ongoing)</option>
                    <option value="completed">সম্পন্ন (Completed)</option>
                    <option value="cancelled">বাতিল (Cancelled)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={erpLabel}>বিবরণ</label>
                <textarea rows={3} value={eventForm.description_bn} onChange={(e) => setEventForm({ ...eventForm, description_bn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsEventModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>ইভেন্ট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingEvent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>ইভেন্ট সম্পাদনা করুন</span>
              </h3>
              <button type="button" onClick={() => setEditingEvent(null)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateEvent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ইভেন্টের নাম (বাংলায়) *</label>
                  <input type="text" required value={editingEvent.title_bn} onChange={(e) => setEditingEvent({ ...editingEvent, title_bn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Title (English)</label>
                  <input type="text" value={editingEvent.title_en || ''} onChange={(e) => setEditingEvent({ ...editingEvent, title_en: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>শুরুর তারিখ *</label>
                  <input type="date" required value={editingEvent.start_date} onChange={(e) => setEditingEvent({ ...editingEvent, start_date: e.target.value })} className={`${erpInput} font-mono`} />
                </div>
                <div>
                  <label className={erpLabel}>সমাপ্তির তারিখ</label>
                  <input type="date" value={editingEvent.end_date || ''} onChange={(e) => setEditingEvent({ ...editingEvent, end_date: e.target.value })} className={`${erpInput} font-mono`} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>স্থান (Location)</label>
                  <input type="text" value={editingEvent.location || ''} onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>স্ট্যাটাস</label>
                  <select value={editingEvent.status || 'scheduled'} onChange={(e) => setEditingEvent({ ...editingEvent, status: e.target.value })} className={`w-full ${erpSelect}`}>
                    <option value="scheduled">নির্ধারিত (Scheduled)</option>
                    <option value="ongoing">চলমান (Ongoing)</option>
                    <option value="completed">সম্পন্ন (Completed)</option>
                    <option value="cancelled">বাতিল (Cancelled)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={erpLabel}>বিবরণ</label>
                <textarea rows={3} value={editingEvent.description_bn || ''} onChange={(e) => setEditingEvent({ ...editingEvent, description_bn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingEvent(null)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>আপডেট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingEvent && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">ইভেন্ট মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">{deletingEvent.title_bn}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5 font-mono">{deletingEvent.start_date}</div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingEvent(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteEvent(deletingEvent.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 19. Testimonials Modals */}
      {isTestimonialModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <MessageSquareQuote className="w-4 h-4 text-[#15803D]" />
                <span>নতুন অভিভাবক মতামত যুক্ত করুন</span>
              </h3>
              <button type="button" onClick={() => setIsTestimonialModalOpen(false)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTestimonial} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>অভিভাবকের নাম (বাংলায়) *</label>
                  <input type="text" required value={testimonialForm.authorBn} onChange={(e) => setTestimonialForm({ ...testimonialForm, authorBn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Name (English)</label>
                  <input type="text" value={testimonialForm.authorEn} onChange={(e) => setTestimonialForm({ ...testimonialForm, authorEn: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>পরিচয় / পদবি (বাংলায়) *</label>
                  <input type="text" required value={testimonialForm.roleBn} onChange={(e) => setTestimonialForm({ ...testimonialForm, roleBn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Role (English)</label>
                  <input type="text" value={testimonialForm.roleEn} onChange={(e) => setTestimonialForm({ ...testimonialForm, roleEn: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div>
                <label className={erpLabel}>মূল্যায়ন / মতামত (বাংলায়) *</label>
                <textarea required rows={3} value={testimonialForm.quoteBn} onChange={(e) => setTestimonialForm({ ...testimonialForm, quoteBn: e.target.value })} className={erpTextarea} />
              </div>
              <div>
                <label className={erpLabel}>Testimonial Quote (English)</label>
                <textarea rows={2} value={testimonialForm.quoteEn} onChange={(e) => setTestimonialForm({ ...testimonialForm, quoteEn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ক্রম (Order)</label>
                  <input type="number" min={1} value={testimonialForm.order} onChange={(e) => setTestimonialForm({ ...testimonialForm, order: Number(e.target.value) || 1 })} className={`${erpInput} font-mono`} />
                </div>
                <div>
                  <label className={erpLabel}>প্রকাশের অবস্থা</label>
                  <select value={testimonialForm.status} onChange={(e) => setTestimonialForm({ ...testimonialForm, status: e.target.value as 'published' | 'draft' })} className={`w-full ${erpSelect}`}>
                    <option value="published">প্রকাশিত (Published)</option>
                    <option value="draft">ড্রাফট (Draft)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsTestimonialModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingTestimonial && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-lg p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#15803D]" />
                <span>অভিভাবক মতামত সম্পাদনা</span>
              </h3>
              <button type="button" onClick={() => setEditingTestimonial(null)} className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateTestimonial} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>অভিভাবকের নাম (বাংলায়) *</label>
                  <input type="text" required value={editingTestimonial.authorBn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorBn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Name (English)</label>
                  <input type="text" value={editingTestimonial.authorEn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorEn: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>পরিচয় (বাংলায়) *</label>
                  <input type="text" required value={editingTestimonial.roleBn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, roleBn: e.target.value })} className={erpInput} />
                </div>
                <div>
                  <label className={erpLabel}>Role (English)</label>
                  <input type="text" value={editingTestimonial.roleEn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, roleEn: e.target.value })} className={erpInput} />
                </div>
              </div>
              <div>
                <label className={erpLabel}>মতামত (বাংলায়) *</label>
                <textarea required rows={3} value={editingTestimonial.quoteBn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, quoteBn: e.target.value })} className={erpTextarea} />
              </div>
              <div>
                <label className={erpLabel}>Quote (English)</label>
                <textarea rows={2} value={editingTestimonial.quoteEn} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, quoteEn: e.target.value })} className={erpTextarea} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={erpLabel}>ক্রম (Order)</label>
                  <input type="number" min={1} value={editingTestimonial.order} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, order: Number(e.target.value) || 1 })} className={`${erpInput} font-mono`} />
                </div>
                <div>
                  <label className={erpLabel}>অবস্থা</label>
                  <select value={editingTestimonial.status} onChange={(e) => setEditingTestimonial({ ...editingTestimonial, status: e.target.value as 'published' | 'draft' | 'archived' })} className={`w-full ${erpSelect}`}>
                    <option value="published">প্রকাশিত (Published)</option>
                    <option value="draft">ড্রাফট (Draft)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setEditingTestimonial(null)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" className={erpBtnPrimary}>আপডেট সংরক্ষণ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingTestimonial && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center gap-2.5 text-[#DC2626]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-bold text-[#172033]">মতামত মুছে ফেলার নিশ্চয়তা</h4>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-xs font-bold text-[#172033]">{deletingTestimonial.authorBn}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">{deletingTestimonial.quoteBn}</div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setDeletingTestimonial(null)} className={erpBtnSecondary}>বাতিল</button>
              <button type="button" onClick={() => handleExecuteDeleteTestimonial(deletingTestimonial.id)} className={erpBtnDanger}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
