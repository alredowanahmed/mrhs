'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Hash,
  Link2,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpLabel,
  erpSelect,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from './ui/erp-styles';
import { StatusBadge, getSemanticTone } from './ui/ErpPrimitives';
import type {
  AcademicSession,
  ClassSection,
  GuardianRecord,
  SchoolClass,
  StudentRecord,
} from '@/types/erp';

interface RollPanelProps {
  sessions: AcademicSession[];
  classes: SchoolClass[];
  sections: ClassSection[];
  onToast: (msg: string) => void;
  onRefreshParent: () => void;
}

export function AdminRollManagementPanel({
  sessions,
  classes,
  sections,
  onToast,
  onRefreshParent,
}: RollPanelProps) {
  const defaultSessionId = useMemo(
    () => sessions.find((s) => s.is_current)?.id || sessions[0]?.id || '',
    [sessions]
  );
  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');

  const effectiveSessionId = sessionId || defaultSessionId;
  const effectiveClassId = classId || classes[0]?.id || '';

  const [loading, setLoading] = useState(false);
  const [startingRoll, setStartingRoll] = useState('1');
  const [nextAutoRoll, setNextAutoRoll] = useState(1);
  const [roster, setRoster] = useState<any[]>([]);
  const [rollEdits, setRollEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingStart, setSavingStart] = useState(false);

  const fetchRoster = useCallback(async (sId: string, cId: string, secId: string) => {
    const headers = await getAuthHeaders();
    const params = new URLSearchParams({ sessionId: sId, classId: cId });
    if (secId) params.set('sectionId', secId);
    const res = await fetch(`/api/erp/rolls?${params.toString()}`, {
      headers,
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to load roll roster');
    return json;
  }, []);

  const applyRoster = useCallback((json: any) => {
    setStartingRoll(String(json.startingRoll || 1));
    setNextAutoRoll(json.nextAutoRoll || 1);
    setRoster(json.enrollments || []);
    const edits: Record<string, string> = {};
    for (const row of json.enrollments || []) {
      edits[row.id] = String(row.roll_number);
    }
    setRollEdits(edits);
  }, []);

  const loadRoster = useCallback(async () => {
    if (!effectiveSessionId || !effectiveClassId) return;
    setLoading(true);
    try {
      const json = await fetchRoster(effectiveSessionId, effectiveClassId, sectionId);
      applyRoster(json);
    } catch (err: any) {
      onToast('রোল তালিকা লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [effectiveSessionId, effectiveClassId, sectionId, fetchRoster, applyRoster, onToast]);

  useEffect(() => {
    if (!effectiveSessionId || !effectiveClassId) return;
    let active = true;
    fetchRoster(effectiveSessionId, effectiveClassId, sectionId)
      .then((json) => {
        if (active) applyRoster(json);
      })
      .catch((err: any) => {
        if (active) onToast('রোল তালিকা লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveSessionId, effectiveClassId, sectionId, fetchRoster, applyRoster, onToast]);

  const handleSaveStartingRoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveSessionId || !effectiveClassId) return;
    setSavingStart(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/rolls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          mode: 'set_starting_roll',
          sessionId: effectiveSessionId,
          classId: effectiveClassId,
          sectionId: sectionId || null,
          startingRoll: Math.max(1, Number(startingRoll) || 1),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Save failed');
      onToast(`প্রারম্ভিক রোল নম্বর #${json.startingRoll} সংরক্ষিত হয়েছে।`);
      await loadRoster();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    } finally {
      setSavingStart(false);
    }
  };

  const handleManualRollUpdate = async (enrollmentId: string) => {
    const val = Math.max(1, Number(rollEdits[enrollmentId]) || 0);
    if (!val) return;
    setSavingId(enrollmentId);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/rolls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          mode: 'assign_manual_roll',
          enrollmentId,
          rollNumber: val,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      onToast(`রোল নম্বর #${val} আপডেট হয়েছে।`);
      await loadRoster();
      onRefreshParent();
    } catch (err: any) {
      onToast('রোল আপডেট ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
              <Hash className="w-4 h-4 text-[#15803D]" />
              <span>রোল নম্বর ব্যবস্থাপনা ও প্রারম্ভিক সংখ্যা নির্ধারণ</span>
            </h3>
            <p className="text-[#64748B] text-xs mt-0.5">
              শিক্ষাবর্ষ, শ্রেণি ও শাখা অনুযায়ী স্বয়ংক্রিয় পরবর্তী রোল ও ম্যানুয়াল রোল পরিবর্তন করুন।
            </p>
          </div>
          <StatusBadge tone="brand">
            পরবর্তী অটো রোল: #{nextAutoRoll}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={effectiveSessionId}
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
            value={effectiveClassId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSectionId('');
            }}
            className={erpSelect}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_bn}
              </option>
            ))}
          </select>
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className={erpSelect}
          >
            <option value="">সাধারণ / সকল শাখা</option>
            {sections
              .filter((sec) => sec.class_id === effectiveClassId)
              .map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name_bn} ({sec.shift === 'morning' ? 'প্রভাতি' : sec.shift === 'combined' ? 'সম্মিলিত' : 'দিবা'} · {sec.gender_group === 'boys' ? 'ছাত্র' : sec.gender_group === 'girls' ? 'ছাত্রী' : 'সম্মিলিত'})
                </option>
              ))}
          </select>
          <form onSubmit={handleSaveStartingRoll} className="flex gap-2">
            <input
              type="number"
              min={1}
              value={startingRoll}
              onChange={(e) => setStartingRoll(e.target.value)}
              title="Starting Roll Number"
              className={`${erpInput} w-24 font-mono tabular-nums`}
            />
            <button
              type="submit"
              disabled={savingStart}
              className={`${erpBtnPrimary} flex-1`}
            >
              {savingStart ? 'সংরক্ষণ...' : 'শুরুর রোল সেট'}
            </button>
          </form>
        </div>
      </div>

      <div className={erpTableWrap}>
        {loading ? (
          <div className="py-10 text-center text-[#64748B] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
            <span>রোল তালিকা লোড হচ্ছে...</span>
          </div>
        ) : roster.length === 0 ? (
          <div className="py-10 text-center text-[#64748B]">
            এই শ্রেণি ও শিক্ষাবর্ষে কোনো এনরোল্ড শিক্ষার্থী নেই।
          </div>
        ) : (
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>Student ID</th>
                <th className={erpTh}>শিক্ষার্থীর নাম</th>
                <th className={erpTh}>বিভাগ / স্ট্যাটাস</th>
                <th className={erpTh}>রোল নম্বর</th>
                <th className={`${erpTh} text-right`}>সংরক্ষণ</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((row) => (
                <tr key={row.id} className={erpTr}>
                  <td className={`${erpTd} font-mono font-bold text-[#15803D] tabular-nums`}>
                    {row.student?.student_code || '—'}
                  </td>
                  <td className={erpTd}>
                    <div className="font-semibold text-[#172033]">{row.student?.full_name_bn}</div>
                    <div className="text-[11px] text-[#64748B]">{row.student?.full_name_en}</div>
                  </td>
                  <td className={erpTd}>
                    <span className="text-[#475569] mr-2">{row.stream}</span>
                    <StatusBadge tone={getSemanticTone(row.enrollment_status)}>
                      {row.enrollment_status}
                    </StatusBadge>
                  </td>
                  <td className={erpTd}>
                    <input
                      type="number"
                      min={1}
                      value={rollEdits[row.id] ?? String(row.roll_number)}
                      onChange={(e) => setRollEdits((p) => ({ ...p, [row.id]: e.target.value }))}
                      className={`${erpInput} w-24 min-h-[36px] py-1 font-mono tabular-nums`}
                    />
                  </td>
                  <td className={`${erpTd} text-right`}>
                    <button
                      type="button"
                      disabled={savingId === row.id}
                      onClick={() => handleManualRollUpdate(row.id)}
                      className={erpBtnSecondary}
                    >
                      <Save className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>{savingId === row.id ? '...' : 'আপডেট'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

interface GuardianDirectoryProps {
  students: StudentRecord[];
  onToast: (msg: string) => void;
  onRefreshParent: () => void;
}

export function AdminGuardianDirectoryPanel({
  students,
  onToast,
  onRefreshParent,
}: GuardianDirectoryProps) {
  const [loading, setLoading] = useState(true);
  const [guardians, setGuardians] = useState<GuardianRecord[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    guardianId: '',
    studentId: '',
    relation: 'father' as 'father' | 'mother' | 'legal_guardian',
    fullNameBn: '',
    fullNameEn: '',
    phone: '',
    email: '',
    nidNumber: '',
    occupation: '',
    presentAddress: '',
    isPrimary: false,
  });
  const effectiveStudentId = form.studentId || students[0]?.id || '';
  const [submitting, setSubmitting] = useState(false);

  const fetchDirectory = useCallback(async () => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/erp/guardians', { headers, cache: 'no-store' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to load guardians');
    return json;
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchDirectory();
      setGuardians(json.guardians || []);
      setLinks(json.links || []);
    } catch (err: any) {
      onToast('অভিভাবক তালিকা লোড ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [fetchDirectory, onToast]);

  useEffect(() => {
    let active = true;
    fetchDirectory()
      .then((json) => {
        if (!active) return;
        setGuardians(json.guardians || []);
        setLinks(json.links || []);
      })
      .catch((err: any) => {
        if (active) onToast('অভিভাবক তালিকা লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDirectory, onToast]);

  const handleLinkOrCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId) {
      onToast('একজন শিক্ষার্থী নির্বাচন করুন।');
      return;
    }
    setSubmitting(true);
    try {
      const headers = await getAuthHeaders();
      const payload = form.guardianId
        ? {
            guardianId: form.guardianId,
            studentId: effectiveStudentId,
            relation: form.relation,
            isPrimary: form.isPrimary,
          }
        : {
            studentId: effectiveStudentId,
            relation: form.relation,
            isPrimary: form.isPrimary,
            fullNameBn: form.fullNameBn,
            fullNameEn: form.fullNameEn,
            phone: form.phone,
            email: form.email,
            nidNumber: form.nidNumber,
            occupation: form.occupation,
            presentAddress: form.presentAddress,
          };

      const res = await fetch('/api/erp/guardians', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Operation failed');
      onToast('অভিভাবক ও শিক্ষার্থীর সম্পর্ক সংরক্ষিত হয়েছে।');
      setForm((p) => ({
        ...p,
        guardianId: '',
        fullNameBn: '',
        fullNameEn: '',
        phone: '',
        email: '',
        nidNumber: '',
        occupation: '',
        presentAddress: '',
      }));
      await loadDirectory();
      onRefreshParent();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlink = async (linkId: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/guardians', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ linkId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unlink failed');
      onToast('শিক্ষার্থীর সাথে অভিভাবকের সংযোগ বিচ্ছিন্ন হয়েছে।');
      await loadDirectory();
      onRefreshParent();
    } catch (err: any) {
      onToast('ত্রুটি: ' + (err?.message || ''));
    }
  };

  const filteredGuardians = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guardians;
    return guardians.filter(
      (g) =>
        g.full_name_bn.toLowerCase().includes(q) ||
        (g.full_name_en && g.full_name_en.toLowerCase().includes(q)) ||
        g.phone.includes(q) ||
        (g.email && g.email.toLowerCase().includes(q))
    );
  }, [guardians, search]);

  return (
    <div className="space-y-5 text-xs">
      <form
        onSubmit={handleLinkOrCreate}
        className={`${erpCard} p-4 sm:p-5 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#15803D]" />
            <span>অভিভাবক তৈরি ও একাধিক শিক্ষার্থীর সাথে সংযুক্তি (Multi-Ward Link)</span>
          </h3>
          <span className="text-xs text-[#64748B]">
            একই অভিভাবককে একাধিক সন্তান/শিক্ষার্থীর সাথে যুক্ত করতে পারবেন
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={erpLabel}>বিদ্যমান অভিভাবক নির্বাচন (ঐচ্ছিক)</label>
            <select
              value={form.guardianId}
              onChange={(e) => setForm((p) => ({ ...p, guardianId: e.target.value }))}
              className={`${erpSelect} w-full`}
            >
              <option value="">+ নতুন অভিভাবক তৈরি করুন</option>
              {guardians.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.full_name_bn} ({g.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={erpLabel}>শিক্ষার্থী নির্বাচন *</label>
            <select
              value={effectiveStudentId}
              onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
              className={`${erpSelect} w-full`}
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name_bn} ({st.student_code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={erpLabel}>সম্পর্ক *</label>
            <select
              value={form.relation}
              onChange={(e: any) => setForm((p) => ({ ...p, relation: e.target.value }))}
              className={`${erpSelect} w-full`}
            >
              <option value="father">পিতা (Father)</option>
              <option value="mother">মাতা (Mother)</option>
              <option value="legal_guardian">আইনগত অভিভাবক (Legal Guardian)</option>
            </select>
          </div>
        </div>

        {!form.guardianId && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <input
              type="text"
              required
              placeholder="অভিভাবকের নাম (বাংলা) *"
              value={form.fullNameBn}
              onChange={(e) => setForm((p) => ({ ...p, fullNameBn: e.target.value }))}
              className={erpInput}
            />
            <input
              type="tel"
              required
              placeholder="মোবাইল নম্বর *"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className={`${erpInput} font-mono tabular-nums`}
            />
            <input
              type="email"
              placeholder="ইমেইল (ঐচ্ছিক)"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className={erpInput}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPrimary}
              onChange={(e) => setForm((p) => ({ ...p, isPrimary: e.target.checked }))}
              className="accent-[#15803D]"
            />
            <span>প্রাথমিক অভিভাবক হিসেবে চিহ্নিত করুন</span>
          </label>
          <button
            type="submit"
            disabled={submitting}
            className={erpBtnPrimary}
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'অভিভাবক সংযুক্ত করুন'}</span>
          </button>
        </div>
      </form>

      <div className={`${erpCard} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm font-bold text-[#172033] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            <span>নিবন্ধিত অভিভাবক ও সংযুক্ত সন্তান/শিক্ষার্থীরা ({filteredGuardians.length} জন)</span>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম, মোবাইল বা ইমেইল দিয়ে খুঁজুন..."
            className={`${erpInput} sm:w-72`}
          />
        </div>

        {loading ? (
          <div className="py-8 text-center text-[#64748B]">লোড হচ্ছে...</div>
        ) : filteredGuardians.length === 0 ? (
          <div className="py-8 text-center text-[#64748B]">কোনো অভিভাবক পাওয়া যায়নি।</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredGuardians.map((g) => {
              const gLinks = links.filter((l) => l.guardian_id === g.id);
              return (
                <div key={g.id} className={`${erpSubCard} p-4 space-y-2.5`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#172033] text-sm flex items-center gap-2">
                        <span>{g.full_name_bn}</span>
                        {g.user_id && (
                          <StatusBadge tone="success">
                            <UserCheck className="w-3 h-3 mr-1" /> পোর্টাল সক্রিয়
                          </StatusBadge>
                        )}
                      </div>
                      <div className="font-mono text-[#15803D] font-semibold mt-0.5 tabular-nums">
                        {g.phone}
                      </div>
                      {g.email && <div className="text-[#64748B] text-[11px]">{g.email}</div>}
                    </div>
                    <StatusBadge tone="neutral">{gLinks.length} জন শিক্ষার্থী</StatusBadge>
                  </div>

                  {gLinks.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                      {gLinks.map((lnk) => (
                        <div
                          key={lnk.id}
                          className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        >
                          <div className="truncate">
                            <span className="font-mono text-[#15803D] font-semibold mr-1.5 tabular-nums">
                              {lnk.student?.student_code || '—'}
                            </span>
                            <span className="text-[#172033] font-semibold">
                              {lnk.student?.full_name_bn || 'Student'}
                            </span>
                            <span className="text-[#64748B] ml-1.5 uppercase text-[10px]">
                              ({lnk.relation})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUnlink(lnk.id)}
                            title="সংযোগ বিচ্ছিন্ন করুন"
                            className={`${erpBtnDanger} min-h-[30px] px-2 py-1`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
