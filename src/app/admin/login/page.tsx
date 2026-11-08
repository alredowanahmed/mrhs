'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      if (!isSupabaseConfigured) {
        // Direct simulation mode when Supabase project is awaiting external URL/Key credentials
        if (email.toLowerCase().includes('admin') || email.toLowerCase().includes('school')) {
          router.push('/admin/dashboard');
          return;
        } else {
          setErrorMsg('শুধুমাত্র অনুমোদিত প্রাতিষ্ঠানিক অ্যাকাউন্ট ব্যবহার করুন (যেমন: admin@mrhs.edu.bd)');
          setIsLoading(false);
          return;
        }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message || 'ভুল ইমেইল বা পাসওয়ার্ড প্রদান করা হয়েছে।');
      } else if (data.session) {
        router.push('/admin/dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'লগইন প্রক্রিয়া সম্পন্ন করা সম্ভব হয়নি।');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      
      {/* Return to Public Website */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4 mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ওয়েবসাইটে ফিরে যান (Back to Website)</span>
        </Link>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="flex flex-col items-center text-center">
          <div className="relative w-20 h-20 flex items-center justify-center mb-4">
            <Image
              src="/assets/images/madanpur_school_crest_clean.png"
              alt="Madanpur Rahmania High School Crest"
              width={80}
              height={80}
              className="w-full h-full object-contain filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
            />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
          </h2>
          <div className="text-xs text-amber-400 font-semibold mt-1">
            ইআইআইএন: ১১২৩৮০ · প্রশাসনিক পোর্টাল
          </div>
        </div>

        <div className="mt-8 bg-slate-800 border border-slate-700 py-8 px-6 shadow-2xl rounded-2xl sm:px-10">
          
          <div className="mb-6 pb-4 border-b border-slate-700 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">নিরাপদ প্রশাসনিক প্রবেশাধিকার</div>
              <div className="text-xs text-slate-400">অফিসিয়াল অথরাইজড অ্যাকাউন্ট লগইন</div>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                অফিসিয়াল ইমেইল (Official Email)
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
                  placeholder="admin@mrhs.edu.bd"
                />
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                পাসওয়ার্ড (Password)
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
                  placeholder="••••••••"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 px-4 rounded-lg text-sm shadow transition-colors disabled:opacity-50"
            >
              <Shield className="w-4 h-4" />
              <span>{isLoading ? 'প্রবেশ যাচাই করা হচ্ছে...' : 'লগইন করুন (Sign In)'}</span>
            </button>
          </form>

          {/* Institutional Security Notice & Admin Credentials */}
          <div className="mt-6 pt-4 border-t border-slate-700/80 text-[11px] text-slate-400 text-center leading-relaxed space-y-1">
            <div className="text-amber-400/90 font-mono text-[11px] bg-slate-900/60 p-2 rounded-lg border border-slate-750">
              অ্যাডমিন ইমেইল: <span className="text-white font-bold">admin@mrhs.edu.bd</span> · পাসওয়ার্ড: <span className="text-white font-bold">Admin@MRHS112380</span>
            </div>
            <div>সরকারি ও শিক্ষা বোর্ড নির্দেশিকা অনুযায়ী পাবলিক রেজিস্ট্রেশন বন্ধ রয়েছে।</div>
          </div>

        </div>
      </div>
    </div>
  );
}
