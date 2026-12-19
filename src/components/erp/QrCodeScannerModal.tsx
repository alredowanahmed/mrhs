'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import jsQR from 'jsqr';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  VideoOff,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { resolveStorageUrl } from '@/lib/supabase/storage';

interface QrCodeScannerModalProps {
  onClose: () => void;
}

interface VerificationResult {
  verified: boolean;
  kind: 'student_id' | 'certificate' | null;
  data: {
    student_code?: string;
    student_name_bn?: string;
    student_name_en?: string;
    photo_url?: string | null;
    status?: string;
    blood_group?: string | null;
    class_bn?: string | null;
    class_en?: string | null;
    section_bn?: string | null;
    section_en?: string | null;
    session_name?: string | null;
    roll_number?: number | null;
    certificate_no?: string;
    cert_type?: string;
    issue_date?: string;
  } | null;
}

function extractVerifyCode(rawPayload: string): string {
  const trimmed = rawPayload.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const paramCode = url.searchParams.get('code');
      if (paramCode) return paramCode.trim();
      const parts = url.pathname.split('/').filter(Boolean);
      return (parts[parts.length - 1] || '').trim();
    }
  } catch {
    // Not a full URL, treat as raw code
  }
  const codeMatch = trimmed.match(/[?&]code=([^&]+)/i);
  if (codeMatch?.[1]) {
    return decodeURIComponent(codeMatch[1]).trim();
  }
  return trimmed;
}

