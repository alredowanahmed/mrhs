'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, CheckCircle2, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [checkingLink, setCheckingLink] = useState(true);
  const [linkValid, setLinkValid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;

    const verifyRecoveryLink = async () => {
      if (!isSupabaseConfigured) {
        if (active) {
          setErrorMsg('Supabase কনফিগারেশন অনুপলব্ধ।');
          setCheckingLink(false);
        }
        return;
      }

      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const tokenHash = params.get('token_hash');
        const type = params.get('type');

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && active) {
            setLinkValid(true);
            setCheckingLink(false);
            return;
          }
        } else if (tokenHash && type === 'recovery') {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (!error && active) {
            setLinkValid(true);
            setCheckingLink(false);
            return;
          }
        }

        const { data } = await supabase.auth.getSession();
        if (active && data?.session) {
          setLinkValid(true);
        } else if (active) {
          setErrorMsg(
            'পাসওয়ার্ড রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ হয়ে গেছে। অনুগ্রহ করে পুনরায় রিসেট অনুরোধ পাঠান।'
          );
        }
      } catch {
        if (active) {
          setErrorMsg('রিসেট লিংক যাচাই করা যায়নি। পুনরায় অনুরোধ পাঠান।');
        }
      } finally {
        if (active) setCheckingLink(false);
      }
    };

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' && active) {
        setLinkValid(true);
        setErrorMsg('');
        setCheckingLink(false);
      }
    });

    verifyRecoveryLink();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMsg('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে এবং অন্তত ১টি ইংরেজি অক্ষর ও ১টি সংখ্যা থাকতে হবে।');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message || 'পাসওয়ার্ড হালনাগাদ করা যায়নি। লিংকের মেয়াদ শেষ হয়ে থাকতে পারে।');
        return;
      }

      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      await supabase.auth.signOut().catch(() => null);

      setSuccessMsg('আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! লগইন পেজে নিয়ে যাওয়া হচ্ছে...');
      setTimeout(() => {
        router.replace('/portal/login');
      }, 1800);
    } catch {
      setErrorMsg('পাসওয়ার্ড পরিবর্তনে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <Link
          href="/portal/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#172033]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>লগইন পেজে ফিরে যান</span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#172033]">নতুন পাসওয়ার্ড সেট করুন</h1>
            <p className="text-xs text-[#64748B]">মদনপুর রহমানিয়া উচ্চ বিদ্যালয় ERP</p>
          </div>
        </div>

        {checkingLink && (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#64748B]">
            <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
            <span>রিসেট লিংক যাচাই করা হচ্ছে...</span>
          </div>
        )}

        {!checkingLink && errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!checkingLink && successMsg && (
          <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {!checkingLink && linkValid && !successMsg && (
          <form onSubmit={handleReset} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[#172033] mb-1.5">
                নতুন পাসওয়ার্ড (New Password)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর + সংখ্যা)"
                className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#172033] mb-1.5">
                পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="পুনরায় পাসওয়ার্ড লিখুন"
                className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
