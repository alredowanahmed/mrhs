'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, LogIn, RefreshCw, ShieldCheck, GraduationCap, BookOpen, QrCode, KeyRound } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getCurrentPortalSession, PORTAL_ROLE_LABELS } from '@/lib/supabase/auth';

export default function UnifiedPortalLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotSending, setForgotSending] = useState(false);
  const [forgotNotice, setForgotNotice] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseConfigured) {
        if (active) setCheckingExisting(false);
        return;
      }
      const session = await getCurrentPortalSession();
      if (!active) return;
      if (session) {
        if (session.role === 'teacher') {
          router.replace('/teacher-portal');
          return;
        }
        if (session.role === 'student' || session.role === 'guardian') {
          router.replace('/student-portal');
          return;
        }
        router.replace('/admin/dashboard');
        return;
      }
      setCheckingExisting(false);
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isSupabaseConfigured) {
      setErrorMsg('সার্ভারে Supabase কনফিগার করা হয়নি।');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          portalType: 'portal',
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.session?.access_token) {
        setErrorMsg(json?.error || 'ইমেইল / শিক্ষার্থী আইডি অথবা পাসওয়ার্ড সঠিক নয়।');
        setLoading(false);
        return;
      }

      await supabase.auth.setSession({
        access_token: json.session.access_token,
        refresh_token: json.session.refresh_token,
      });

      if (json.role === 'teacher') {
        router.push('/teacher-portal');
      } else if (json.role === 'student' || json.role === 'guardian') {
        router.push('/student-portal');
      } else {
        router.push('/admin/dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'লগইন প্রক্রিয়ায় ত্রুটি হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setForgotNotice('');
    setForgotSending(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json?.error || 'পাসওয়ার্ড রিসেট অনুরোধ ব্যর্থ হয়েছে।');
      } else {
        setForgotNotice(json?.message || 'পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।');
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setForgotSending(false);
    }
  };

  if (checkingExisting) {
    return (
      <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex items-center justify-center gap-2 text-xs">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>পোর্টাল সেশন যাচাই করা হচ্ছে...</span>
      </div>
    );
  }

  return (
    <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="relative w-14 h-14 mx-auto">
            <Image
              src="https://e.top4top.io/p_39650apt91.png"
              alt="Madanpur Rahmania High School"
              fill
              sizes="56px"
              referrerPolicy="no-referrer"
              className="object-contain"
            />
          </div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
            Madanpur Rahmania High School ERP
          </div>
          <h1 className="text-xl font-bold text-[#172033]">ইউনিফাইড ডিজিটাল পোর্টাল লগইন</h1>
          <p className="text-xs text-[#64748B]">
            শিক্ষার্থী, অভিভাবক, শিক্ষক ও প্রশাসনিক পোর্টালে প্রবেশ করুন
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px] text-center">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 text-[#172033] font-medium">
            <GraduationCap className="w-4 h-4 text-[#15803D] mx-auto mb-1" />
            <span className="block truncate">{PORTAL_ROLE_LABELS.student}</span>
          </div>
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 text-[#172033] font-medium">
            <BookOpen className="w-4 h-4 text-[#15803D] mx-auto mb-1" />
            <span className="block truncate">{PORTAL_ROLE_LABELS.teacher}</span>
          </div>
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 text-[#172033] font-medium">
            <ShieldCheck className="w-4 h-4 text-[#15803D] mx-auto mb-1" />
            <span className="block truncate">অ্যাডমিন ERP</span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        {forgotNotice && (
          <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#15803D]">
            {forgotNotice}
          </div>
        )}

        {!showForgot ? (
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#172033] font-semibold mb-1.5">
                ইমেইল অথবা শিক্ষার্থী আইডি (Email / Student ID)
              </label>
              <input
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="MRHS-2026-1001 অথবা name@mrhs.edu.bd"
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-[#172033] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                শিক্ষার্থী পোর্টালের জন্য আপনার Student ID (যেমন: MRHS-2026-1001) বা ইমেইল ব্যবহার করুন।
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[#172033] font-semibold">পাসওয়ার্ড (Password)</label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(true);
                    setForgotIdentifier(identifier);
                    setErrorMsg('');
                    setForgotNotice('');
                  }}
                  className="text-[11px] font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-[#172033] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>{loading ? 'প্রবেশ করা হচ্ছে...' : 'পোর্টালে প্রবেশ করুন'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#172033] font-semibold mb-1.5">
                আপনার নিবন্ধিত ইমেইল অথবা শিক্ষার্থী আইডি দিন
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="name@mrhs.edu.bd অথবা MRHS-2026-1001"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-[#172033] text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForgot(false);
                  setErrorMsg('');
                }}
                className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] font-semibold text-[#64748B] hover:bg-[#F8FAFC] cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="submit"
                disabled={forgotSending}
                className="flex-1 min-h-[44px] bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-semibold rounded-xl text-xs cursor-pointer"
              >
                {forgotSending ? 'পাঠানো হচ্ছে...' : 'রিসেট লিংক পাঠান'}
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
          <Link href="/verify" className="inline-flex items-center gap-1 text-[#15803D] font-medium hover:underline">
            <QrCode className="w-3.5 h-3.5" />
            <span>QR আইডি / সনদ যাচাই</span>
          </Link>
          <Link href="/" className="hover:text-[#172033] font-medium">
            মূল ওয়েবসাইট →
          </Link>
        </div>
      </div>
    </div>
  );
}

