'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import { Download, Printer, X } from 'lucide-react';
import { erpBtnPrimary, erpBtnSecondary } from './ui/erp-styles';
import type {
  AcademicSession,
  ClassSection,
  SchoolClass,
  StudentEnrollment,
  StudentGuardian,
  StudentRecord,
} from '@/types/erp';

interface StudentDirectoryPrintModalProps {
  students: StudentRecord[];
  enrollments: StudentEnrollment[];
  guardians: StudentGuardian[];
  classMap: Map<string, SchoolClass>;
  sessionMap: Map<string, AcademicSession>;
  sectionMap: Map<string, ClassSection>;
  filterSummary: {
    sessionLabel: string;
    classLabel: string;
    sectionLabel: string;
    addressLabel: string;
    searchLabel: string;
    statusLabel: string;
    sortLabel: string;
  };
  onClose: () => void;
}

const STATUS_LABELS: Record<StudentRecord['status'], string> = {
  active: 'সক্রিয়',
  inactive: 'নিষ্ক্রিয়',
  promoted: 'উত্তীর্ণ',
  graduated: 'পাসকৃত',
  transferred: 'টিসি প্রাপ্ত',
  suspended: 'স্থগিত',
};

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export function StudentDirectoryPrintModal({
  students,
  enrollments,
  guardians,
  classMap,
  sessionMap,
  sectionMap,
  filterSummary,
  onClose,
}: StudentDirectoryPrintModalProps) {
  const enrollmentByStudent = useMemo(() => {
    const map = new Map<string, StudentEnrollment>();
    for (const st of students) {
      const exact = enrollments.find(
        (e) => e.student_id === st.id && e.session_id === st.current_session_id
      );
      const fallback = enrollments.find((e) => e.student_id === st.id);
      if (exact || fallback) map.set(st.id, (exact || fallback)!);
    }
    return map;
  }, [students, enrollments]);

  const primaryPhoneByStudent = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of guardians) {
      if (g.phone && (g.is_primary || !map.has(g.student_id))) {
        map.set(g.student_id, g.phone);
      }
    }
    return map;
  }, [guardians]);

  const generatedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('bn-BD', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString('en-GB');
    }
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    const header = [
      'ক্রমিক',
      'রোল',
      'Student ID',
      'নাম (বাংলা)',
      'Name (English)',
      'শিক্ষাবর্ষ',
      'শ্রেণি',
      'শাখা',
      'ঠিকানা',
      'মোবাইল',
      'রক্তের গ্রুপ',
      'অবস্থা',
    ];

    const rows = students.map((st, idx) => {
      const enr = enrollmentByStudent.get(st.id);
      const cls = st.current_class_id ? classMap.get(st.current_class_id) : null;
      const ses = st.current_session_id ? sessionMap.get(st.current_session_id) : null;
      const sec = st.current_section_id ? sectionMap.get(st.current_section_id) : null;
      const phone = st.phone || primaryPhoneByStudent.get(st.id) || '';
      const addr = st.present_address || st.permanent_address || '';

      return [
        idx + 1,
        enr?.roll_number ?? '',
        st.student_code,
        st.full_name_bn,
        st.full_name_en,
        ses?.name || '',
        cls?.name_bn || '',
        sec?.name_bn || 'সাধারণ',
        addr,
        phone,
        st.blood_group || '',
        STATUS_LABELS[st.status] || st.status,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    // UTF-8 BOM ensures Excel opens Bengali Unicode properly
    const csv = '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MRHS_Students_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="print-modal-root fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-start justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="print-modal-panel w-full max-w-6xl bg-white rounded-2xl shadow-2xl border border-[#E2E8F0] my-4 overflow-hidden">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div>
            <h3 className="text-sm font-bold text-[#172033]">
              শিক্ষার্থী তালিকা প্রিন্ট ও PDF প্রিভিউ ({students.length} জন)
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              PDF ডাউনলোড করতে &ldquo;প্রিন্ট / PDF সংরক্ষণ&rdquo; ক্লিক করে প্রিন্ট ডায়ালগে <strong>Save as PDF</strong> নির্বাচন করুন।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className={erpBtnSecondary}
            >
              <Download className="w-4 h-4 text-[#15803D]" />
              <span>Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className={erpBtnPrimary}
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট / PDF সংরক্ষণ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Landscape Document */}
        <div className="printable-document print-report-landscape print-document-frame bg-white text-slate-900 p-5 sm:p-8 space-y-4">
          {/* Institutional Header */}
          <div className="print-keep-together border-b-2 border-[#0F2C59] pb-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0">
                <Image
                  src="/school-logo.png"
                  alt="মদনপুর রহমানিয়া উচ্চ বিদ্যালয়"
                  fill
                  sizes="56px"
                  className="object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#0F2C59] leading-tight">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                </h1>
                <p className="text-[11px] font-medium text-slate-700">
                  Madanpur Rahmania High School · স্থাপিত: ১৯৩৭ ইং · EIIN: 112380
                </p>
                <p className="text-[10.5px] text-slate-600">
                  মদনপুর, বন্দর, নারায়ণগঞ্জ
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block px-2.5 py-1 rounded bg-[#0F2C59] text-white text-[10.5px] font-bold tracking-wide">
                শিক্ষার্থী তালিকা ও ঠিকানা রিপোর্ট
              </span>
              <div className="text-[10.5px] text-slate-600 mt-1 tabular-nums">
                মোট শিক্ষার্থী: <strong className="text-slate-900">{students.length} জন</strong>
              </div>
              <div className="text-[10px] text-slate-500">
                তারিখ: {generatedDate}
              </div>
            </div>
          </div>

          {/* Active Filters Summary */}
          <div className="print-keep-together flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-slate-700">
            <span>
              <strong>শিক্ষাবর্ষ:</strong> {filterSummary.sessionLabel}
            </span>
            <span>
              <strong>শ্রেণি:</strong> {filterSummary.classLabel}
            </span>
            <span>
              <strong>শাখা:</strong> {filterSummary.sectionLabel}
            </span>
            {filterSummary.addressLabel && (
              <span>
                <strong>ঠিকানা/এলাকা:</strong> {filterSummary.addressLabel}
              </span>
            )}
            {filterSummary.searchLabel && (
              <span>
                <strong>অনুসন্ধান:</strong> {filterSummary.searchLabel}
              </span>
            )}
            <span>
              <strong>অবস্থা:</strong> {filterSummary.statusLabel}
            </span>
            <span>
              <strong>ক্রম:</strong> {filterSummary.sortLabel}
            </span>
          </div>

          {/* Tabular Directory */}
          <div className="print-table-wrap overflow-x-auto border border-slate-300 rounded-md">
            <table className="print-table print-table-compact w-full text-[11px] text-left border-collapse">
              <thead className="bg-[#0F2C59] text-white">
                <tr>
                  <th className="border border-slate-300/40 px-2 py-2 text-center w-10">ক্র.</th>
                  <th className="border border-slate-300/40 px-2 py-2 text-center w-14">রোল</th>
                  <th className="border border-slate-300/40 px-2 py-2 whitespace-nowrap w-28">Student ID</th>
                  <th className="border border-slate-300/40 px-2.5 py-2">শিক্ষার্থীর নাম</th>
                  <th className="border border-slate-300/40 px-2 py-2 whitespace-nowrap">শ্রেণি ও শাখা</th>
                  <th className="border border-slate-300/40 px-2.5 py-2">ঠিকানা / এলাকা</th>
                  <th className="border border-slate-300/40 px-2 py-2 whitespace-nowrap w-28">মোবাইল</th>
                  <th className="border border-slate-300/40 px-2 py-2 text-center w-20">অবস্থা</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-6 text-slate-500">
                      নির্বাচিত ফিল্টারে কোনো শিক্ষার্থী পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  students.map((st, idx) => {
                    const enr = enrollmentByStudent.get(st.id);
                    const cls = st.current_class_id ? classMap.get(st.current_class_id) : null;
                    const sec = st.current_section_id ? sectionMap.get(st.current_section_id) : null;
                    const phone = st.phone || primaryPhoneByStudent.get(st.id) || '—';
                    const addr = st.present_address || st.permanent_address || '—';

                    return (
                      <tr key={st.id} className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold text-[#0F2C59] tabular-nums">
                          {enr?.roll_number ?? '—'}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 font-mono text-[10px] tabular-nums whitespace-nowrap">
                          {st.student_code}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          <div className="font-bold text-slate-900 leading-snug">
                            {st.full_name_bn}
                          </div>
                          {st.full_name_en && st.full_name_en !== st.full_name_bn && (
                            <div className="text-[9.5px] text-slate-600 leading-tight">
                              {st.full_name_en}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 whitespace-nowrap">
                          {cls?.name_bn || '—'}
                          {sec ? ` (${sec.name_bn})` : ''}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-slate-800 leading-snug">
                          {addr}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 font-mono text-[10px] tabular-nums whitespace-nowrap">
                          {phone}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center whitespace-nowrap">
                          {STATUS_LABELS[st.status] || st.status}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Institutional Sign-off */}
          <div className="print-signature-block pt-10 grid grid-cols-2 gap-12 text-center text-[11px] text-slate-700">
            <div>
              <div className="border-t border-slate-400 pt-1.5 font-semibold text-slate-900 w-48 mx-auto">
                প্রস্তুতকারী / শ্রেণি শিক্ষক
              </div>
              <div className="text-[9.5px] text-slate-500">স্বাক্ষর ও তারিখ</div>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-1.5 font-semibold text-slate-900 w-48 mx-auto">
                প্রধান শিক্ষক
              </div>
              <div className="text-[9.5px] text-slate-500">মদনপুর রহমানিয়া উচ্চ বিদ্যালয়</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
