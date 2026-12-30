'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { BarChart3, Download, FileSpreadsheet, Medal, Printer, RefreshCw, AlertTriangle } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from './ui/erp-styles';
import { StatCard, StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type { ClassSection } from '@/types/erp';

interface AdminExamReportsPanelProps {
  examId: string;
  sections: ClassSection[];
  onToast: (msg: string) => void;
  defaultView?: 'merit' | 'tabulation' | 'class_sheet' | 'subject_stats';
}

export function AdminExamReportsPanel({
  examId,
  sections,
  onToast,
  defaultView = 'merit',
}: AdminExamReportsPanelProps) {
  const [sectionFilter, setSectionFilter] = useState('');
  const [reportView, setReportView] = useState<'merit' | 'tabulation' | 'class_sheet' | 'subject_stats'>(
    defaultView
  );
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any | null>(null);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  const loadReports = useCallback(async (id: string, secId: string) => {
    const headers = await getAuthHeaders();
    const qs = new URLSearchParams({ examId: id });
    if (secId) qs.set('sectionId', secId);
    const res = await fetch(`/api/erp/exams/reports?${qs.toString()}`, { headers });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Report fetch failed');
    return json;
  }, []);

  useEffect(() => {
    if (!examId) return;
    let active = true;
    loadReports(examId, sectionFilter)
      .then((json) => {
        if (active) setReportData(json);
      })
      .catch((err: any) => {
        if (active) onToast('রিপোর্ট লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examId, sectionFilter, loadReports, onToast]);

  const exportCsv = () => {
    if (!reportData) return;
    const subjects = reportData.subjects || [];
    const rows = reportData.tabulation || [];
    const headerCols = [
      'Merit Position',
      'Roll',
      'Student ID',
      'Student Name (BN)',
      'Section',
      ...subjects.map((s: any) => `${s.code} (${s.name_en})`),
      'Total Full Marks',
      'Obtained Marks',
      'GPA',
      'Grade',
      'Status',
    ];
    const csvLines = [headerCols.join(',')];
    for (const r of rows) {
      const subVals = subjects.map((s: any) => {
        const m = r.subject_marks?.[s.subject_id];
        if (!m) return '';
        if (m.attendance_status === 'absent') return 'AB';
        if (m.attendance_status === 'exempted') return 'EX';
        return `${m.total_marks} (${m.grade_letter})`;
      });
      const line = [
        r.scoped_merit_position ?? '',
        r.roll_number ?? '',
        `"${r.student_code}"`,
        `"${String(r.full_name_bn || '').replace(/"/g, '""')}"`,
        `"${String(r.section_name_bn || '').replace(/"/g, '""')}"`,
        ...subVals.map((v: string) => `"${v}"`),
        r.total_full_marks,
        r.obtained_marks,
        r.gpa,
        r.grade_letter,
        r.result_status,
      ];
      csvLines.push(line.join(','));
    }

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabulation-${reportData.exam?.name_en || 'exam'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !reportData) {
    return (
      <div className="py-10 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>ট্যাবুলেশন ও মেধা বিশ্লেষণ তৈরি হচ্ছে...</span>
      </div>
    );
  }

  if (!reportData) return null;

  const { exam, subjects, tabulation, meritList, subjectAnalytics, overallStats } = reportData;
  const classSections = sections.filter((s) => s.class_id === exam?.class_id);

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard label="নিবন্ধিত শিক্ষার্থী" value={`${overallStats.enrolledCount} জন`} />
        <StatCard
          label="মূল্যায়িত / উত্তীর্ণ"
          value={`${overallStats.passCount} / ${overallStats.evaluatedCount}`}
          tone="green"
        />
        <StatCard label="পাসের হার" value={`${overallStats.passRate}%`} tone="green" />
        <StatCard label="গড় GPA" value={Number(overallStats.averageGpa).toFixed(2)} />
        <StatCard
          label="অকৃতকার্য"
          value={`${overallStats.failCount} জন`}
          tone={overallStats.failCount > 0 ? 'error' : 'neutral'}
        />
      </div>

      {overallStats.weakestSubjects?.length > 0 && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3.5 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#D97706]">
            <AlertTriangle className="w-4 h-4" /> দুর্বল বিষয় বিশ্লেষণ (সর্বনিম্ন পাস হার):
          </span>
          {overallStats.weakestSubjects.map((ws: any) => (
            <span
              key={ws.subject_id}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#FDE68A] text-[#172033] tabular-nums"
            >
              {ws.name_bn}: <strong className="text-[#D97706]">{ws.pass_rate}%</strong> পাস (গড়{' '}
              {ws.average_marks})
            </span>
          ))}
        </div>
      )}

      <div className={`${erpCard} p-3.5 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'merit', label: 'মেধাতালিকা (Merit)', icon: Medal },
            { id: 'tabulation', label: 'ট্যাবুলেশন শীট', icon: FileSpreadsheet },
            { id: 'class_sheet', label: 'শ্রেণি ফলাফল শীট', icon: FileSpreadsheet },
            { id: 'subject_stats', label: 'বিষয়ভিত্তিক বিশ্লেষণ', icon: BarChart3 },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setReportView(btn.id as any)}
                className={reportView === btn.id ? erpBtnPrimary : erpBtnSecondary}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className={erpSelect}
          >
            <option value="">সকল শাখা (Full Class)</option>
            {classSections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name_bn} ({sec.stream})
              </option>
            ))}
          </select>

          <button type="button" onClick={exportCsv} className={erpBtnSecondary}>
            <Download className="w-3.5 h-3.5 text-[#15803D]" />
            <span>CSV এক্সপোর্ট</span>
          </button>

          <button type="button" onClick={() => setPrintPreviewOpen(true)} className={erpBtnPrimary}>
            <Printer className="w-3.5 h-3.5" />
            <span>PDF রিপোর্ট প্রিন্ট</span>
          </button>
        </div>
      </div>

      {reportView === 'merit' && (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>মেধাক্রম</th>
                <th className={erpTh}>রোল</th>
                <th className={erpTh}>শিক্ষার্থীর নাম ও আইডি</th>
                <th className={erpTh}>শাখা</th>
                <th className={`${erpTh} text-center`}>প্রাপ্ত / পূর্ণমান</th>
                <th className={`${erpTh} text-center`}>GPA</th>
                <th className={`${erpTh} text-center`}>গ্রেড</th>
              </tr>
            </thead>
            <tbody>
              {meritList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                    উত্তীর্ণ শিক্ষার্থীর মেধাতালিকা এখনো তৈরি হয়নি। আগে ফলাফল হিসাব করুন।
                  </td>
                </tr>
              ) : (
                meritList.map((r: any) => (
                  <tr key={r.student_id} className={erpTr}>
                    <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                      #{r.scoped_merit_position}
                    </td>
                    <td className={`${erpTd} font-mono tabular-nums`}>#{r.roll_number}</td>
                    <td className={erpTd}>
                      <div className="font-semibold text-[#172033]">{r.full_name_bn}</div>
                      <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                        {r.student_code}
                      </div>
                    </td>
                    <td className={erpTd}>{r.section_name_bn}</td>
                    <td className={`${erpTd} text-center font-mono tabular-nums`}>
                      {r.obtained_marks} / {r.total_full_marks}
                    </td>
                    <td className={`${erpTd} text-center font-mono font-bold text-[#15803D] tabular-nums`}>
                      {Number(r.gpa).toFixed(2)}
                    </td>
                    <td className={`${erpTd} text-center font-bold`}>{r.grade_letter}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {reportView === 'tabulation' && (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>রোল</th>
                <th className={erpTh}>শিক্ষার্থী</th>
                {subjects.map((s: any) => (
                  <th key={s.subject_id} className={`${erpTh} text-center`}>
                    {s.code}
                    <div className="text-[10px] font-normal text-[#64748B]">{s.name_bn}</div>
                  </th>
                ))}
                <th className={`${erpTh} text-center`}>মোট</th>
                <th className={`${erpTh} text-center`}>GPA</th>
                <th className={`${erpTh} text-center`}>মেধা</th>
              </tr>
            </thead>
            <tbody>
              {tabulation.map((r: any) => (
                <tr key={r.student_id} className={erpTr}>
                  <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                    #{r.roll_number}
                  </td>
                  <td className={`${erpTd} whitespace-nowrap font-semibold`}>{r.full_name_bn}</td>
                  {subjects.map((s: any) => {
                    const m = r.subject_marks?.[s.subject_id];
                    return (
                      <td key={s.subject_id} className={`${erpTd} text-center font-mono tabular-nums`}>
                        {!m ? (
                          <span className="text-[#94A3B8]">—</span>
                        ) : m.attendance_status === 'absent' ? (
                          <span className="text-[#DC2626] font-semibold">AB</span>
                        ) : m.attendance_status === 'exempted' ? (
                          <span className="text-[#D97706] font-semibold">EX</span>
                        ) : (
                          <span>
                            {m.total_marks}
                            <span className="text-[10px] text-[#64748B] ml-1">({m.grade_letter})</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className={`${erpTd} text-center font-mono font-bold tabular-nums`}>
                    {r.obtained_marks}
                  </td>
                  <td className={`${erpTd} text-center font-mono font-bold text-[#15803D] tabular-nums`}>
                    {Number(r.gpa).toFixed(2)}
                  </td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>
                    {r.scoped_merit_position ? `#${r.scoped_merit_position}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportView === 'class_sheet' && (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>রোল</th>
                <th className={erpTh}>স্টুডেন্ট আইডি</th>
                <th className={erpTh}>নাম</th>
                <th className={`${erpTh} text-center`}>মোট নম্বর</th>
                <th className={`${erpTh} text-center`}>GPA</th>
                <th className={`${erpTh} text-center`}>গ্রেড</th>
                <th className={`${erpTh} text-center`}>মেধা</th>
                <th className={`${erpTh} text-center`}>অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              {tabulation.map((r: any) => (
                <tr key={r.student_id} className={erpTr}>
                  <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                    #{r.roll_number}
                  </td>
                  <td className={`${erpTd} font-mono text-[#64748B] tabular-nums`}>{r.student_code}</td>
                  <td className={`${erpTd} font-semibold`}>{r.full_name_bn}</td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>
                    {r.obtained_marks} / {r.total_full_marks}
                  </td>
                  <td className={`${erpTd} text-center font-mono font-bold tabular-nums`}>
                    {Number(r.gpa).toFixed(2)}
                  </td>
                  <td className={`${erpTd} text-center font-bold`}>{r.grade_letter}</td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>
                    {r.scoped_merit_position ? `#${r.scoped_merit_position}` : '—'}
                  </td>
                  <td className={`${erpTd} text-center`}>
                    <StatusBadge tone={getSemanticTone(r.result_status)}>
                      {r.result_status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportView === 'subject_stats' && (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>বিষয়</th>
                <th className={`${erpTh} text-center`}>পূর্ণমান / পাস</th>
                <th className={`${erpTh} text-center`}>মূল্যায়িত</th>
                <th className={`${erpTh} text-center`}>অনুপস্থিত</th>
                <th className={`${erpTh} text-center`}>বাকি এন্ট্রি</th>
                <th className={`${erpTh} text-center`}>সর্বোচ্চ</th>
                <th className={`${erpTh} text-center`}>সর্বনিম্ন</th>
                <th className={`${erpTh} text-center`}>গড় নম্বর</th>
                <th className={`${erpTh} text-center`}>পাসের হার</th>
              </tr>
            </thead>
            <tbody>
              {subjectAnalytics.map((sa: any) => (
                <tr key={sa.subject_id} className={erpTr}>
                  <td className={`${erpTd} font-semibold`}>
                    {sa.name_bn}{' '}
                    <span className="text-[#64748B] font-mono tabular-nums">({sa.code})</span>
                  </td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>
                    {sa.full_marks} / {sa.pass_marks}
                  </td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>{sa.evaluated_count}</td>
                  <td className={`${erpTd} text-center font-mono text-[#D97706] tabular-nums`}>
                    {sa.absent_count}
                  </td>
                  <td className={`${erpTd} text-center font-mono text-[#DC2626] tabular-nums`}>
                    {sa.missing_count}
                  </td>
                  <td className={`${erpTd} text-center font-mono text-[#16A34A] font-bold tabular-nums`}>
                    {sa.highest_marks}
                  </td>
                  <td className={`${erpTd} text-center font-mono text-[#DC2626] tabular-nums`}>
                    {sa.lowest_marks}
                  </td>
                  <td className={`${erpTd} text-center font-mono tabular-nums`}>{sa.average_marks}</td>
                  <td className={`${erpTd} text-center font-mono font-bold text-[#15803D] tabular-nums`}>
                    {sa.pass_rate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {printPreviewOpen && (
        <div
          className={`print-modal-root ${erpModalOverlay}`}
          onClick={() => setPrintPreviewOpen(false)}
        >
          <div
            className={`print-modal-panel ${erpModalPanel} max-w-6xl`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] no-print">
              <span className="font-bold text-sm text-[#172033]">
                প্রিন্ট / PDF রিপোর্ট প্রিভিউ ({reportView === 'tabulation' ? 'A4 Landscape' : 'A4 Portrait'})
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={() => window.print()} className={erpBtnPrimary}>
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট / PDF</span>
                </button>
                <button type="button" onClick={() => setPrintPreviewOpen(false)} className={erpBtnSecondary}>
                  বন্ধ করুন
                </button>
              </div>
            </div>

            <div
              className={`printable-document print-document-frame ${
                reportView === 'tabulation' ? 'print-report-landscape' : 'print-transcript'
              } p-6 bg-white text-[#172033] space-y-4`}
            >
              <div className="print-keep-together border-b-2 border-[#0F2C59] pb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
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
                    <h2 className="text-lg print:text-[14pt] font-bold text-[#0F2C59]">
                      মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                    </h2>
                    <div className="text-[11px] print:text-[8pt] text-[#64748B]">
                      EIIN: 112380 · Center Code: 848 · বন্দর, নারায়ণগঞ্জ
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sm print:text-[10.5pt] text-[#15803D]">
                    {reportView === 'merit'
                      ? 'মেধাতালিকা (MERIT LIST)'
                      : reportView === 'tabulation'
                      ? 'ট্যাবুলেশন শীট (TABULATION SHEET)'
                      : reportView === 'subject_stats'
                      ? 'বিষয়ভিত্তিক ফলাফল বিশ্লেষণ'
                      : 'শ্রেণি ফলাফল শীট (CLASS RESULT SHEET)'}
                  </div>
                  <div className="text-xs print:text-[8.5pt] text-[#475569]">
                    {exam.name_bn} · {exam.class_name_bn} · শিক্ষাবর্ষ {exam.session_name}
                  </div>
                  <div className="text-[10px] print:text-[7pt] text-[#64748B] tabular-nums mt-0.5">
                    মুদ্রণের তারিখ: {new Date().toISOString().split('T')[0]}
                  </div>
                </div>
              </div>

              {reportView === 'subject_stats' ? (
                <div className="print-table-wrap">
                  <table className="print-table w-full text-xs print:text-[8.5pt] border-collapse border border-[#CBD5E1] tabular-nums">
                    <thead className="bg-[#0F2C59] text-white">
                      <tr>
                        <th className="p-2 border border-[#CBD5E1] text-left">বিষয়</th>
                        <th className="p-2 border border-[#CBD5E1] text-center">মূল্যায়িত</th>
                        <th className="p-2 border border-[#CBD5E1] text-center">সর্বোচ্চ</th>
                        <th className="p-2 border border-[#CBD5E1] text-center">সর্বনিম্ন</th>
                        <th className="p-2 border border-[#CBD5E1] text-center">গড়</th>
                        <th className="p-2 border border-[#CBD5E1] text-center">পাসের হার</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjectAnalytics.map((sa: any, idx: number) => (
                        <tr key={sa.subject_id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                          <td className="p-2 border border-[#CBD5E1] font-semibold">{sa.name_bn}</td>
                          <td className="p-2 border border-[#CBD5E1] text-center font-mono">{sa.evaluated_count}</td>
                          <td className="p-2 border border-[#CBD5E1] text-center font-mono">{sa.highest_marks}</td>
                          <td className="p-2 border border-[#CBD5E1] text-center font-mono">{sa.lowest_marks}</td>
                          <td className="p-2 border border-[#CBD5E1] text-center font-mono">{sa.average_marks}</td>
                          <td className="p-2 border border-[#CBD5E1] text-center font-bold font-mono">{sa.pass_rate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="print-table-wrap">
                  <table
                    className={`print-table ${
                      reportView === 'tabulation' ? 'print-table-compact' : ''
                    } w-full text-[11px] print:text-[7.8pt] border-collapse border border-[#CBD5E1] tabular-nums`}
                  >
                    <thead className="bg-[#0F2C59] text-white">
                      <tr>
                        <th className="p-1.5 border border-[#CBD5E1]">মেধা</th>
                        <th className="p-1.5 border border-[#CBD5E1]">রোল</th>
                        <th className="p-1.5 border border-[#CBD5E1] text-left">নাম ও আইডি</th>
                        {reportView === 'tabulation' &&
                          subjects.map((s: any) => (
                            <th key={s.subject_id} className="p-1.5 border border-[#CBD5E1] text-center">
                              {s.code}
                            </th>
                          ))}
                        <th className="p-1.5 border border-[#CBD5E1] text-center">মোট নম্বর</th>
                        <th className="p-1.5 border border-[#CBD5E1] text-center">GPA</th>
                        <th className="p-1.5 border border-[#CBD5E1] text-center">গ্রেড</th>
                        <th className="p-1.5 border border-[#CBD5E1] text-center">অবস্থা</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(reportView === 'merit' ? meritList : tabulation).map((r: any, idx: number) => (
                        <tr key={r.student_id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                          <td className="p-1.5 border border-[#CBD5E1] font-mono text-center">
                            {r.scoped_merit_position ? `#${r.scoped_merit_position}` : '—'}
                          </td>
                          <td className="p-1.5 border border-[#CBD5E1] font-mono text-center">#{r.roll_number}</td>
                          <td className="p-1.5 border border-[#CBD5E1]">
                            <span className="font-bold">{r.full_name_bn}</span> ({r.student_code})
                          </td>
                          {reportView === 'tabulation' &&
                            subjects.map((s: any) => {
                              const m = r.subject_marks?.[s.subject_id];
                              return (
                                <td key={s.subject_id} className="p-1.5 border border-[#CBD5E1] text-center font-mono">
                                  {!m
                                    ? '—'
                                    : m.attendance_status === 'absent'
                                    ? 'AB'
                                    : m.attendance_status === 'exempted'
                                    ? 'EX'
                                    : `${m.total_marks} (${m.grade_letter})`}
                                </td>
                              );
                            })}
                          <td className="p-1.5 border border-[#CBD5E1] text-center font-mono">
                            {r.obtained_marks}/{r.total_full_marks}
                          </td>
                          <td className="p-1.5 border border-[#CBD5E1] text-center font-mono font-bold text-[#0F2C59]">
                            {Number(r.gpa).toFixed(2)}
                          </td>
                          <td className="p-1.5 border border-[#CBD5E1] text-center font-bold">{r.grade_letter}</td>
                          <td className="p-1.5 border border-[#CBD5E1] text-center uppercase">{r.result_status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="print-signature-block pt-8 grid grid-cols-3 gap-8 text-center text-xs print:text-[8.5pt] text-[#475569]">
                <div className="border-t border-slate-500 pt-1.5">শ্রেণি শিক্ষক</div>
                <div className="border-t border-slate-500 pt-1.5">পরীক্ষা নিয়ন্ত্রক</div>
                <div className="border-t border-slate-500 pt-1.5 font-bold text-[#0F2C59]">প্রধান শিক্ষক</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
