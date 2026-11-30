'use client';

import React from 'react';
import { Edit3, FileText, Filter, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpBtnPrimary,
  erpCard,
  erpInput,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatusBadge } from '../ui/ErpPrimitives';

export function AdminCmsNoticesView() {
  const {
    adminFilteredNotices,
    noticeSearch,
    setNoticeSearch,
    noticeCategoryFilter,
    setNoticeCategoryFilter,
    setIsNoticeModalOpen,
    setEditingNotice,
    setDeletingNotice,
    handleToggleNoticePin,
    handleToggleNoticePublish,
  } = useAdminPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="বিজ্ঞপ্তি ও দাপ্তরিক সার্কুলার"
        description="ওয়েবসাইটের নোটিশ বোর্ড, পিনকৃত জরুরি ঘোষণা এবং পোর্টাল বিজ্ঞপ্তি পরিচালনা করুন।"
        actions={
          <button type="button" onClick={() => setIsNoticeModalOpen(true)} className={erpBtnPrimary}>
            <Plus className="w-4 h-4" />
            <span>নতুন বিজ্ঞপ্তি প্রকাশ</span>
          </button>
        }
      />

      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={noticeSearch}
            onChange={(e) => setNoticeSearch(e.target.value)}
            placeholder="বিজ্ঞপ্তির শিরোনাম বা বিবরণ দিয়ে খুঁজুন..."
            className={`pl-9 ${erpInput}`}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
          <select
            value={noticeCategoryFilter}
            onChange={(e) => setNoticeCategoryFilter(e.target.value)}
            className={`w-full sm:w-auto ${erpSelect}`}
          >
            <option value="all">সকল বিভাগ</option>
            <option value="academic">একাডেমিক (Academic)</option>
            <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
            <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
            <option value="administrative">প্রশাসনিক (Administrative)</option>
          </select>
        </div>
      </div>

      {adminFilteredNotices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="কোনো বিজ্ঞপ্তি পাওয়া যায়নি"
          description="অনুসন্ধানের শর্ত পরিবর্তন করুন অথবা নতুন বিজ্ঞপ্তি প্রকাশ করুন।"
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {adminFilteredNotices.map((n) => (
              <div key={n.id} className={`${erpCard} p-4 space-y-3`}>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span className="uppercase font-mono font-bold text-[#15803D]">{n.category}</span>
                  <span className="font-mono tabular-nums">
                    {n.published_at ? new Date(n.published_at).toLocaleDateString('bn-BD') : '—'}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#172033] leading-snug">{n.title_bn}</div>
                  {n.title_en && <div className="text-[11px] text-[#64748B] truncate mt-0.5">{n.title_en}</div>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleNoticePublish(n.id, n.status || 'published')}
                      className="cursor-pointer"
                    >
                      <StatusBadge tone={n.status === 'published' ? 'success' : 'neutral'}>
                        {n.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                      </StatusBadge>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleNoticePin(n.id, !!n.is_pinned)}
                      className="cursor-pointer"
                    >
                      <StatusBadge tone={n.is_pinned ? 'warning' : 'neutral'}>
                        <Star className={`w-3 h-3 mr-1 ${n.is_pinned ? 'fill-[#D97706]' : ''}`} />
                        {n.is_pinned ? 'Pinned' : 'Normal'}
                      </StatusBadge>
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setEditingNotice({ ...n })} className={erpBtnGhost} title="সম্পাদনা">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDeletingNotice(n)} className={erpBtnDangerSoft} title="মুছুন">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={`hidden md:block ${erpTableWrap}`}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>বিজ্ঞপ্তির শিরোনাম</th>
                  <th className={erpTh}>বিভাগ</th>
                  <th className={erpTh}>প্রকাশের তারিখ</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={erpTh}>পিন</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {adminFilteredNotices.map((n) => (
                  <tr key={n.id} className={erpTr}>
                    <td className={`${erpTd} max-w-md`}>
                      <div className="font-semibold text-[#172033] line-clamp-2">{n.title_bn}</div>
                      {n.title_en && <div className="text-[11px] text-[#64748B] truncate">{n.title_en}</div>}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone="neutral">{n.category}</StatusBadge>
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                      {n.published_at ? new Date(n.published_at).toLocaleDateString('bn-BD') : '—'}
                    </td>
                    <td className={erpTd}>
                      <button
                        type="button"
                        onClick={() => handleToggleNoticePublish(n.id, n.status || 'published')}
                        className="cursor-pointer"
                      >
                        <StatusBadge tone={n.status === 'published' ? 'success' : 'neutral'}>
                          {n.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                        </StatusBadge>
                      </button>
                    </td>
                    <td className={erpTd}>
                      <button
                        type="button"
                        onClick={() => handleToggleNoticePin(n.id, !!n.is_pinned)}
                        className="cursor-pointer"
                      >
                        <StatusBadge tone={n.is_pinned ? 'warning' : 'neutral'}>
                          <Star className={`w-3 h-3 mr-1 ${n.is_pinned ? 'fill-[#D97706]' : ''}`} />
                          {n.is_pinned ? 'Pinned' : 'Normal'}
                        </StatusBadge>
                      </button>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setEditingNotice({ ...n })} className={erpBtnGhost} title="সম্পাদনা">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingNotice(n)} className={erpBtnDangerSoft} title="মুছুন">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
