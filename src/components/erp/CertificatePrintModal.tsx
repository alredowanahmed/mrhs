'use client';

import React from 'react';
import Image from 'next/image';
import { FileBadge2, Printer, ShieldCheck, X } from 'lucide-react';
import { QrCodeSvg } from './QrCodeSvg';
import type { StudentCertificate, StudentRecord } from '@/types/erp';

interface CertificatePrintModalProps {
  certificate: StudentCertificate;
  student?: StudentRecord | null;
  classLabel?: string | null;
  sectionLabel?: string | null;
  sessionName?: string | null;
  rollNumber?: number | null;
  onClose: () => void;
}

const CERT_META: Record<
  StudentCertificate['cert_type'],
  {
    titleBn: string;
    titleEn: string;
    bodyBn: (name: string, code: string) => string;
    bodyEn: (name: string, code: string) => string;
  }
> = {
  testimonial: {
    titleBn: 'প্রশংসাপত্র',
    titleEn: 'TESTIMONIAL',
    bodyBn: (name, code) =>
      `এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, ${name} (স্থায়ী আইডি: ${code}) মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের একজন নিয়মিত ও সুশৃঙ্খল শিক্ষার্থী ছিলেন। বিদ্যালয়ে অধ্যয়নকালে তাঁর আচরণ ও নৈতিক চরিত্র সন্তোষজনক ছিল এবং বিদ্যালয়ের শৃঙ্খলা-বিরোধী কোনো কাজে তিনি জড়িত ছিলেন না। আমরা তাঁর উজ্জ্বল ভবিষ্যৎ ও সার্বিক সাফল্য কামনা করি।`,
    bodyEn: (name, code) =>
      `This is to certify that ${name} (Permanent ID: ${code}) has been a bona fide student of Madanpur Rahmania High School. To the best of our knowledge, the student bears a good moral character and did not take part in any activity subversive of institutional discipline. We wish the student every success in life.`,
  },
  transfer_certificate: {
    titleBn: 'ছাড়পত্র (টিসি)',
    titleEn: 'TRANSFER CERTIFICATE',
    bodyBn: (name, code) =>
      `এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, ${name} (স্থায়ী আইডি: ${code}) মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের নথিভুক্ত শিক্ষার্থী ছিলেন। বিধি মোতাবেক সকল পাওনাদি পরিশোধ ও প্রয়োজনীয় প্রক্রিয়া সম্পন্ন সাপেক্ষে তাঁকে এই ছাড়পত্র প্রদান করা হলো। তাঁর উত্তম আচরণ ও সর্বাঙ্গীণ মঙ্গল কামনা করছি।`,
    bodyEn: (name, code) =>
      `This is to certify that ${name} (Permanent ID: ${code}) was a duly enrolled student of Madanpur Rahmania High School. Having fulfilled the required institutional formalities, this Transfer Certificate is hereby issued. We wish the student well in future academic pursuits.`,
  },
  character: {
    titleBn: 'চারিত্রিক সনদপত্র',
    titleEn: 'CHARACTER CERTIFICATE',
    bodyBn: (name, code) =>
      `এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, ${name} (স্থায়ী আইডি: ${code}) মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের একজন শিক্ষার্থী। আমাদের জানামতে তিনি সৎ, ভদ্র, নিয়মানুবর্তী ও উত্তম চরিত্রের অধিকারী এবং রাষ্ট্র বা বিদ্যালয়ের শৃঙ্খলা-বিরোধী কোনো কর্মকাণ্ডে জড়িত ছিলেন না।`,
    bodyEn: (name, code) =>
      `This is to certify that ${name} (Permanent ID: ${code}) of Madanpur Rahmania High School bears a commendable moral character, is courteous and disciplined, and has not been involved in any activity detrimental to institutional conduct or public order.`,
  },
  studentship: {
    titleBn: 'অধ্যয়ন প্রত্যয়নপত্র',
    titleEn: 'STUDENTSHIP CERTIFICATE',
    bodyBn: (name, code) =>
      `এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, ${name} (স্থায়ী আইডি: ${code}) বর্তমানে মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের একজন নিয়মিত অধ্যয়নরত শিক্ষার্থী। বিদ্যালয়ের অফিসিয়াল নথি অনুযায়ী এই প্রত্যয়নপত্রটি তাঁর পরিচয় ও অধ্যয়নের প্রমাণ হিসেবে প্রদান করা হলো।`,
    bodyEn: (name, code) =>
      `This is to certify that ${name} (Permanent ID: ${code}) is currently a regular, bona fide student enrolled at Madanpur Rahmania High School as per official institutional records.`,
  },
  merit: {
    titleBn: 'মেধা সনদপত্র',
    titleEn: 'CERTIFICATE OF MERIT',
    bodyBn: (name, code) =>
      `এই মর্মে সগৌরবে স্বীকৃতি প্রদান করা যাচ্ছে যে, ${name} (স্থায়ী আইডি: ${code}) মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে অধ্যয়নকালে প্রশংসনীয় একাডেমিক দক্ষতা ও কৃতিত্বের স্বাক্ষর রেখেছেন। এই মেধা ও অধ্যবসায়ের স্বীকৃতিস্বরূপ তাঁকে এই সনদপত্র প্রদান করা হলো।`,
    bodyEn: (name, code) =>
      `This Certificate of Merit is proudly awarded to ${name} (Permanent ID: ${code}) of Madanpur Rahmania High School in recognition of commendable academic dedication and distinguished performance.`,
  },
};