export function QrCodeScannerModal({ onClose }: QrCodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const isVerifyingRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualSecondFactor, setManualSecondFactor] = useState('');
  const [needsSecondFactor, setNeedsSecondFactor] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [lastScannedRaw, setLastScannedRaw] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const verifyCode = useCallback(
    async (rawText: string, extraFactor?: string) => {
      const code = extractVerifyCode(rawText);
      if (!code) {
        setVerifyError('QR কোড থেকে বৈধ শিক্ষার্থী আইডি বা টোকেন পাওয়া যায়নি।');
        return;
      }

      if (isVerifyingRef.current) return;
      isVerifyingRef.current = true;
      setIsVerifying(true);
      setVerifyError('');
      setLastScannedRaw(code);
      stopCamera();

      try {
        const factor = (extraFactor ?? manualSecondFactor).trim();
        const params = new URLSearchParams();
        if (/^\d{4}-\d{2}-\d{2}$/.test(factor)) {
          params.set('dob', factor);
        } else {
          const digits = factor.replace(/\D+/g, '');
          if (digits.length === 4) params.set('phoneLast4', digits);
        }
        const qs = params.toString();
        const res = await fetch(`/api/verify/${encodeURIComponent(code)}${qs ? `?${qs}` : ''}`, {
          method: 'GET',
          cache: 'no-store',
        });

        if (res.ok) {
          const json = (await res.json()) as VerificationResult;
          setNeedsSecondFactor(false);
          setResult(json);
          return;
        }

        // If public verification API returns 503 (missing service role key in local dev),
        // safely check authenticated RLS-accessible student records via separate .eq() calls
        if (res.status === 503 && /^[A-Za-z0-9_-]{3,80}$/.test(code)) {
          const stSelect =
            'id, student_code, full_name_bn, full_name_en, photo_url, status, current_session_id, current_class:school_classes(name_bn, name_en), current_section:class_sections(name_bn, name_en), current_session:academic_sessions(name)';
          const { data: stByToken } = await (supabase.from('students') as any)
            .select(stSelect)
            .eq('qr_token', code.toLowerCase())
            .limit(1)
            .maybeSingle();
          const st =
            stByToken ||
            (
              await (supabase.from('students') as any)
                .select(stSelect)
                .eq('student_code', code.toUpperCase())
                .limit(1)
                .maybeSingle()
            ).data;

          if (st) {
            setNeedsSecondFactor(false);
            setResult({
              verified: true,
              kind: 'student_id',
              data: {
                student_code: st.student_code,
                student_name_bn: st.full_name_bn,
                student_name_en: st.full_name_en,
                photo_url: st.photo_url || null,
                status: st.status,
                class_bn: st.current_class?.name_bn || null,
                class_en: st.current_class?.name_en || null,
                section_bn: st.current_section?.name_bn || null,
                section_en: st.current_section?.name_en || null,
                session_name: st.current_session?.name || null,
                roll_number: null,
              },
            });
            return;
          }
        }

        const errJson = await res.json().catch(() => ({}));
        if (errJson?.requiresSecondFactor) {
          setNeedsSecondFactor(true);
          setResult(null);
          setVerifyError(
            errJson.error ||
              'শিক্ষার্থী আইডি যাচাইয়ে জন্ম তারিখ (YYYY-MM-DD) অথবা মোবাইলের শেষ ৪ সংখ্যা দিন।'
          );
          return;
        }
        setResult({ verified: false, kind: null, data: null });
        if (res.status !== 404) {
          setVerifyError(errJson.error || 'QR যাচাই ব্যর্থ হয়েছে।');
        }
      } catch (err: any) {
        setVerifyError(err?.message || 'যাচাই সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
      } finally {
        setIsVerifying(false);
        isVerifyingRef.current = false;
      }
    },
    [manualSecondFactor, stopCamera]
  );

  const startCamera = useCallback(async () => {
    setCameraError('');
    setVerifyError('');
    setResult(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'এই ব্রাউজার বা ডিভাইসে লাইভ ক্যামেরা সাপোর্ট পাওয়া যায়নি। নিচের QR ছবি আপলোড অথবা কোড ইনপুট ব্যবহার করুন।'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();

      const scanFrame = () => {
        if (!streamRef.current || !videoRef.current || !canvasRef.current) return;
        const vid = videoRef.current;
        const canvas = canvasRef.current;
        if (vid.readyState === vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0 && vid.videoHeight > 0) {
          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (decoded?.data) {
              void verifyCode(decoded.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err: any) {
      stopCamera();
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'ক্যামেরা ব্যবহারের অনুমতি দেওয়া হয়নি। অনুগ্রহ করে ব্রাউজার সেটিংস থেকে ক্যামেরা পারমিশন দিন অথবা QR ছবি আপলোড করুন।'
          : err?.message || 'ক্যামেরা চালু করা যায়নি।'
      );
    }
  }, [stopCamera, verifyCode]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setVerifyError('');
    setResult(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Invalid image file.'));
        el.src = dataUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        setVerifyError('ছবি প্রসেস করা যায়নি।');
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (!decoded?.data) {
        setVerifyError('আপলোডকৃত ছবিতে কোনো স্পষ্ট QR কোড পাওয়া যায়নি। পরিষ্কার ছবি দিন অথবা আইডি লিখে যাচাই করুন।');
        return;
      }

      await verifyCode(decoded.data);
    } catch (err: any) {
      setVerifyError(err?.message || 'QR ছবি পড়া যায়নি।');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    void verifyCode(manualCode);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl text-xs text-[#172033]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#172033]">
                QR স্টুডেন্ট আইডি কার্ড স্ক্যানার ও যাচাই
              </h3>
              <p className="text-[11px] text-[#64748B]">
                ক্যামেরা স্ক্যান, QR ছবি আপলোড বা Student ID দিয়ে তাৎক্ষণিক যাচাই
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="বন্ধ করুন"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden canvas used for jsQR decoding */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Live Camera Viewport */}
        {!result && (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0] aspect-[4/3] flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              {cameraActive && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 border-2 border-[#16A34A] rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
                </div>
              )}
              {!cameraActive && (
                <div className="p-6 text-center space-y-3">
                  <Camera className="w-10 h-10 text-[#64748B] mx-auto" />
                  <p className="text-[#475569] text-xs max-w-xs mx-auto">
                    আইডি কার্ডের QR কোডটি ক্যামেরার সামনে ধরতে নিচের বাটনে ক্লিক করুন
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="min-h-[42px] px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>ক্যামেরা দিয়ে স্ক্যান শুরু করুন</span>
                  </button>
                </div>
              )}
            </div>

            {cameraActive && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#16A34A] font-medium flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  QR কোডের দিকে ক্যামেরা ধরে রাখুন...
                </span>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[38px] px-3.5 py-1.5 bg-white hover:bg-[#F8FAFC] text-[#172033] border border-[#E2E8F0] rounded-xl inline-flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer"
                >
                  <VideoOff className="w-3.5 h-3.5" />
                  <span>ক্যামেরা বন্ধ</span>
                </button>
              </div>
            )}

            {cameraError && (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Upload QR Image + Manual Lookup Fallback */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="min-h-[44px] px-4 py-2.5 bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl text-[#172033] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#15803D]" />
                <span>QR ছবি আপলোড করুন</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <form onSubmit={handleManualSubmit} className="space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="MRHS-2026-XXXX বা টোকেন"
                    className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl text-[#172033] font-mono text-xs focus:outline-none focus:border-[#15803D]"
                  />
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="min-h-[44px] px-3.5 bg-[#15803D] hover:bg-[#166534] text-white font-semibold rounded-xl inline-flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
                {(needsSecondFactor || manualSecondFactor.length > 0) && (
                  <input
                    type="text"
                    value={manualSecondFactor}
                    onChange={(e) => setManualSecondFactor(e.target.value)}
                    placeholder="YYYY-MM-DD বা মোবাইলের শেষ ৪ সংখ্যা"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-xl text-[#172033] font-mono text-[11px] focus:outline-none focus:border-[#15803D]"
                  />
                )}
              </form>
            </div>
          </div>
        )}

        {isVerifying && (
          <div className="py-6 text-center text-[#64748B] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
            <span>সার্ভারে যাচাই হচ্ছে ({lastScannedRaw})...</span>
          </div>
        )}

        {verifyError && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{verifyError}</span>
          </div>
        )}

        {/* Verification Output */}
        {result && (
          <div className="space-y-4">
            {result.verified && result.data ? (
              <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[#15803D] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {result.kind === 'certificate'
                        ? 'বৈধ সনদপত্র যাচাইকৃত (Verified Certificate)'
                        : 'বৈধ স্টুডেন্ট আইডি যাচাইকৃত (Verified Student ID)'}
                    </span>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
                </div>

                <div className="flex items-center gap-4 bg-white border border-[#E2E8F0] rounded-xl p-3.5">
                  {resolveStorageUrl(result.data.photo_url) ? (
                    <div className="relative w-14 h-16 rounded-xl overflow-hidden border border-[#E2E8F0] shrink-0">
                      <Image
                        src={resolveStorageUrl(result.data.photo_url)!}
                        alt={result.data.student_name_en || 'Student'}
                        fill
                        sizes="56px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="min-w-0 space-y-1">
                    <div className="font-mono font-bold text-[#15803D] tabular-nums">
                      {result.data.student_code}
                    </div>
                    <div className="text-sm font-bold text-[#172033] truncate">
                      {result.data.student_name_bn}
                    </div>
                    <div className="text-[#64748B] text-[11px] truncate">
                      {result.data.student_name_en}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-2.5">
                    <div className="text-[#64748B]">শ্রেণি ও শাখা</div>
                    <div className="font-semibold text-[#172033] mt-0.5">
                      {result.data.class_bn || result.data.class_en || '—'}
                      {result.data.section_bn ? ` (${result.data.section_bn})` : ''}
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-2.5">
                    <div className="text-[#64748B]">শিক্ষাবর্ষ ও রোল</div>
                    <div className="font-semibold text-[#172033] mt-0.5 tabular-nums">
                      {result.data.session_name || '—'}
                      {result.data.roll_number ? ` · রোল #${result.data.roll_number}` : ''}
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-2.5">
                    <div className="text-[#64748B]">স্ট্যাটাস</div>
                    <div className="font-bold text-[#16A34A] uppercase mt-0.5">
                      {result.data.status || 'active'}
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-2.5">
                    <div className="text-[#64748B]">
                      {result.kind === 'certificate' ? 'সনদ নম্বর' : 'শিক্ষার্থী আইডি'}
                    </div>
                    <div className="font-mono font-bold text-[#172033] mt-0.5">
                      {result.kind === 'certificate'
                        ? result.data.certificate_no || '—'
                        : result.data.student_code || '—'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-5 text-center space-y-2">
                <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
                <div className="font-bold text-[#172033] text-sm">আইডি বা কোডটি পাওয়া যায়নি</div>
                <p className="text-[#64748B] text-xs">
                  প্রদত্ত কোড (<span className="font-mono text-[#DC2626]">{lastScannedRaw}</span>) বিদ্যালয়ের ডাটাবেজে নিবন্ধিত নয়।
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setVerifyError('');
                  setManualCode('');
                }}
                className="flex-1 min-h-[42px] px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-semibold rounded-xl whitespace-nowrap cursor-pointer"
              >
                আরেকটি স্ক্যান করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 bg-white hover:bg-[#F8FAFC] text-[#172033] border border-[#E2E8F0] rounded-xl font-semibold whitespace-nowrap cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
