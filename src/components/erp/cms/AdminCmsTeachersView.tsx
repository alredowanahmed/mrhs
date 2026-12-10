'use client';

import React from 'react';
import Image from 'next/image';
import { Edit3, Filter, GraduationCap, Plus, Search, Smartphone, Trash2, Users } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatusBadge } from '../ui/ErpPrimitives';
import { AdminTeacherSubmissionsPanel } from './AdminTeacherSubmissionsPanel';

export function AdminCmsTeachersView() {
  const {
    teachers,
    adminFilteredTeachers,
    teacherSearch,
    setTeacherSearch,
    teacherDesignationFilter,
    setTeacherDesignationFilter,
    setIsTeacherModalOpen,
    setEditingTeacher,
    setDeletingTeacher,
    handleToggleTeacherActive,
    handleToggleTeacherPublish,
    showToast,
    loadAllDashboardData,
  } = useAdminPortal();

  const headCount = teachers.filter(
    (t) => t.designation_bn.includes('প্রধান শিক্ষক') && !t.designation_bn.includes('সহকারী')
  ).length;
  const assistantCount = teachers.filter((t) => t.designation_bn.includes('সহকারী')).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`শিক্ষক পরিষদ ও কর্মকর্তা ব্যবস্থাপনা (${teachers.length} জন)`}
        description="প্রকাশিত প্রোফাইলসমূহ মূল ওয়েবসাইট ও শিক্ষক পাতায় রিয়েল-টাইমে প্রদর্শিত হয়।"
        actions={
          <button type="button" onClick={() => setIsTeacherModalOpen(true)} className={erpBtnPrimary}>
            <Plus className="w-4 h-4" />
            <span>নতুন শিক্ষক যুক্ত করুন</span>
          </button>
        }
      />

      <AdminTeacherSubmissionsPanel
        onToast={showToast}
        onProfileApplied={() => loadAllDashboardData(false)}
      />

      {/* Search & Filter */}
      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between`}>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={teacherSearch}
            onChange={(e) => setTeacherSearch(e.target.value)}
            placeholder="নাম, মোবাইল বা ক্রমিক দিয়ে খুঁজুন..."
            className={`pl-9 ${erpInput}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#64748B] inline-flex items-center gap-1 font-semibold">
            <Filter className="w-3.5 h-3.5" />
            <span>ফিল্টার:</span>
          </span>
          <button
            type="button"
            onClick={() => setTeacherDesignationFilter('all')}
            className={teacherDesignationFilter === 'all' ? erpBtnPrimary : erpBtnSecondary}
          >
            সকল ({teachers.length})
          </button>
          <button
            type="button"
            onClick={() => setTeacherDesignationFilter('head')}
            className={teacherDesignationFilter === 'head' ? erpBtnPrimary : erpBtnSecondary}
          >
            প্রধান শিক্ষক ({headCount})
          </button>
          <button
            type="button"
            onClick={() => setTeacherDesignationFilter('assistant')}
            className={teacherDesignationFilter === 'assistant' ? erpBtnPrimary : erpBtnSecondary}
          >
            সহকারী শিক্ষক ({assistantCount})
          </button>
        </div>
      </div>

      {adminFilteredTeachers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="অনুসন্ধান অনুযায়ী কোনো শিক্ষক পাওয়া যায়নি"
          description="অন্য নাম, মোবাইল বা ফিল্টার পরিবর্তন করে চেষ্টা করুন।"
        />
      ) : (
        <>
          {/* Mobile List */}
          <div className="md:hidden space-y-3">
            {adminFilteredTeachers.map((teacher) => (
              <div key={teacher.id} className={`${erpCard} p-4 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0">
                      {resolveStorageUrl(teacher.photo_url) ? (
                        <Image
                          src={resolveStorageUrl(teacher.photo_url) || ''}
                          alt={teacher.name_bn}
                          width={44}
                          height={44}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GraduationCap className="w-5 h-5 text-[#15803D]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#172033] truncate">{teacher.name_bn}</div>
                      <div className="text-[11px] text-[#64748B] truncate">{teacher.name_en}</div>
                      <div className="text-xs font-medium text-[#15803D] mt-0.5">
                        {teacher.designation_bn}
                        {teacher.subject ? ` · ${teacher.subject}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#64748B] shrink-0 tabular-nums">
                    #{teacher.serial_number ? (teacher.serial_number < 10 ? `0${teacher.serial_number}` : teacher.serial_number) : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-[#64748B] pt-1">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#172033]">
                    <Smartphone className="w-3.5 h-3.5 text-[#64748B]" />
                    {teacher.mobile_number || teacher.phone || '—'}
                  </span>
                  <span className="font-mono tabular-nums">ক্রম: {teacher.display_order}</span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTeacherActive(teacher.id, teacher.is_active)}
                      className="cursor-pointer"
                    >
                      <StatusBadge tone={teacher.is_active ? 'success' : 'neutral'}>
                        {teacher.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </StatusBadge>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleTeacherPublish(teacher.id, teacher.is_published ?? true)}
                      className="cursor-pointer"
                    >
                      <StatusBadge tone={(teacher.is_published ?? true) ? 'brand' : 'neutral'}>
                        {(teacher.is_published ?? true) ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                      </StatusBadge>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => setEditingTeacher(teacher)} className={erpBtnGhost} title="সম্পাদনা">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDeletingTeacher(teacher)} className={erpBtnDangerSoft} title="মুছুন">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className={`hidden md:block ${erpTableWrap}`}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={`${erpTh} text-center`}>ক্রমিক</th>
                  <th className={erpTh}>শিক্ষকের নাম</th>
                  <th className={erpTh}>পদবি ও বিষয়</th>
                  <th className={erpTh}>মোবাইল নম্বর</th>
                  <th className={`${erpTh} text-center`}>ক্রম</th>
                  <th className={erpTh}>স্ট্যাটাস</th>
                  <th className={`${erpTh} text-right`}>কার্যক্রম</th>
                </tr>
              </thead>
              <tbody>
                {adminFilteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className={erpTr}>
                    <td className={`${erpTd} text-center font-mono font-bold text-[#64748B] tabular-nums`}>
                      {teacher.serial_number ? (teacher.serial_number < 10 ? `0${teacher.serial_number}` : teacher.serial_number) : '—'}
                    </td>
                    <td className={erpTd}>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0">
                          {resolveStorageUrl(teacher.photo_url) ? (
                            <Image
                              src={resolveStorageUrl(teacher.photo_url) || ''}
                              alt={teacher.name_bn}
                              width={36}
                              height={36}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <GraduationCap className="w-4 h-4 text-[#15803D]" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-[#172033]">{teacher.name_bn}</div>
                          <div className="text-[11px] text-[#64748B]">{teacher.name_en}</div>
                        </div>
                      </div>
                    </td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{teacher.designation_bn}</div>
                      {teacher.subject && <div className="text-[11px] text-[#64748B] mt-0.5">{teacher.subject}</div>}
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums text-[#172033]`}>
                      {teacher.mobile_number || teacher.phone || '—'}
                    </td>
                    <td className={`${erpTd} text-center font-mono tabular-nums text-[#64748B]`}>
                      {teacher.display_order}
                    </td>
                    <td className={erpTd}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleTeacherActive(teacher.id, teacher.is_active)}
                          className="cursor-pointer"
                          title="সক্রিয়/নিষ্ক্রিয় টগল"
                        >
                          <StatusBadge tone={teacher.is_active ? 'success' : 'neutral'}>
                            {teacher.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                          </StatusBadge>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleTeacherPublish(teacher.id, teacher.is_published ?? true)}
                          className="cursor-pointer"
                          title="প্রকাশিত/অপ্রকাশিত টগল"
                        >
                          <StatusBadge tone={(teacher.is_published ?? true) ? 'brand' : 'neutral'}>
                            {(teacher.is_published ?? true) ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                          </StatusBadge>
                        </button>
                      </div>
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <div className="inline-flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setEditingTeacher(teacher)} className={erpBtnGhost} title="সম্পাদনা">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeletingTeacher(teacher)} className={erpBtnDangerSoft} title="মুছুন">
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