export function CertificatePrintModal({
  certificate,
  student,
  classLabel,
  sectionLabel,
  sessionName,
  rollNumber,
  onClose,
}: CertificatePrintModalProps) {
  const meta = CERT_META[certificate.cert_type] || CERT_META.testimonial;
  const studentNameBn = student?.full_name_bn || 'শিক্ষার্থী';
  const studentNameEn = student?.full_name_en || studentNameBn;
  const studentCode = student?.student_code || '—';

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mrhsedubd.vercel.app';
  const verifyUrl = `${origin}/verify?code=${encodeURIComponent(certificate.verification_code)}`;
  const isRevoked = certificate.status === 'revoked';

  return (
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="print-modal-panel w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen-only toolbar */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#E2E8F0] text-[#172033] no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileBadge2 className="w-4 h-4 text-[#15803D]" />
            <span>ডিজিটাল সনদপত্র প্রিন্ট / PDF (A4 Portrait)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF সংরক্ষণ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] hover:text-[#172033] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Formal Certificate (A4 Portrait) */}
        <div className="printable-document print-certificate print-document-frame relative bg-white text-slate-900 p-8 sm:p-12 m-4 print:m-0 border-4 border-double border-[#0F2C59] shadow-[inset_0_0_0_2px_#D4AF37] min-h-[760px] flex flex-col justify-between overflow-hidden">
          {/* Subtle Crest Watermark */}
          <div
            aria-hidden="true"
            className="print-watermark-crest absolute inset-0 flex items-center justify-center opacity-[0.045]"
          >
            <div className="relative w-80 h-80">
              <Image
                src="https://e.top4top.io/p_39650apt91.png"
                alt=""
                fill
                sizes="320px"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            </div>
          </div>

          {/* Revoked Watermark Overlay */}
          {isRevoked && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              <span className="border-4 border-rose-600 text-rose-600/80 text-5xl font-black tracking-[0.2em] uppercase px-8 py-3 -rotate-12 bg-white/80">
                REVOKED / বাতিল
              </span>
            </div>
          )}

          {/* Top Institutional Header */}
          <div className="relative z-10 space-y-5">
            <div className="flex items-start justify-between gap-4 text-[11px] print:text-[8.5pt] font-mono text-slate-600 border-b border-slate-200 pb-2.5 tabular-nums">
              <div>
                <span className="text-slate-500">সনদ নং / Cert. No: </span>
                <strong className="text-[#0F2C59]">{certificate.certificate_no}</strong>
              </div>
              <div>
                <span className="text-slate-500">ইস্যুর তারিখ / Date: </span>
                <strong className="text-slate-900">{certificate.issue_date}</strong>
              </div>
            </div>

            <div className="text-center space-y-2 pt-2">
              <div className="relative w-20 h-20 mx-auto">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="Madanpur Rahmania High School Crest"
                  fill
                  sizes="80px"
                  referrerPolicy="no-referrer"
                  className="object-contain"
                />
              </div>
              <h1 className="text-2xl sm:text-3xl print:text-[21pt] font-bold tracking-tight text-[#0F2C59] leading-tight">
                মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
              </h1>
              <div className="print-doc-serif text-sm sm:text-base print:text-[11.5pt] font-bold tracking-wide text-slate-800 uppercase">
                Madanpur Rahmania High School
              </div>
              <div className="text-xs print:text-[8.5pt] text-slate-600">
                মদনপুর, বন্দর, নারায়ণগঞ্জ · মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা
              </div>
              <div className="inline-flex items-center gap-3 px-4 py-1 rounded-full bg-slate-50 border border-slate-300 text-[11px] print:text-[8pt] font-mono font-semibold text-[#0F2C59] tabular-nums">
                <span>EIIN: 112380</span>
                <span>·</span>
                <span>Center Code: 848</span>
                <span>·</span>
                <span>Est. 1937</span>
              </div>
            </div>

            {/* Certificate Title Ribbon */}
            <div className="text-center pt-5 pb-3">
              <div className="inline-block border-y-2 border-[#D4AF37] px-8 py-2">
                <h2 className="text-2xl print:text-[18pt] font-bold text-[#0F2C59] leading-snug">
                  {meta.titleBn}
                </h2>
                <div className="print-doc-serif text-xs print:text-[9.5pt] font-bold tracking-[0.22em] text-amber-700 uppercase mt-0.5">
                  {meta.titleEn}
                </div>
              </div>
            </div>
          </div>

          {/* Formal Certificate Body */}
          <div className="relative z-10 space-y-5 my-6">
            <p className="text-[15px] print:text-[11.5pt] leading-[1.9] text-slate-900 text-justify indent-8">
              {meta.bodyBn(studentNameBn, studentCode)}
            </p>

            <p className="print-doc-serif italic text-[13.5px] print:text-[10.5pt] leading-[1.75] text-slate-700 text-justify indent-8">
              {meta.bodyEn(studentNameEn, studentCode)}
            </p>

            {/* Verified Student Metadata Strip */}
            <div className="print-keep-together grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-2.5 bg-slate-50/90 border border-slate-300 rounded-lg px-4 py-3 text-xs print:text-[8.5pt] tabular-nums">
              <div>
                <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">স্থায়ী আইডি (Permanent ID)</span>
                <strong className="font-mono text-[#0F2C59]">{studentCode}</strong>
              </div>
              {student?.date_of_birth && (
                <div>
                  <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">জন্ম তারিখ (Date of Birth)</span>
                  <strong className="font-mono text-slate-900">{student.date_of_birth}</strong>
                </div>
              )}
              {sessionName && (
                <div>
                  <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">শিক্ষাবর্ষ (Session)</span>
                  <strong className="font-mono text-slate-900">{sessionName}</strong>
                </div>
              )}
              {classLabel && (
                <div>
                  <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">শ্রেণি ও শাখা</span>
                  <strong className="text-slate-900">
                    {classLabel}
                    {sectionLabel ? ` (${sectionLabel})` : ''}
                  </strong>
                </div>
              )}
              {rollNumber != null && (
                <div>
                  <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">রোল নম্বর (Roll No.)</span>
                  <strong className="font-mono text-slate-900">#{rollNumber}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-500 block text-[10px] print:text-[7.5pt]">সনদের অবস্থা (Status)</span>
                <strong className={isRevoked ? 'text-rose-700' : 'text-emerald-700'}>
                  {isRevoked ? 'বাতিল (REVOKED)' : 'বৈধ ও ইস্যুকৃত (VERIFIED)'}
                </strong>
              </div>
            </div>

            {certificate.remarks && (
              <div className="print-keep-together border-l-4 border-[#0F2C59] bg-slate-50 px-4 py-2 text-xs print:text-[9pt] text-slate-800">
                <strong className="text-[#0F2C59]">বিশেষ মন্তব্য / Remarks: </strong>
                {certificate.remarks}
              </div>
            )}
          </div>

          {/* Bottom QR Verification & Signature Block */}
          <div className="relative z-10 print-keep-together space-y-6 pt-4">
            <div className="flex items-end justify-between gap-6">
              {/* Real Verification QR */}
              <div className="flex items-center gap-3 border border-slate-300 rounded-lg p-2.5 bg-white">
                <QrCodeSvg value={verifyUrl} size={74} className="shrink-0" />
                <div className="text-[10px] print:text-[7.5pt] text-slate-600 leading-snug max-w-[175px]">
                  <div className="inline-flex items-center gap-1 font-bold text-[#0F2C59] mb-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>QR যাচাইকরণ</span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 break-all">
                    {certificate.verification_code}
                  </div>
                  <div className="text-slate-500 mt-0.5">স্ক্যান করে অথবা /verify পেজে যাচাই করুন</div>
                </div>
              </div>

              {/* Official Signatories */}
              <div className="flex-1 grid grid-cols-2 gap-8 text-center text-xs print:text-[9pt] text-slate-700 pb-1">
                <div className="border-t border-slate-500 pt-1.5">
                  <div className="font-semibold text-slate-800">প্রস্তুতকারী</div>
                  <div className="text-[10px] print:text-[7.5pt] text-slate-500">Office Assistant</div>
                </div>
                <div className="border-t border-slate-500 pt-1.5">
                  <div className="font-bold text-[#0F2C59]">প্রধান শিক্ষক</div>
                  <div className="text-[10px] print:text-[7.5pt] text-slate-500">Head Teacher · MRHS</div>
                </div>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-300 pt-2 flex items-center justify-between text-[9.5px] print:text-[7.5pt] text-slate-500">
              <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় · EIIN: 112380 · অফিসিয়াল ডিজিটাল সনদপত্র</span>
              <span className="font-mono tabular-nums">Ref: {certificate.certificate_no}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
