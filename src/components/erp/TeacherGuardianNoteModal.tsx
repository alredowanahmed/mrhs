'use client';

import React, { useState } from 'react';
import { MessageSquarePlus, RefreshCw, Send, X } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpLabel,
  erpSelect,
  erpTextarea,
} from '@/components/erp/ui/erp-styles';

interface StudentOption {
  id: string;
  full_name_bn: string;
  student_code: string;
}

interface TeacherGuardianNoteModalProps {
  students: StudentOption[];
  initialStudentId?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function TeacherGuardianNoteModal({
  students,
  initialStudentId,
  onClose,
  onSuccess,
}: TeacherGuardianNoteModalProps) {
  const [studentId, setStudentId] = useState(initialStudentId || students[0]?.id || '');
  const [category, setCategory] = useState<'academic' | 'attendance' | 'conduct' | 'general'>(
    'academic'
  );
  const [noteBn, setNoteBn] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || noteBn.trim().length < 3) {
      setErrorMsg('শিক্ষার্থী নির্বাচন করুন এবং কমপক্ষে ৩ অক্ষরের মন্তব্য লিখুন।');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/guardian-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ studentId, category, noteBn: noteBn.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'মন্তব্য পাঠানো যায়নি।');
        return;
      }
      onSuccess('অভিভাবকের কাছে মন্তব্য ও অ্যালার্ট পাঠানো হয়েছে।');
      onClose();
    } catch {
      setErrorMsg('সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl text-xs text-[#172033]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
              <MessageSquarePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172033]">অভিভাবককে মন্তব্য পাঠান</h3>
              <p className="text-[11px] text-[#64748B]">
                ইন-অ্যাপ অ্যালার্ট ও SMS কিউতে স্বয়ংক্রিয়ভাবে যুক্ত হবে
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={erpLabel}>শিক্ষার্থী নির্বাচন করুন *</label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className={`${erpSelect} w-full`}
              required
            >
              {students.length === 0 ? (
                <option value="">কোনো শিক্ষার্থী পাওয়া যায়নি</option>
              ) : (
                students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.full_name_bn} ({st.student_code})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className={erpLabel}>মন্তব্যের ধরন</label>
            <select
              value={category}
              onChange={(e: any) => setCategory(e.target.value)}
              className={`${erpSelect} w-full`}
            >
              <option value="academic">পড়াশোনা ও অগ্রগতি</option>
              <option value="attendance">উপস্থিতি ও সময়ানুবর্তিতা</option>
              <option value="conduct">আচরণ ও শৃঙ্খলা</option>
              <option value="general">সাধারণ বার্তা</option>
            </select>
          </div>

          <div>
            <label className={erpLabel}>অভিভাবকের জন্য বার্তা *</label>
            <textarea
              rows={3}
              required
              maxLength={1000}
              value={noteBn}
              onChange={(e) => setNoteBn(e.target.value)}
              placeholder="যেমন: গণিতে নিয়মিত অনুশীলন করলে পরবর্তী পরীক্ষায় আরও ভালো করবে।"
              className={erpTextarea}
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[11px] font-medium">
              {errorMsg}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className={`${erpBtnSecondary} flex-1`}
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving || students.length === 0}
              className={`${erpBtnPrimary} flex-1`}
            >
              {saving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>পাঠান</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
