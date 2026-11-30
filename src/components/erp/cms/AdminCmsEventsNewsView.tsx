'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Calendar, Edit3, MessageSquareQuote, Newspaper, Plus, Trash2 } from 'lucide-react';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpBtnPrimary,
  erpCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatusBadge, getSemanticTone } from '../ui/ErpPrimitives';

export function AdminCmsEventsNewsView() {
  const {
    regularNewsArticles,
    setIsNewsModalOpen,
    setEditingNews,
    setDeletingNews,
    eventsList,
    setIsEventModalOpen,
    setEditingEvent,
    setDeletingEvent,
    parentTestimonials,
    setTestimonialForm,
    setIsTestimonialModalOpen,
    setEditingTestimonial,
    setDeletingTestimonial,
    handleToggleTestimonialPublish,
    handleMoveTestimonial,
  } = useAdminPortal();

  return (
    <div className="space-y-8">
      <PageHeader
        title="ইভেন্ট, সংবাদ ও অভিভাবক মতামত"
        description="একাডেমিক ইভেন্ট সূচি, বিদ্যালয় সংবাদ ও অভিভাবকদের অনুমোদিত মতামত পরিচালনা করুন।"
      />

      {/* Events Section */}
      <section className="space-y-4">
        <div className={`${erpCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div>
            <h2 className="text-sm font-bold text-[#172033] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#15803D]" />
              <span>বার্ষিক অনুষ্ঠান ও একাডেমিক ইভেন্ট ({eventsList.length})</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">পুরস্কার বিতরণী, খেলাধুলা ও সাংস্কৃতিক অনুষ্ঠান সূচি</p>
          </div>
          <button type="button" onClick={() => setIsEventModalOpen(true)} className={erpBtnPrimary}>
            <Plus className="w-4 h-4" />
            <span>নতুন ইভেন্ট যুক্ত করুন</span>
          </button>
        </div>

        {eventsList.length === 0 ? (
          <EmptyState icon={Calendar} title="কোনো ইভেন্ট তালিকাভুক্ত নেই" description="নতুন ইভেন্ট যুক্ত করতে উপরের বাটনে ক্লিক করুন।" />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>ইভেন্টের নাম</th>
                  <th className={erpTh}>তারিখ</th>
                  <th className={erpTh}>স্থান</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {eventsList.map((ev) => (
                  <tr key={ev.id} className={erpTr}>
                    <td className={`${erpTd} font-semibold text-[#172033]`}>{ev.title_bn}</td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                      {ev.start_date} {ev.end_date ? `– ${ev.end_date}` : ''}
                    </td>
                    <td className={erpTd}>{ev.location || 'বিদ্যালয় মাঠ'}</td>
                    <td className={erpTd}>
                      <StatusBadge tone={getSemanticTone(ev.status)}>{ev.status || 'scheduled'}</StatusBadge>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setEditingEvent({ ...ev })} className={erpBtnGhost} title="সম্পাদনা">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingEvent(ev)} className={erpBtnDangerSoft} title="মুছুন">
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
      </section>

      {/* News Section */}
      <section className="space-y-4">
        <div className={`${erpCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div>
            <h2 className="text-sm font-bold text-[#172033] flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#15803D]" />
              <span>বিদ্যালয় সংবাদ ও প্রেস বিজ্ঞপ্তি ({regularNewsArticles.length})</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">জাতীয় দিবস, বার্ষিক ক্রীড়া ও প্রাতিষ্ঠানিক অর্জন</p>
          </div>
          <button type="button" onClick={() => setIsNewsModalOpen(true)} className={erpBtnPrimary}>
            <Plus className="w-4 h-4" />
            <span>নতুন সংবাদ তৈরি করুন</span>
          </button>
        </div>

        {regularNewsArticles.length === 0 ? (
          <EmptyState icon={Newspaper} title="কোনো সংবাদ তালিকাভুক্ত নেই" description="নতুন সংবাদ প্রকাশ করতে উপরের বাটনে ক্লিক করুন।" />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>শিরোনাম</th>
                  <th className={erpTh}>সারাংশ</th>
                  <th className={erpTh}>তারিখ</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {regularNewsArticles.map((item) => (
                  <tr key={item.id} className={erpTr}>
                    <td className={`${erpTd} font-semibold text-[#172033] max-w-xs truncate`}>{item.title_bn}</td>
                    <td className={`${erpTd} text-[#64748B] max-w-md truncate`}>{item.summary_bn || item.content_bn}</td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                      {item.published_at ? new Date(item.published_at).toLocaleDateString('bn-BD') : '—'}
                    </td>
                    <td className={erpTd}>
                      <StatusBadge tone={getSemanticTone(item.status || 'published')}>
                        {item.status || 'published'}
                      </StatusBadge>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setEditingNews({ ...item })} className={erpBtnGhost} title="সম্পাদনা">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingNews(item)} className={erpBtnDangerSoft} title="মুছুন">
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
      </section>

      {/* Parent Testimonials Section */}
      <section className="space-y-4">
        <div className={`${erpCard} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div>
            <h2 className="text-sm font-bold text-[#172033] flex items-center gap-2">
              <MessageSquareQuote className="w-4 h-4 text-[#15803D]" />
              <span>অভিভাবকদের মতামত ({parentTestimonials.length})</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">প্রকৃত অভিভাবকদের অনুমোদিত মতামত প্রকাশ ও ক্রম নিয়ন্ত্রণ করুন</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTestimonialForm((prev) => ({ ...prev, order: parentTestimonials.length + 1 }));
              setIsTestimonialModalOpen(true);
            }}
            className={erpBtnPrimary}
          >
            <Plus className="w-4 h-4" />
            <span>নতুন মতামত যুক্ত করুন</span>
          </button>
        </div>

        {parentTestimonials.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title="কোনো অভিভাবক মতামত যুক্ত করা হয়নি" />
        ) : (
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>ক্রম</th>
                  <th className={erpTh}>অভিভাবক</th>
                  <th className={erpTh}>মতামত</th>
                  <th className={erpTh}>অবস্থা</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {parentTestimonials.map((item, idx) => (
                  <tr key={item.id} className={erpTr}>
                    <td className={`${erpTd} font-mono whitespace-nowrap tabular-nums`}>
                      <div className="inline-flex items-center gap-1">
                        <span className="font-bold text-[#15803D] w-5">#{idx + 1}</span>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveTestimonial(idx, 'up')}
                          className="p-1 text-[#64748B] hover:text-[#172033] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === parentTestimonials.length - 1}
                          onClick={() => handleMoveTestimonial(idx, 'down')}
                          className="p-1 text-[#64748B] hover:text-[#172033] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{item.authorBn}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {item.roleBn}{item.relationBn ? ` · ${item.relationBn}` : ''}
                      </div>
                    </td>
                    <td className={`${erpTd} max-w-md text-[#64748B]`}>
                      <p className="line-clamp-2">{item.quoteBn}</p>
                    </td>
                    <td className={erpTd}>
                      <button type="button" onClick={() => handleToggleTestimonialPublish(item)} className="cursor-pointer">
                        <StatusBadge tone={item.status === 'published' ? 'success' : 'neutral'}>
                          {item.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                        </StatusBadge>
                      </button>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setEditingTestimonial({ ...item })} className={erpBtnGhost} title="সম্পাদনা">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingTestimonial(item)} className={erpBtnDangerSoft} title="মুছুন">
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
      </section>
    </div>
  );
}
