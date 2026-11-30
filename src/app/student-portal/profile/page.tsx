'use client';

import React from 'react';
import Image from 'next/image';
import { Edit3, Mail, MapPin, Phone, QrCode, ScanLine, ShieldCheck, User, Users } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';

export default function StudentProfilePage() {
  const {
    session,
    activeStudent,
    classes,
    sections,
    sessions,
    studentEnrollments,
    studentGuardians,
    openContactEditModal,
    setShowIdCard,
    setShowQrScanner,
  } = useStudentPortal();

  if (!activeStudent) {
    return (
      <div className="space-y-5">
        <PageHeader title="শিক্ষার্থী প্রোফাইল ও ডিজিটাল আইডি" />
        <EmptyState icon={User} title="কোনো শিক্ষার্থী প্রোফাইল সংযুক্ত নেই" />
      </div>
    );
  }

  const currentClass = classes.find((c) => c.id === activeStudent.current_class_id);
  const currentSection = sections.find((s) => s.id === activeStudent.current_section_id);
  const currentSession = sessions.find((s) => s.id === activeStudent.current_session_id);
  const currentRoll =
    studentEnrollments.find((e) => e.session_id === activeStudent.current_session_id)?.roll_number ||
    studentEnrollments[0]?.roll_number;

  return (
    <div className="space-y-5">
      <PageHeader
        title="শিক্ষার্থী প্রোফাইল ও ডিজিটাল আইডি"
        description="স্থায়ী শিক্ষার্থী তথ্য, অভিভাবকের বিবরণ এবং QR-যাচাইযোগ্য ডিজিটাল পরিচয়পত্র।"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowQrScanner(true)} className={erpBtnSecondary}>
              <ScanLine className="w-4 h-4 text-[#15803D]" />
              <span>QR স্ক্যানার</span>
            </button>
            {activeStudent.user_id === session?.user.id && (
              <button type="button" onClick={openContactEditModal} className={erpBtnSecondary}>
                <Edit3 className="w-4 h-4" />
                <span>যোগাযোগ আপডেট</span>
              </button>
            )}
            <button type="button" onClick={() => setShowIdCard(true)} className={erpBtnPrimary}>
              <QrCode className="w-4 h-4" />
              <span>ডিজিটাল QR আইডি কার্ড</span>
            </button>
          </div>
        }
      />

      <SectionCard title="মৌলিক পরিচিতি" subtitle="বিদ্যালয় নিবন্ধিত স্থায়ী তথ্য">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="relative w-24 h-28 rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] shrink-0">
            {resolveStorageUrl(activeStudent.photo_url) ? (
              <Image
                src={resolveStorageUrl(activeStudent.photo_url)!}
                alt={activeStudent.full_name_en}
                fill
                sizes="96px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#64748B]">
                <User className="w-8 h-8" />
              </div>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs w-full">
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">শিক্ষার্থীর নাম (বাংলা)</div>
              <div className="font-bold text-[#172033] text-sm mt-0.5">{activeStudent.full_name_bn}</div>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">নাম (ইংরেজি)</div>
              <div className="font-semibold text-[#172033] text-sm mt-0.5">{activeStudent.full_name_en}</div>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">স্থায়ী স্টুডেন্ট আইডি</div>
              <div className="font-mono font-bold text-[#15803D] text-sm mt-0.5 tabular-nums flex items-center gap-2">
                <span>{activeStudent.student_code}</span>
                <StatusBadge tone={getSemanticTone(activeStudent.status)}>{activeStudent.status}</StatusBadge>
              </div>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">বর্তমান শ্রেণি ও রোল</div>
              <div className="font-semibold text-[#172033] mt-0.5">
                {currentClass?.name_bn || '—'}
                {currentSection ? ` (${currentSection.name_bn})` : ''}
                {currentRoll ? ` · রোল #${currentRoll}` : ''}
              </div>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">শিক্ষাবর্ষ ও জন্ম তারিখ</div>
              <div className="font-mono font-semibold text-[#172033] mt-0.5 tabular-nums">
                {currentSession?.name || '—'} · DOB: {activeStudent.date_of_birth || '—'}
              </div>
            </div>
            <div className={`${erpSubCard} p-3`}>
              <div className="text-[#64748B]">লিঙ্গ, ধর্ম ও রক্তের গ্রুপ</div>
              <div className="font-semibold text-[#172033] mt-0.5">
                {activeStudent.gender} · {activeStudent.religion || '—'} · {activeStudent.blood_group || '—'}
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="যোগাযোগ ও ঠিকানা" subtitle="প্রয়োজনে আপনি নিজের মোবাইল ও ঠিকানা হালনাগাদ করতে পারবেন">
          <div className="space-y-3 text-xs">
            <div className={`${erpSubCard} p-3 flex items-center gap-3`}>
              <Phone className="w-4 h-4 text-[#15803D] shrink-0" />
              <div>
                <div className="text-[#64748B]">মোবাইল নম্বর</div>
                <div className="font-mono font-bold text-[#172033] tabular-nums">
                  {activeStudent.phone || '—'}
                </div>
              </div>
            </div>
            <div className={`${erpSubCard} p-3 flex items-center gap-3`}>
              <Mail className="w-4 h-4 text-[#15803D] shrink-0" />
              <div>
                <div className="text-[#64748B]">ইমেইল</div>
                <div className="font-medium text-[#172033]">{activeStudent.email || session?.user?.email || '—'}</div>
              </div>
            </div>
            <div className={`${erpSubCard} p-3 flex items-start gap-3`}>
              <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <div className="text-[#64748B]">বর্তমান ঠিকানা</div>
                <div className="font-medium text-[#172033] mt-0.5">{activeStudent.present_address || '—'}</div>
                <div className="text-[#64748B] mt-2">স্থায়ী ঠিকানা</div>
                <div className="font-medium text-[#172033] mt-0.5">{activeStudent.permanent_address || '—'}</div>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="অভিভাবক ও লিংকড তথ্য" subtitle="নিবন্ধিত পিতা, মাতা বা বৈধ অভিভাবক">
          {studentGuardians.length === 0 ? (
            <EmptyState
              icon={Users}
              title="অভিভাবকের তথ্য যুক্ত নেই"
              description="অভিভাবকের তথ্য যুক্ত করতে বিদ্যালয় কার্যালয়ে যোগাযোগ করুন।"
            />
          ) : (
            <div className="space-y-2.5">
              {studentGuardians.map((g) => (
                <div key={g.id} className={`${erpSubCard} p-3.5 text-xs flex items-start justify-between gap-3`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#172033]">{g.full_name_bn}</span>
                      <StatusBadge tone={g.is_primary ? 'brand' : 'neutral'}>
                        {g.relation}
                        {g.is_primary ? ' · Primary' : ''}
                      </StatusBadge>
                    </div>
                    <div className="text-[#64748B] mt-1 font-mono tabular-nums">
                      মোবাইল: {g.phone} {g.email ? `· ${g.email}` : ''}
                    </div>
                    {g.occupation && <div className="text-[#64748B] mt-0.5">পেশা: {g.occupation}</div>}
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
