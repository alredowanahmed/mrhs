'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, ArrowLeft, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getCurrentCmsSession } from '@/lib/supabase/auth';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSending, setForgotSending] = useState(false);
  const [forgotNotice, setForgotNotice] = useState('');

  useEffect(() => {
    let mounted = true;
    const verifyExistingSession = async () => {
      try {
        const session = await getCurrentCmsSession();
        if (mounted && session) {
          router.replace('/admin/dashboard');
          return;
        }
      } catch {
        // Ignore session check errors on login page
      } finally {
        if (mounted) setCheckingSession(false);
      }
    };
    verifyExistingSession();
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      if (!isSupabaseConfigured) {
        setErrorMsg(
          'Supabase ডাটাবেজ কনফিগার করা হয়নি। লগইনের জন্য NEXT_PUBLIC_SUPABASE_URL এবং NEXT_PUBLIC_SUPABASE_ANON_KEY সেট থাকা আবশ্যক।'
        );
        setIsLoading(false);
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: email.trim(),
          password,
          portalType: 'admin',
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.session?.access_token) {
        setErrorMsg(json?.error || 'ভুল ইমেইল বা পাসওয়ার্ড প্রদান করা হয়েছে।');
        setIsLoading(false);
        return;
      }

      await supabase.auth.setSession({
        access_token: json.session.access_token,
        refresh_token: json.session.refresh_token,
      });

      router.replace('/admin/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.message || 'লগইন প্রক্রিয়া সম্পন্ন করা সম্ভব হয়নি।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotNotice('');
    setErrorMsg('');
    setForgotSending(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: forgotEmail.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json?.error || 'রিসেট লিংক পাঠানো যায়নি।');
      } else {
        setForgotNotice(json?.message || 'পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।');
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setForgotSending(false);
    }
  };

  return (
    <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      {/* Return to Public Website */}
      <div className="mx-auto w-full max-w-md mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#172033] hover:bg-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ওয়েবসাইটে ফিরে যান (Back to Website)</span>
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center mb-3 sm:mb-4">
            <Image
              src="https://e.top4top.io/p_39650apt91.png"
              alt="Madanpur Rahmania High School Crest"
              width={80}
              height={80}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">
            মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
          </h2>
          <div className="text-xs text-[#15803D] font-semibold mt-1">
            ইআইআইএন: ১১২৩৮০ · অ্যাডমিন ও সুপারভাইজার পোর্টাল
          </div>
        </div>

        <div className="mt-6 sm:mt-8 bg-white border border-[#E2E8F0] py-6 px-5 sm:py-8 sm:px-10 shadow-sm rounded-2xl">
          <div className="mb-5 pb-4 border-b border-[#E2E8F0] flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#172033]">নিরাপদ প্রশাসনিক ও সুপারভাইজার লগইন</div>
              <div className="text-xs text-[#64748B] truncate">Admin &amp; Supervisor Full CMS Access</div>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                সতর্কতা: লাইভ Supabase এনভায়রনমেন্ট ভেরিয়েবল (<code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> / <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) যুক্ত না থাকায় ডাটাবেজ প্রমাণীকরণ অনুপলব্ধ।
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {forgotNotice && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{forgotNotice}</span>
            </div>
          )}

          {!showForgot ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  অফিসিয়াল ইমেইল (Official Email)
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-base sm:text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                    placeholder="admin@mrhs.edu.bd"
                  />
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#172033]">
                    পাসওয়ার্ড (Password)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgot(true);
                      setForgotEmail(email);
                      setErrorMsg('');
                      setForgotNotice('');
                    }}
                    className="text-[11px] font-semibold text-[#15803D] hover:underline cursor-pointer"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-base sm:text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                    placeholder="••••••••"
                  />
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || checkingSession}
                className="w-full min-h-[46px] mt-2 inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#166534] text-white font-semibold py-3 px-4 rounded-xl text-sm whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>{checkingSession ? 'সেশন যাচাই হচ্ছে...' : isLoading ? 'প্রবেশ যাচাই করা হচ্ছে...' : 'লগইন করুন (Sign In)'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  অফিসিয়াল ইমেইল দিন (রিসেট লিংক পাঠানো হবে)
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-base sm:text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#15803D]"
                    placeholder="admin@mrhs.edu.bd"
                  />
                  <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(false);
                    setErrorMsg('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  ফিরে যান
                </button>
                <button
                  type="submit"
                  disabled={forgotSending}
                  className="flex-1 min-h-[44px] bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-semibold rounded-xl text-xs cursor-pointer"
                >
                  {forgotSending ? 'পাঠানো হচ্ছে...' : 'পাসওয়ার্ড রিসেট লিংক পাঠান'}
                </button>
              </div>
            </form>
          )}

          {/* Institutional Security Notice */}
          <div className="mt-6 pt-4 border-t border-[#E2E8F0] text-[11px] text-[#64748B] text-center leading-relaxed space-y-1">
            <div>সরকারি ও শিক্ষা বোর্ড নির্দেশিকা অনুযায়ী পাবলিক রেজিস্ট্রেশন বন্ধ রয়েছে।</div>
          </div>
        </div>
      </div>
    </div>
  );
}

