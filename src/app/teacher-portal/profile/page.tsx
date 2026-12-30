'use client';

import React from 'react';
import Image from 'next/image';
import { Award, Mail, Phone, User } from 'lucide-react';
import { PORTAL_ROLE_LABELS } from '@/lib/supabase/auth';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { PageHeader, SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpCard } from '@/components/erp/ui/erp-styles';
import { ChangePasswordCard } from '@/components/erp/ChangePasswordCard';

export default function TeacherProfilePage() {
  const { session, teacherProfile, assignments, classes, subjects, reloadTeacherData } =
    useTeacherPortal();
  const mustChangePassword = Boolean(session?.user?.user_metadata?.must_change_password);

  const distinctClasses = Array.from(
    new Set(assignments.map((a) => classes.find((c) => c.id === a.class_id)?.name_bn).filter(Boolean))
  );
  const distinctSubjects = Array.from(
    new Set(assignments.map((a) => subjects.find((s) => s.id === a.subject_id)?.name_bn).filter(Boolean))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="শিক্ষক প্রোফাইল ও অ্যাকাউন্ট"
        description="আপনার প্রাতিষ্ঠানিক পদবি, যোগাযোগের তথ্য এবং পাঠদান সংক্রান্ত বিবরণ"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`${erpCard} p-6 flex flex-col items-center text-center space-y-3`}>
          <div className="w-24 h-24 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] overflow-hidden flex items-center justify-center shrink-0">
            {teacherProfile?.photo_url ? (
              <Image
                src={teacherProfile.photo_url}
                alt={teacherProfile?.name_bn || 'Teacher'}
                width={96}
                height={96}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-10 h-10 text-[#15803D]" />
            )}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              {teacherProfile?.name_bn || session?.user?.email || 'শিক্ষক'}
            </h2>
            {teacherProfile?.name_en && (
              <p className="text-xs text-[#64748B] mt-0.5">{teacherProfile.name_en}</p>
            )}
            <p className="text-xs font-medium text-[#15803D] mt-1">
              {teacherProfile?.designation_bn || 'সহকারী শিক্ষক'}
            </p>
          </div>
          <StatusBadge tone="brand">
            {session ? PORTAL_ROLE_LABELS[session.role] : 'শিক্ষক'}
          </StatusBadge>
        </div>

        <SectionCard
          title="ব্যক্তিগত ও অ্যাকাউন্ট তথ্য"
          subtitle="অ্যাডমিন প্যানেল দ্বারা পরিচালিত যাচাইকৃত রেকর্ড"
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[#64748B] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> ইমেইল
              </div>
              <div className="font-semibold text-[#172033] mt-1 break-all">
                {teacherProfile?.email || session?.user?.email || '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[#64748B] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> মোবাইল নম্বর
              </div>
              <div className="font-semibold font-mono tabular-nums text-[#172033] mt-1">
                {teacherProfile?.phone || '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[#64748B] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" /> প্রধান পাঠ্যবিষয়
              </div>
              <div className="font-semibold text-[#172033] mt-1">
                {teacherProfile?.subject_bn || distinctSubjects.join(', ') || '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[#64748B]">ইনডেক্স / যোগদান</div>
              <div className="font-semibold font-mono tabular-nums text-[#172033] mt-1">
                {teacherProfile?.index_no || '—'}
                {teacherProfile?.joining_date ? ` · ${teacherProfile.joining_date}` : ''}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-semibold text-[#172033] mb-1">নির্ধারিত শ্রেণিসমূহ</div>
              <p className="text-[#64748B]">
                {distinctClasses.length > 0 ? distinctClasses.join(' · ') : 'কোনো শ্রেণি নির্ধারিত নেই'}
              </p>
            </div>
            <div>
              <div className="font-semibold text-[#172033] mb-1">শিক্ষাগত যোগ্যতা</div>
              <p className="text-[#64748B]">
                {teacherProfile?.qualification_bn || 'বিদ্যালয় প্রশাসনিক রেকর্ডে সংরক্ষিত'}
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      <ChangePasswordCard
        mustChangePassword={mustChangePassword}
        onSuccess={() => {
          void reloadTeacherData();
        }}
      />
    </div>
  );
}
