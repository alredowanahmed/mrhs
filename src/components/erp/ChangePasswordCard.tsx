'use client';

import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { SectionCard, StatusBadge } from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpInput, erpLabel } from '@/components/erp/ui/erp-styles';

export function ChangePasswordCard({
  mustChangePassword = false,
  onSuccess,
}: {
  mustChangePassword?: boolean;
  onSuccess?: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword.length < 8) {
      setErrorMsg('নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড এক নয়।');
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg('নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।');
      return;
    }

    setSubmitting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json?.error || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
        return;
      }

      // Refresh local session so user_metadata.must_change_password updates immediately
      await supabase.auth.refreshSession().catch(() => null);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(json?.message || 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!');
      onSuccess?.();
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="change-password">
      <SectionCard
        title="পাসওয়ার্ড পরিবর্তন করুন"
        subtitle="প্রধান শিক্ষক/অ্যাডমিনের দেওয়া অস্থায়ী পাসওয়ার্ড পরিবর্তন করে আপনার নিজের নিরাপদ পাসওয়ার্ড সেট করুন"
        actions={
          mustChangePassword ? (
            <StatusBadge tone="warning">পরিবর্তন সুপারিশকৃত</StatusBadge>
          ) : (
            <KeyRound className="w-4 h-4 text-[#15803D]" />
          )
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs max-w-xl">
          {mustChangePassword && !successMsg && (
            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] leading-relaxed">
              আপনি বর্তমানে একটি অস্থায়ী পাসওয়ার্ড ব্যবহার করছেন। অ্যাকাউন্টের নিরাপত্তার জন্য এখনই নিচে আপনার পছন্দমতো নতুন পাসওয়ার্ড সেট করুন।
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className={erpLabel}>বর্তমান (অস্থায়ী) পাসওয়ার্ড *</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="যে পাসওয়ার্ড দিয়ে লগইন করেছেন"
                className={`${erpInput} pl-9 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] p-1 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={erpLabel}>নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="নতুন পাসওয়ার্ড লিখুন"
                  className={`${erpInput} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] p-1 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className={erpLabel}>নতুন পাসওয়ার্ড নিশ্চিত করুন *</label>
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="আবার একই পাসওয়ার্ড লিখুন"
                className={erpInput}
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className={`${erpBtnPrimary} min-h-[42px] px-5`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'নতুন পাসওয়ার্ড সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}
