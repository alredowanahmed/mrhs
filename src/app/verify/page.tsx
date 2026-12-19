'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { QrCode, Search, ShieldCheck, AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';

function isOpaqueToken(value: string): boolean {
  return /^[0-9A-Fa-f]{16,64}$/.test(value.trim());
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [code, setCode] = useState(initialCode);
  const [dob, setDob] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [needsSecondFactor, setNeedsSecondFactor] = useState(
    () => Boolean(initialCode) && !isOpaqueToken(initialCode)
  );
  const [loading, setLoading] = useState(() => Boolean(initialCode) && isOpaqueToken(initialCode));
  const [result, setResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const runVerification = async (targetCode: string, targetDob = dob, targetLast4 = phoneLast4) => {
    const clean = targetCode.trim();
    if (!clean) return;

    const opaque = isOpaqueToken(clean);
    const cleanLast4 = targetLast4.replace(/\D+/g, '').slice(0, 4);
    if (!opaque && !targetDob && cleanLast4.length !== 4) {
      setNeedsSecondFactor(true);
      setResult(null);
      setErrorMsg(
        'শিক্ষার্থী আইডি বা সনদ নম্বর দিয়ে যাচাই করতে জন্ম তারিখ অথবা অভিভাবকের মোবাইলের শেষ ৪ সংখ্যা দিন।'
      );
      return;
    }

    setLoading(true);
    setResult(null);
    setErrorMsg('');

    try {
      const params = new URLSearchParams();
      if (targetDob) params.set('dob', targetDob);
      if (cleanLast4.length === 4) params.set('phoneLast4', cleanLast4);
      const query = params.toString();
      const url = `/api/verify/${encodeURIComponent(clean)}${query ? `?${query}` : ''}`;

      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (json?.requiresSecondFactor) {
        setNeedsSecondFactor(true);
      }
      if (!res.ok || !json.verified) {
        setErrorMsg(
          json.error ||
            'প্রদত্ত তথ্য অনুযায়ী কোনো বৈধ শিক্ষার্থী আইডি বা সনদ পাওয়া যায়নি।'
        );
        return;
      }
      setNeedsSecondFactor(false);
      setResult(json);
    } catch {
      setErrorMsg('যাচাইকরণ সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialCode || !isOpaqueToken(initialCode)) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/verify/${encodeURIComponent(initialCode.trim())}`, {
          cache: 'no-store',
        });
        const json = await res.json();
        if (!active) return;
        if (json?.requiresSecondFactor) {
          setNeedsSecondFactor(true);
        }
        if (!res.ok || !json.verified) {
          setErrorMsg(
            json.error ||
              'প্রদত্ত কোডে কোনো বৈধ শিক্ষার্থী আইডি বা সনদ পাওয়া যায়নি।'
          );
        } else {
          setResult(json);
        }
      } catch {
        if (active) setErrorMsg('যাচাইকরণ সার্ভারে সংযোগ করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(code, dob, phoneLast4);
  };

  const showSecondFactorFields =
    needsSecondFactor || (code.trim().length > 0 && !isOpaqueToken(code));

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="bg-[#0F2C59] text-white rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="relative w-12 h-12 shrink-0">
            <Image
              src="https://e.top4top.io/p_39650apt91.png"
              alt="MRHS Crest"
              fill
              sizes="48px"
              referrerPolicy="no-referrer"
              className="object-contain"
            />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">
              অফিসিয়াল আইডি কার্ড ও সনদ যাচাই
            </h1>
            <p className="text-xs text-amber-300">
              মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · EIIN: 112380
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3.5"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              QR কোড টোকেন, Student ID অথবা সনদ নম্বর লিখুন:
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCode(next);
                    if (isOpaqueToken(next)) setNeedsSecondFactor(false);
                  }}
                  placeholder="QR Token বা MRHS-2026-XXXX"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] px-4 py-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>যাচাই</span>
              </button>
            </div>
          </div>

          {showSecondFactorFields && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <p className="text-[11px] text-slate-600 font-medium">
                নিরাপত্তার জন্য শিক্ষার্থী আইডি বা সনদ নম্বর যাচাইয়ে নিচের যেকোনো একটি তথ্য দিন:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    জন্ম তারিখ (Date of Birth)
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    অথবা অভিভাবকের মোবাইলের শেষ ৪ সংখ্যা
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={phoneLast4}
                    onChange={(e) => setPhoneLast4(e.target.value.replace(/\D+/g, '').slice(0, 4))}
                    placeholder="যেমন: 1234"
                    className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            </div>
          )}
        </form>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {result?.verified && result.data && (
          <div className="bg-white border-2 border-emerald-500 rounded-2xl p-6 shadow-md space-y-4 text-xs">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <ShieldCheck className="w-5 h-5" />
              <span>
                {result.kind === 'certificate'
                  ? 'যাচাইকৃত প্রাতিষ্ঠানিক সনদ (VERIFIED CERTIFICATE)'
                  : 'যাচাইকৃত শিক্ষার্থী পরিচয়পত্র (VERIFIED STUDENT ID)'}
              </span>
            </div>

            <div className="flex items-start gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              {resolveStorageUrl(result.data.photo_url) && (
                <div className="relative w-16 h-20 rounded-lg overflow-hidden border border-slate-300 shrink-0">
                  <Image
                    src={resolveStorageUrl(result.data.photo_url)!}
                    alt={result.data.student_name_en || 'Student'}
                    fill
                    sizes="64px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="space-y-1">
                <div className="font-mono font-bold text-[#0F2C59]">{result.data.student_code}</div>
                <div className="text-base font-bold text-slate-900">
                  {result.data.student_name_bn}
                </div>
                <div className="text-slate-600">{result.data.student_name_en}</div>
                <div className="text-slate-700 font-semibold">
                  {result.data.class_bn || '—'} · শিক্ষাবর্ষ: {result.data.session_name || '—'}
                  {result.data.roll_number ? ` · রোল: #${result.data.roll_number}` : ''}
                </div>
                {result.kind === 'certificate' && (
                  <div className="pt-1 font-mono text-emerald-700 font-bold">
                    সনদ নং: {result.data.certificate_no} · ধরন: {result.data.cert_type} · ইস্যু:{' '}
                    {result.data.issue_date}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2C59] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>মূল ওয়েবসাইটে ফিরে যান</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-500">
          Loading verification portal...
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
