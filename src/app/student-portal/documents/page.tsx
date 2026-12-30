'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileBadge2, FolderOpen, Lock, Printer } from 'lucide-react';
import { useStudentPortal } from '@/components/erp/StudentPortalContext';
import { CertificatePrintModal } from '@/components/erp/CertificatePrintModal';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusBadge,
  getSemanticTone,
} from '@/components/erp/ui/ErpPrimitives';
import { erpBtnPrimary, erpBtnSecondary, erpSubCard } from '@/components/erp/ui/erp-styles';
import type { StudentCertificate } from '@/types/erp';

export default function StudentDocumentsPage() {
  const { activeStudent, studentCertificates, myAdmissions, handleOpenSignedDocument } = useStudentPortal();
  const [printingCert, setPrintingCert] = useState<StudentCertificate | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader
        title="ডকুমেন্ট ও সনদপত্র (Documents & Certificates)"
        description="বিদ্যালয় কর্তৃক ইস্যুকৃত সনদপত্র এবং নিরাপদ প্রাইভেট ডকুমেন্ট ভল্ট।"
      />

      <SectionCard title="ইস্যুকৃত সনদপত্র" subtitle="QR ও যাচাই কোডযুক্ত অফিসিয়াল সনদ">
        {studentCertificates.length === 0 ? (
          <EmptyState
            icon={FileBadge2}
            title="কোনো সনদপত্র ইস্যু করা হয়নি"
            description="প্রত্যয়নপত্র, প্রশংসাপত্র বা ছাড়পত্র ইস্যু হলে এখানে দেখা যাবে।"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studentCertificates.map((cert) => (
              <div key={cert.id} className={`${erpSubCard} p-3.5 text-xs flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-[#15803D] tabular-nums">{cert.certificate_no}</span>
                    <StatusBadge tone={getSemanticTone(cert.status)}>{cert.status}</StatusBadge>
                  </div>
                  <div className="font-semibold text-[#172033] uppercase mt-1">{cert.cert_type}</div>
                  <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                    ইস্যুর তারিখ: {cert.issue_date}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPrintingCert(cert)}
                    className={`${erpBtnPrimary} !min-h-[34px] !px-3 !py-1.5 !text-[11px]`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>প্রিন্ট / PDF</span>
                  </button>
                  <Link
                    href={`/verify?code=${encodeURIComponent(cert.verification_code)}`}
                    target="_blank"
                    className={`${erpBtnSecondary} !min-h-[34px] !px-2.5 !py-1.5 !text-[11px]`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>যাচাই</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="নিরাপদ ব্যক্তিগত নথিপত্র (Signed Private Vault)"
        subtitle="সার্ভার-সাইন্ড অস্থায়ী লিংকের মাধ্যমে আপনার সংরক্ষিত নথি দেখুন"
      >
        {myAdmissions.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="কোনো প্রাইভেট ডকুমেন্ট পাওয়া যায়নি"
            description="অনলাইন ভর্তি আবেদনের সময় আপলোডকৃত ছবি ও জন্ম নিবন্ধন এখানে সুরক্ষিত থাকে।"
          />
        ) : (
          <div className="space-y-3">
            {myAdmissions.map((adm) => (
              <div key={adm.id} className={`${erpSubCard} p-3.5 text-xs space-y-2.5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#172033] tabular-nums">{adm.application_no}</span>
                  <span className="text-[#64748B]">{adm.student_name_bn}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {adm.student_photo_url && (
                    <button
                      type="button"
                      onClick={() => handleOpenSignedDocument(adm.student_photo_url!, activeStudent?.id, adm.id)}
                      className={erpBtnSecondary}
                    >
                      <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>শিক্ষার্থীর ছবি</span>
                    </button>
                  )}
                  {adm.birth_certificate_url && (
                    <button
                      type="button"
                      onClick={() => handleOpenSignedDocument(adm.birth_certificate_url!, activeStudent?.id, adm.id)}
                      className={erpBtnSecondary}
                    >
                      <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>জন্ম নিবন্ধন সনদ</span>
                    </button>
                  )}
                  {Array.isArray(adm.extra_documents) &&
                    adm.extra_documents.map((doc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleOpenSignedDocument(doc.ref, activeStudent?.id, adm.id)}
                        className={erpBtnSecondary}
                      >
                        <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{doc.title || doc.fileName || `নথি #${idx + 1}`}</span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {printingCert && (
        <CertificatePrintModal
          certificate={printingCert}
          student={activeStudent}
          onClose={() => setPrintingCert(null)}
        />
      )}
    </div>
  );
}
