'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, Save, SlidersHorizontal, Trash2 } from 'lucide-react';
import { getAuthHeaders } from '@/lib/supabase/auth';
import { DEFAULT_BISE_DHAKA_SCALE } from '@/lib/erp/grading';
import {
  erpBtnDanger,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpLabel,
  erpSelect,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from './ui/erp-styles';
import { StatusBadge } from './ui/ErpPrimitives';
import type { GradingScale } from '@/types/erp';

interface AdminExamGradingPanelProps {
  onToast: (msg: string) => void;
  onScalesUpdated?: () => void;
}

interface EditableRuleRow {
  grade_letter: string;
  min_percentage: number;
  max_percentage: number;
  grade_point: number;
  remarks: string;
  is_passing: boolean;
}

export function AdminExamGradingPanel({ onToast, onScalesUpdated }: AdminExamGradingPanelProps) {
  const [scales, setScales] = useState<GradingScale[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('BISE Dhaka Standard Secondary GPA');
  const [description, setDescription] = useState('');
  const [maxGpa, setMaxGpa] = useState('5.0');
  const [roundingMode, setRoundingMode] = useState<'half_up' | 'floor' | 'ceil' | 'two_decimal'>('half_up');
  const [marksRounding, setMarksRounding] = useState<'half_up' | 'floor' | 'ceil' | 'none'>('half_up');
  const [optionalRule, setOptionalRule] = useState<'bise_bonus_above_2' | 'exclude_from_gpa' | 'include_as_regular'>('bise_bonus_above_2');
  const [optionalThreshold, setOptionalThreshold] = useState('2.0');
  const [failOnCompulsory, setFailOnCompulsory] = useState(true);
  const [requireComponentPass, setRequireComponentPass] = useState(false);
  const [tieBreaker, setTieBreaker] = useState<'gpa_then_marks_then_roll' | 'marks_then_gpa_then_roll' | 'dense_rank_gpa_marks'>('gpa_then_marks_then_roll');
  const [isDefault, setIsDefault] = useState(true);
  const [rules, setRules] = useState<EditableRuleRow[]>(() =>
    DEFAULT_BISE_DHAKA_SCALE.map((t) => ({
      grade_letter: t.grade,
      min_percentage: t.min_mark,
      max_percentage: t.max_mark,
      grade_point: t.gpa,
      remarks: t.remarks || '',
      is_passing: t.gpa > 0,
    }))
  );

  const loadScalesData = useCallback(async () => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/erp/exams/grading-scales', { headers });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to load grading scales');
    return (json.scales || []) as GradingScale[];
  }, []);

  const populateFormFromScale = useCallback((s: GradingScale) => {
    setEditingId(s.id);
    setName(s.name);
    setDescription(s.description || '');
    setMaxGpa(String(s.max_gpa ?? 5.0));
    setRoundingMode(s.rounding_mode || 'half_up');
    setMarksRounding(s.marks_rounding || 'half_up');
    setOptionalRule(s.optional_subject_rule || 'bise_bonus_above_2');
    setOptionalThreshold(String(s.optional_bonus_threshold ?? 2.0));
    setFailOnCompulsory(s.fail_on_any_compulsory !== false);
    setRequireComponentPass(Boolean(s.pass_requires_component_pass));
    setTieBreaker(s.tie_breaker_rule || 'gpa_then_marks_then_roll');
    setIsDefault(Boolean(s.is_default));
    if (s.rules && s.rules.length > 0) {
      setRules(
        s.rules.map((r) => ({
          grade_letter: r.grade_letter,
          min_percentage: Number(r.min_percentage),
          max_percentage: Number(r.max_percentage),
          grade_point: Number(r.grade_point),
          remarks: r.remarks || '',
          is_passing: Boolean(r.is_passing),
        }))
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadScalesData()
      .then((list) => {
        if (!active) return;
        setScales(list);
        if (list[0]) populateFormFromScale(list[0]);
      })
      .catch((err: any) => {
        if (active) onToast('গ্রেডিং স্কেল লোড ব্যর্থ: ' + (err?.message || ''));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadScalesData, populateFormFromScale, onToast]);

  const startNewScale = () => {
    setEditingId(undefined);
    setName('');
    setDescription('');
    setMaxGpa('5.0');
    setIsDefault(false);
    setRules(
      DEFAULT_BISE_DHAKA_SCALE.map((t) => ({
        grade_letter: t.grade,
        min_percentage: t.min_mark,
        max_percentage: t.max_mark,
        grade_point: t.gpa,
        remarks: t.remarks || '',
        is_passing: t.gpa > 0,
      }))
    );
  };

  const handleSaveScale = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/exams/grading-scales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          id: editingId,
          name,
          description: description || null,
          max_gpa: Number(maxGpa) || 5.0,
          rounding_mode: roundingMode,
          marks_rounding: marksRounding,
          optional_subject_rule: optionalRule,
          optional_bonus_threshold: Number(optionalThreshold) || 2.0,
          fail_on_any_compulsory: failOnCompulsory,
          pass_requires_component_pass: requireComponentPass,
          tie_breaker_rule: tieBreaker,
          is_default: isDefault,
          is_active: true,
          rules: rules.map((r, idx) => ({
            ...r,
            display_order: idx,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Save failed');

      onToast('গ্রেডিং স্কেল ও নীতিমালা সংরক্ষিত হয়েছে।');
      const list = await loadScalesData();
      setScales(list);
      if (json.scale) populateFormFromScale(json.scale);
      onScalesUpdated?.();
    } catch (err: any) {
      onToast('সংরক্ষণ ব্যর্থ: ' + (err?.message || ''));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-10 text-center text-[#64748B] text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
        <span>গ্রেডিং নীতিমালা লোড হচ্ছে...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
      <div className={`${erpCard} p-5 space-y-3`}>
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-[#172033] flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
            <span>সংরক্ষিত গ্রেডিং স্কেল ({scales.length})</span>
          </h4>
          <button
            type="button"
            onClick={startNewScale}
            className={erpBtnSecondary}
          >
            <Plus className="w-3.5 h-3.5 text-[#15803D]" />
            <span>নতুন স্কেল</span>
          </button>
        </div>

        <div className="space-y-2">
          {scales.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => populateFormFromScale(s)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                editingId === s.id
                  ? 'bg-[#F0FDF4] border-[#15803D] text-[#172033]'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#172033]">{s.name}</span>
                {s.is_default && <StatusBadge tone="success">Default</StatusBadge>}
              </div>
              <div className="text-[11px] text-[#64748B] mt-1 font-mono tabular-nums">
                Max GPA: {s.max_gpa} · {s.optional_subject_rule}
              </div>
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSaveScale}
        className={`${erpCard} lg:col-span-2 p-5 space-y-4`}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h4 className="text-sm font-bold text-[#172033]">
            {editingId ? 'গ্রেডিং নীতিমালা সম্পাদনা' : 'নতুন গ্রেডিং স্কেল তৈরি'}
          </h4>
          <button
            type="submit"
            disabled={saving}
            className={erpBtnPrimary}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'নীতিমালা সংরক্ষণ'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className={erpLabel}>স্কেলের নাম *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="উদা: BISE Dhaka Secondary GPA"
              className={erpInput}
            />
          </div>
          <div>
            <label className={erpLabel}>সর্বোচ্চ GPA</label>
            <input
              type="number"
              step="0.1"
              min={1}
              max={10}
              value={maxGpa}
              onChange={(e) => setMaxGpa(e.target.value)}
              className={`${erpInput} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className={erpLabel}>GPA রাউন্ডিং নিয়ম</label>
            <select
              value={roundingMode}
              onChange={(e: any) => setRoundingMode(e.target.value)}
              className={`${erpSelect} w-full`}
            >
              <option value="half_up">Half-Up (২ দশমিক)</option>
              <option value="two_decimal">Standard 2-Decimal</option>
              <option value="floor">Floor (নিচের দিকে)</option>
              <option value="ceil">Ceil (উপরের দিকে)</option>
            </select>
          </div>
          <div>
            <label className={erpLabel}>নম্বর রাউন্ডিং নিয়ম</label>
            <select
              value={marksRounding}
              onChange={(e: any) => setMarksRounding(e.target.value)}
              className={`${erpSelect} w-full`}
            >
              <option value="half_up">পূর্ণসংখ্যা (Half-Up)</option>
              <option value="ceil">পূর্ণসংখ্যা (Ceil)</option>
              <option value="floor">পূর্ণসংখ্যা (Floor)</option>
              <option value="none">দশমিক অপরিবর্তিত</option>
            </select>
          </div>
          <div>
            <label className={erpLabel}>মেধাক্রম টাই-ব্রেকার</label>
            <select
              value={tieBreaker}
              onChange={(e: any) => setTieBreaker(e.target.value)}
              className={`${erpSelect} w-full`}
            >
              <option value="gpa_then_marks_then_roll">GPA → মোট নম্বর → রোল</option>
              <option value="marks_then_gpa_then_roll">মোট নম্বর → GPA → রোল</option>
              <option value="dense_rank_gpa_marks">সমান স্কোরে অভিন্ন পজিশন</option>
            </select>
          </div>

          <div>
            <label className={erpLabel}>ঐচ্ছিক বিষয় নিয়ম</label>
            <select
              value={optionalRule}
              onChange={(e: any) => setOptionalRule(e.target.value)}
              className={`${erpSelect} w-full`}
            >
              <option value="bise_bonus_above_2">BISE বোনাস (&gt; থ্রেশহোল্ড)</option>
              <option value="exclude_from_gpa">GPA গণনা থেকে বাদ</option>
              <option value="include_as_regular">নিয়মিত বিষয় হিসেবে গণনা</option>
            </select>
          </div>
          <div>
            <label className={erpLabel}>ঐচ্ছিক বোনাস থ্রেশহোল্ড</label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={5}
              value={optionalThreshold}
              onChange={(e) => setOptionalThreshold(e.target.value)}
              className={`${erpInput} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col justify-end gap-1.5 text-[#172033]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="accent-[#15803D]"
              />
              <span>ডিফল্ট স্কেল</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requireComponentPass}
                onChange={(e) => setRequireComponentPass(e.target.checked)}
                className="accent-[#15803D]"
              />
              <span>অংশভিত্তিক পাস বাধ্যতামূলক</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={failOnCompulsory}
                onChange={(e) => setFailOnCompulsory(e.target.checked)}
                className="accent-[#15803D]"
              />
              <span>আবশ্যিক বিষয়ে অকৃতকার্য = ফেল</span>
            </label>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#172033]">গ্রেড ও পয়েন্ট স্তর (Grade Rules)</span>
            <button
              type="button"
              onClick={() =>
                setRules((prev) => [
                  ...prev,
                  {
                    grade_letter: 'N',
                    min_percentage: 0,
                    max_percentage: 0,
                    grade_point: 0,
                    remarks: '',
                    is_passing: true,
                  },
                ])
              }
              className={erpBtnSecondary}
            >
              <Plus className="w-3.5 h-3.5 text-[#15803D]" />
              <span>স্তর যোগ</span>
            </button>
          </div>
          <div className={erpTableWrap}>
            <table className={erpTable}>
              <thead className={erpThead}>
                <tr>
                  <th className={erpTh}>গ্রেড</th>
                  <th className={erpTh}>সর্বনিম্ন %</th>
                  <th className={erpTh}>সর্বোচ্চ %</th>
                  <th className={erpTh}>পয়েন্ট</th>
                  <th className={erpTh}>পাস?</th>
                  <th className={erpTh}>মন্তব্য</th>
                  <th className={`${erpTh} text-right`}>মুছুন</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r, idx) => (
                  <tr key={idx} className={erpTr}>
                    <td className={erpTd}>
                      <input
                        type="text"
                        value={r.grade_letter}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, grade_letter: e.target.value } : x))
                          )
                        }
                        className={`${erpInput} w-14 min-h-[34px] py-1 font-bold`}
                      />
                    </td>
                    <td className={erpTd}>
                      <input
                        type="number"
                        value={r.min_percentage}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, min_percentage: Number(e.target.value) } : x
                            )
                          )
                        }
                        className={`${erpInput} w-16 min-h-[34px] py-1 font-mono tabular-nums`}
                      />
                    </td>
                    <td className={erpTd}>
                      <input
                        type="number"
                        value={r.max_percentage}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, max_percentage: Number(e.target.value) } : x
                            )
                          )
                        }
                        className={`${erpInput} w-16 min-h-[34px] py-1 font-mono tabular-nums`}
                      />
                    </td>
                    <td className={erpTd}>
                      <input
                        type="number"
                        step="0.01"
                        value={r.grade_point}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, grade_point: Number(e.target.value) } : x
                            )
                          )
                        }
                        className={`${erpInput} w-16 min-h-[34px] py-1 font-mono tabular-nums`}
                      />
                    </td>
                    <td className={erpTd}>
                      <input
                        type="checkbox"
                        checked={r.is_passing}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, is_passing: e.target.checked } : x
                            )
                          )
                        }
                        className="accent-[#15803D]"
                      />
                    </td>
                    <td className={erpTd}>
                      <input
                        type="text"
                        value={r.remarks}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, remarks: e.target.value } : x))
                          )
                        }
                        className={`${erpInput} min-w-[120px] min-h-[34px] py-1`}
                      />
                    </td>
                    <td className={`${erpTd} text-right`}>
                      <button
                        type="button"
                        disabled={rules.length <= 2}
                        onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                        className={`${erpBtnDanger} min-h-[32px] px-2 py-1`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </div>
  );
}
