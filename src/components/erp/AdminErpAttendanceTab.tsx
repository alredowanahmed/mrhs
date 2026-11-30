'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CalendarCheck, Check, X, RefreshCw, BarChart3 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAuthHeaders } from '@/lib/supabase/auth';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpCard,
  erpInput,
  erpSelect,
  erpSubCard,
} from './ui/erp-styles';
import { StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  AttendanceCorrection,
  AttendanceRecord,
  SchoolClass,
  StudentEnrollment,
  StudentRecord,
} from '@/types/erp';

interface AdminErpAttendanceTabProps {
  onToast: (msg: string) => void;
}

export function AdminErpAttendanceTab({ onToast }: AdminErpAttendanceTabProps) {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>([]);

  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [monthFilter, setMonthFilter] = useState(() => new Date().toISOString().slice(0, 7));

  const [draftOverrides, setDraftOverrides] = useState<
    Record<string, 'present' | 'absent' | 'late' | 'excused'>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  const fetchBaseData = useCallback(async () => {
    const [ses, cls, st, enr, cor] = await Promise.all([
      (supabase.from('academic_sessions') as any).select('*').order('start_date', { ascending: false }),
      (supabase.from('school_classes') as any).select('*').order('display_order', { ascending: true }),
      (supabase.from('students') as any).select('*'),
      (supabase.from('student_enrollments') as any).select('*').order('roll_number', { ascending: true }),
      (supabase.from('attendance_corrections') as any).select('*').order('created_at', { ascending: false }),
    ]);
    return {
      sesList: (ses.data || []) as AcademicSession[],
      clsList: (cls.data || []) as SchoolClass[],
      stList: (st.data || []) as StudentRecord[],
      enrList: (enr.data || []) as StudentEnrollment[],
      corList: (cor.data || []) as AttendanceCorrection[],
    };
  }, []);

  const applyBaseData = useCallback((d: Awaited<ReturnType<typeof fetchBaseData>>) => {
    setSessions(d.sesList);
    setClasses(d.clsList);
    setStudents(d.stList);
    setEnrollments(d.enrList);
    setCorrections(d.corList);
    const cur = d.sesList.find((s) => s.is_current) || d.sesList[0];
    if (cur) setSessionId((p) => p || cur.id);
    if (d.clsList[0]) setClassId((p) => p || d.clsList[0].id);
  }, []);

  const loadBase = useCallback(async () => {
    try {
      const d = await fetchBaseData();
      applyBaseData(d);
    } catch (err: any) {
      onToast('উপস্থিতি তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchBaseData, applyBaseData, onToast]);

  const loadMonthlyRecords = useCallback(async () => {
    if (!sessionId || !classId || !monthFilter) return;
    const start = `${monthFilter}-01`;
    const endDate = new Date(Number(monthFilter.slice(0, 4)), Number(monthFilter.slice(5, 7)), 0);
    const end = `${monthFilter}-${String(endDate.getDate()).padStart(2, '0')}`;

    const { data } = await (supabase.from('attendance_records') as any)
      .select('*')
      .eq('session_id', sessionId)
      .eq('class_id', classId)
      .gte('attendance_date', start)
      .lte('attendance_date', end);
    setRecords(data || []);
  }, [sessionId, classId, monthFilter]);

  useEffect(() => {
    let active = true;
    fetchBaseData()
      .then((d) => {
        if (active) applyBaseData(d);
      })
      .catch((err: any) => {
        if (active) onToast('উপস্থিতি তথ্য লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBaseData, applyBaseData, onToast]);

  useEffect(() => {
    if (!sessionId || !classId || !monthFilter) return;
    let active = true;
    const start = `${monthFilter}-01`;
    const endDate = new Date(Number(monthFilter.slice(0, 4)), Number(monthFilter.slice(5, 7)), 0);
    const end = `${monthFilter}-${String(endDate.getDate()).padStart(2, '0')}`;

    (supabase.from('attendance_records') as any)
      .select('*')
      .eq('session_id', sessionId)
      .eq('class_id', classId)
      .gte('attendance_date', start)
      .lte('attendance_date', end)
      .then(({ data }: any) => {
        if (active) setRecords(data || []);
      });

    return () => {
      active = false;
    };
  }, [sessionId, classId, monthFilter]);

  const classEnrollments = useMemo(
    () => enrollments.filter((e) => e.session_id === sessionId && e.class_id === classId),
    [enrollments, sessionId, classId]
  );

  const draftStatus = useMemo(() => {
    const next: Record<string, 'present' | 'absent' | 'late' | 'excused'> = {};
    for (const enr of classEnrollments) {
      const overrideKey = `${date}:${enr.student_id}`;
      if (draftOverrides[overrideKey]) {
        next[enr.student_id] = draftOverrides[overrideKey];
      } else {
        const existing = records.find(
          (r) => r.student_id === enr.student_id && r.attendance_date === date
        );
        next[enr.student_id] = existing?.status || 'present';
      }
    }
    return next;
  }, [classEnrollments, records, date, draftOverrides]);

  const handleSaveAttendance = async () => {
    if (!sessionId || !classId || classEnrollments.length === 0) return;
    setIsSaving(true);
    try {
      const rows = classEnrollments.map((enr) => ({
        session_id: sessionId,
        class_id: classId,
        section_id: enr.section_id || null,
        student_id: enr.student_id,
        enrollment_id: enr.id,
        attendance_date: date,
        status: draftStatus[enr.student_id] || 'present',
        updated_at: new Date().toISOString(),
      }));

      const { error } = await (supabase.from('attendance_records') as any).upsert(rows, {
        onConflict: 'student_id,attendance_date',
      });
      if (error) throw error;
      onToast(`${date} তারিখের উপস্থিতি সংরক্ষিত হয়েছে।`);
      loadMonthlyRecords();
    } catch (err: any) {
      onToast('উপস্থিতি সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCorrectionDecision = async (correctionId: string, decision: 'approved' | 'rejected') => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/attendance/correction', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ correctionId, decision }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      onToast(decision === 'approved' ? 'উপস্থিতি সংশোধন অনুমোদিত হয়েছে।' : 'সংশোধন অনুরোধ বাতিল হয়েছে।');
      loadBase();
      loadMonthlyRecords();
    } catch (err: any) {
      onToast('সিদ্ধান্ত সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>উপস্থিতি রেজিস্টার লোড হচ্ছে...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      <div className={`${erpCard} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-[#15803D]" />
            <span>দৈনিক উপস্থিতি রেজিস্টার (Daily Attendance)</span>
          </h3>
          <button
            type="button"
            onClick={handleSaveAttendance}
            disabled={isSaving || classEnrollments.length === 0}
            className={erpBtnPrimary}
          >
            {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'উপস্থিতি সংরক্ষণ করুন'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <select
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            className={erpSelect}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className={erpSelect}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_bn}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setMonthFilter(e.target.value.slice(0, 7));
            }}
            className={erpInput}
          />
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className={`${erpInput} font-mono tabular-nums`}
          />
        </div>

        {classEnrollments.length === 0 ? (
          <p className="text-[#64748B] py-6 text-center">এই শ্রেণিতে কোনো নিবন্ধিত শিক্ষার্থী নেই।</p>
        ) : (
          <div className="space-y-2">
            {classEnrollments.map((enr) => {
              const st = students.find((s) => s.id === enr.student_id);
              const val = draftStatus[enr.student_id] || 'present';
              const monthRecs = records.filter((r) => r.student_id === enr.student_id);
              const presentDays = monthRecs.filter(
                (r) => r.status === 'present' || r.status === 'late'
              ).length;
              const pct = monthRecs.length > 0 ? Math.round((presentDays / monthRecs.length) * 100) : 0;

              return (
                <div
                  key={enr.id}
                  className={`${erpSubCard} flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3`}
                >
                  <div>
                    <span className="font-mono font-bold text-[#15803D] mr-2 tabular-nums">
                      #{enr.roll_number}
                    </span>
                    <span className="font-semibold text-[#172033]">{st?.full_name_bn || 'Student'}</span>
                    <span className="ml-2 text-[#64748B] font-mono tabular-nums">
                      ({monthFilter}: {pct}% · {presentDays}/{monthRecs.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['present', 'absent', 'late', 'excused'] as const).map((statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() =>
                          setDraftOverrides((prev) => ({
                            ...prev,
                            [`${date}:${enr.student_id}`]: statusOption,
                          }))
                        }
                        className={`min-h-[34px] px-3 py-1 rounded-lg font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                          val === statusOption
                            ? statusOption === 'present'
                              ? 'bg-[#15803D] text-white border-[#15803D]'
                              : statusOption === 'absent'
                              ? 'bg-[#DC2626] text-white border-[#DC2626]'
                              : 'bg-[#D97706] text-white border-[#D97706]'
                            : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {statusOption === 'present'
                          ? 'উপস্থিত'
                          : statusOption === 'absent'
                          ? 'অনুপস্থিত'
                          : statusOption === 'late'
                          ? 'বিলম্ব'
                          : 'ছুটি'}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={`${erpCard} p-5 space-y-3`}>
        <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#15803D]" />
          <span>উপস্থিতি সংশোধন অনুরোধ (Correction Approvals)</span>
        </h3>
        {corrections.length === 0 ? (
          <p className="text-[#64748B] py-3">কোনো উপস্থিতি সংশোধন অনুরোধ নেই।</p>
        ) : (
          <div className="space-y-2">
            {corrections.map((c) => {
              const st = students.find((s) => s.id === c.student_id);
              return (
                <div
                  key={c.id}
                  className={`${erpSubCard} flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5`}
                >
                  <div>
                    <div className="font-semibold text-[#172033]">
                      {st?.full_name_bn || 'Student'} ({c.previous_status} → {c.requested_status})
                    </div>
                    <div className="text-[#64748B] mt-0.5">{c.reason}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.approval_status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCorrectionDecision(c.id, 'approved')}
                          className={erpBtnPrimary}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>অনুমোদন</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCorrectionDecision(c.id, 'rejected')}
                          className={erpBtnDanger}
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>বাতিল</span>
                        </button>
                      </>
                    ) : (
                      <StatusBadge tone={getSemanticTone(c.approval_status)}>
                        {c.approval_status}
                      </StatusBadge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
