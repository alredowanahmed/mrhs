'use client';

import React, { useState } from 'react';
import {
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Filter,
  Mail,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { CMS_ROLE_LABELS } from '@/lib/supabase/auth';
import { useAdminPortal } from '../AdminPortalContext';
import { sanitizeHttpUrl } from '@/lib/security/safe-url';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpSelect,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatusBadge } from '../ui/ErpPrimitives';

export function AdminCmsSystemView() {
  const {
    cmsSession,
    downloads,
    adminFilteredDownloads,
    downloadSearch,
    setDownloadSearch,
    downloadCategoryFilter,
    setDownloadCategoryFilter,
    setIsDownloadModalOpen,
    setEditingDownload,
    setDeletingDownload,
    inquiries,
    adminFilteredMessages,
    messageSearch,
    setMessageSearch,
    messageStatusFilter,
    setMessageStatusFilter,
    setViewingMessage,
    setDeletingMessage,
    handleToggleMessageStatus,
  } = useAdminPortal();

  const [sectionView, setSectionView] = useState<'downloads' | 'messages' | 'database'>('downloads');

  return (
    <div className="space-y-5">
      <PageHeader
        title="পাবলিক ওয়েবসাইট CMS ও ডাউনলোড"
        description="পাবলিক ডাউনলোড ও রুটিন/সিলেবাস, অভিভাবক যোগাযোগ বার্তা এবং ডাটাবেজ সংযোগ স্থিতি।"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSectionView('downloads')}
              className={sectionView === 'downloads' ? erpBtnPrimary : erpBtnSecondary}
            >
              <Download className="w-3.5 h-3.5" />
              <span>ডাউনলোড ({downloads.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionView('messages')}
              className={sectionView === 'messages' ? erpBtnPrimary : erpBtnSecondary}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>যোগাযোগ বার্তা ({inquiries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionView('database')}
              className={sectionView === 'database' ? erpBtnPrimary : erpBtnSecondary}
            >
              <Database className="w-3.5 h-3.5" />
              <span>ডাটাবেজ স্থিতি</span>
            </button>
          </div>
        }
      />

      {sectionView === 'downloads' && (
        <div className="space-y-4">
          <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between`}>
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={downloadSearch}
                  onChange={(e) => setDownloadSearch(e.target.value)}
                  placeholder="ফাইলের নাম বা বিষয়বস্তু দিয়ে খুঁজুন..."
                  className={`pl-9 ${erpInput}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <select
                  value={downloadCategoryFilter}
                  onChange={(e) => setDownloadCategoryFilter(e.target.value)}
                  className={erpSelect}
                >
                  <option value="all">সকল ক্যাটাগরি</option>
                  <option value="syllabus">সিলেবাস (Syllabus)</option>
                  <option value="routine">ক্লাস/পরীক্ষা রুটিন (Routine)</option>
                  <option value="calendar">ক্যালেন্ডার (Calendar)</option>
                  <option value="admission">ভর্তি নির্দেশিকা (Admission)</option>
                  <option value="form">অফিসিয়াল ফরম (Form)</option>
                  <option value="general">সাধারণ (General)</option>
                </select>
              </div>
            </div>
            <button type="button" onClick={() => setIsDownloadModalOpen(true)} className={erpBtnPrimary}>
              <Plus className="w-4 h-4" />
              <span>নতুন ফাইল যোগ করুন</span>
            </button>
          </div>

          {adminFilteredDownloads.length === 0 ? (
            <EmptyState icon={Download} title="কোনো ফাইল পাওয়া যায়নি" />
          ) : (
            <div className={erpTableWrap}>
              <table className={erpTable}>
                <thead className={erpThead}>
                  <tr>
                    <th className={erpTh}>ডকুমেন্ট / ফাইলের নাম</th>
                    <th className={erpTh}>ক্যাটাগরি</th>
                    <th className={erpTh}>টাইপ ও সাইজ</th>
                    <th className={erpTh}>ডাউনলোড</th>
                    <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                  </tr>
                </thead>
                <tbody>
                  {adminFilteredDownloads.map((d) => (
                    <tr key={d.id} className={erpTr}>
                      <td className={`${erpTd} max-w-md`}>
                        <div className="font-semibold text-[#172033]">{d.title_bn}</div>
                        {d.title_en && <div className="text-[11px] text-[#64748B] truncate">{d.title_en}</div>}
                      </td>
                      <td className={erpTd}>
                        <StatusBadge tone="neutral">{d.category}</StatusBadge>
                      </td>
                      <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                        {d.file_type || 'PDF'} · {(Number(d.file_size_bytes || 0) / (1024 * 1024)).toFixed(2)} MB
                      </td>
                      <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                        {d.download_count || 0} বার
                      </td>
                      <td className={`${erpTd} text-right`}>
                        <div className="inline-flex items-center gap-1">
                          {sanitizeHttpUrl(d.file_url) && (
                            <a href={sanitizeHttpUrl(d.file_url)!} target="_blank" rel="noopener noreferrer" className={erpBtnGhost} title="দেখুন">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button type="button" onClick={() => setEditingDownload({ ...d })} className={erpBtnGhost} title="সম্পাদনা">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeletingDownload(d)} className={erpBtnDangerSoft} title="মুছুন">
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

      {sectionView === 'messages' && (
        <div className="space-y-4">
          <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3`}>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={messageSearch}
                onChange={(e) => setMessageSearch(e.target.value)}
                placeholder="প্রেরকের নাম, ইমেইল, ফোন বা বিষয় দিয়ে খুঁজুন..."
                className={`pl-9 ${erpInput}`}
              />
            </div>
            <select
              value={messageStatusFilter}
              onChange={(e) => setMessageStatusFilter(e.target.value)}
              className={erpSelect}
            >
              <option value="all">সকল বার্তা</option>
              <option value="unread">অপঠিত (Unread)</option>
              <option value="read">পঠিত (Read)</option>
            </select>
          </div>

          {adminFilteredMessages.length === 0 ? (
            <EmptyState icon={Mail} title="কোনো বার্তা পাওয়া যায়নি" />
          ) : (
            <div className={erpTableWrap}>
              <table className={erpTable}>
                <thead className={erpThead}>
                  <tr>
                    <th className={erpTh}>প্রেরক</th>
                    <th className={erpTh}>ইমেইল ও ফোন</th>
                    <th className={erpTh}>বিষয় ও বার্তা</th>
                    <th className={erpTh}>তারিখ</th>
                    <th className={erpTh}>স্ট্যাটাস</th>
                    <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                  </tr>
                </thead>
                <tbody>
                  {adminFilteredMessages.map((m) => (
                    <tr key={m.id} className={erpTr}>
                      <td className={`${erpTd} font-semibold text-[#172033]`}>{m.sender_name}</td>
                      <td className={erpTd}>
                        <div className="text-[#64748B]">{m.sender_email}</div>
                        <div className="font-mono text-[#15803D] tabular-nums">{m.sender_phone || '—'}</div>
                      </td>
                      <td className={`${erpTd} max-w-md`}>
                        <div className="font-semibold text-[#172033]">{m.subject}</div>
                        <div className="text-[11px] text-[#64748B] line-clamp-1">{m.message}</div>
                      </td>
                      <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                        {m.created_at ? new Date(m.created_at).toLocaleDateString('bn-BD') : '—'}
                      </td>
                      <td className={erpTd}>
                        <button type="button" onClick={() => handleToggleMessageStatus(m.id, m.status)} className="cursor-pointer">
                          <StatusBadge tone={m.status === 'unread' ? 'warning' : 'neutral'}>
                            {m.status === 'unread' ? 'অপঠিত (Unread)' : 'পঠিত (Read)'}
                          </StatusBadge>
                        </button>
                      </td>
                      <td className={`${erpTd} text-right`}>
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setViewingMessage(m)} className={erpBtnGhost} title="বার্তা দেখুন">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeletingMessage(m)} className={erpBtnDangerSoft} title="মুছুন">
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

      {sectionView === 'database' && (
        <div className={`${erpCard} p-5 sm:p-6 space-y-5`}>
          <div>
            <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#15803D]" />
              <span>Supabase PostgreSQL আরকিটেকচার ও লাইভ সংযোগ</span>
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              সকল স্কিমা <code className="font-mono text-[#172033]">supabase/migrations/</code> এ সংজ্ঞায়িত এবং রো লেভেল সিকিউরিটি (RLS) দ্বারা সুরক্ষিত।
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className={`${erpSubCard} p-4 space-y-1.5 font-mono`}>
              <div className="font-sans font-bold text-[#172033] mb-2">সংযুক্ত কোর টেবিলসমূহ</div>
              {[
                'school_settings',
                'teachers',
                'students & student_enrollments',
                'exams, exam_subjects & exam_marks',
                'fee_invoices & payment_transactions',
                'attendance_records & attendance_corrections',
                'notices, gallery_media, public_downloads',
                'student_admissions & audit_logs',
              ].map((tbl) => (
                <div key={tbl} className="text-[#15803D]">✓ {tbl}</div>
              ))}
            </div>
            <div className={`${erpSubCard} p-4 space-y-2`}>
              <div className="font-bold text-[#172033]">সিস্টেম স্থিতি</div>
              <div>ডাটাবেজ সংযোগ: <span className="font-semibold text-[#15803D]">{isSupabaseConfigured ? 'Supabase PostgreSQL (Live)' : 'অসংযুক্ত'}</span></div>
              <div>RLS: <span className="font-semibold text-[#15803D]">সক্রিয় (Role-Based Access Control)</span></div>
              <div>Storage: <span className="font-semibold text-[#172033]">gallery, documents & private-student-docs</span></div>
              <div>বর্তমান সেশন: <span className="font-mono text-[#172033] break-all">{cmsSession?.user.email || '—'} ({cmsSession ? CMS_ROLE_LABELS[cmsSession.role] : '—'})</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
