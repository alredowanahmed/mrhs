'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Check, Copy, KeyRound, Plus, RefreshCw, ShieldCheck, UserCheck, X } from 'lucide-react';
import { getAuthHeaders, PORTAL_ROLE_LABELS, type PortalRole } from '@/lib/supabase/auth';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpInput,
  erpLabel,
  erpModalOverlay,
  erpModalPanel,
  erpSelect,
  erpSubCard,
  erpTable,
  erpTableWrap,
  erpTd,
  erpTh,
  erpThead,
  erpTr,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatCard, StatusBadge, TableSkeleton } from '../ui/ErpPrimitives';

interface ProvisionedRoleRow {
  id: string;
  user_id: string;
  role: PortalRole;
  created_at?: string;
  profile?: {
    id: string;
    full_name?: string | null;
    designation?: string | null;
    phone?: string | null;
  } | null;
}

export function AdminUsersManagementView() {
  const { showToast, cmsSession } = useAdminPortal();
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<ProvisionedRoleRow[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serviceUnavailableMsg, setServiceUnavailableMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'teacher' as PortalRole,
  });
  const [createdSlip, setCreatedSlip] = useState<{
    fullName: string;
    email: string;
    password: string;
    role: PortalRole;
  } | null>(null);
  const [copiedSlip, setCopiedSlip] = useState(false);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(10);
    if (typeof window !== 'undefined' && window.crypto) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    const pwd = Array.from(arr, (b) => chars[b % chars.length]).join('') + '@1';
    setForm((p) => ({ ...p, password: pwd }));
  };

  const handleCopySlip = () => {
    if (!createdSlip) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const slipText = [
      'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় — পোর্টাল লগইন তথ্য',
      `নাম: ${createdSlip.fullName}`,
      `লগইন লিংক: ${origin}/portal/login`,
      `ইমেইল: ${createdSlip.email}`,
      `অস্থায়ী পাসওয়ার্ড: ${createdSlip.password}`,
      '(প্রথম লগইনের পর প্রোফাইল থেকে নিজের নতুন পাসওয়ার্ড সেট করুন।)',
    ].join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(slipText).then(() => {
        setCopiedSlip(true);
        showToast('লগইন তথ্য কপি হয়েছে — এখন WhatsApp বা SMS-এ পাঠিয়ে দিন।');
        setTimeout(() => setCopiedSlip(false), 2500);
      });
    }
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/users', { headers });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load portal users');
      setRoles(Array.isArray(json.roles) ? json.roles : []);
    } catch (err: any) {
      showToast('ইউজার তালিকা আনতে সমস্যা হয়েছে: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/erp/users', { headers });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load portal users');
        if (active) setRoles(Array.isArray(json.roles) ? json.roles : []);
      } catch (err: any) {
        if (active) showToast('ইউজার তালিকা আনতে সমস্যা হয়েছে: ' + (err?.message || ''));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleProvisionUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setServiceUnavailableMsg(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/erp/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          phone: form.phone || undefined,
          role: form.role,
        }),
      });
      const json = await res.json();
      if (res.status === 503) {
        setServiceUnavailableMsg(
          json.error || 'সার্ভারে SUPABASE_SERVICE_ROLE_KEY সেট না থাকায় নতুন পোর্টাল অ্যাকাউন্ট তৈরি করা যায়নি।'
        );
        return;
      }
      if (!res.ok) throw new Error(json.error || 'Account provisioning failed');

      showToast(`নতুন ${form.role} অ্যাকাউন্ট (${json.email}) তৈরি হয়েছে`);
      setCreatedSlip({
        fullName: form.fullName,
        email: json.email || form.email,
        password: form.password,
        role: form.role,
      });
      setCopiedSlip(false);
      setIsModalOpen(false);
      setForm({ fullName: '', email: '', password: '', phone: '', role: 'teacher' });
      await loadUsers();
    } catch (err: any) {
      showToast('ত্রুটি: ' + (err?.message || 'অ্যাকাউন্ট তৈরি করা যায়নি'));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRoles = roleFilter === 'all' ? roles : roles.filter((r) => r.role === roleFilter);
  const adminCount = roles.filter((r) => ['super_admin', 'admin', 'supervisor', 'editor'].includes(r.role)).length;
  const teacherCount = roles.filter((r) => r.role === 'teacher').length;
  const familyCount = roles.filter((r) => r.role === 'student' || r.role === 'guardian').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="ব্যবহারকারী ও রোল ব্যবস্থাপনা (RBAC)"
        description="পোর্টাল ব্যবহারকারীদের অনুমোদিত ভূমিকা (Super Admin, Admin, Teacher, Student, Guardian) পরিচালনা করুন।"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={loadUsers} className={erpBtnSecondary}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>রিফ্রেশ</span>
            </button>
            <button type="button" onClick={() => setIsModalOpen(true)} className={erpBtnPrimary}>
              <Plus className="w-4 h-4" />
              <span>নতুন অ্যাকাউন্ট তৈরি</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="প্রশাসনিক অ্যাকাউন্ট" value={adminCount} icon={ShieldCheck} tone="green" />
        <StatCard label="শিক্ষক অ্যাকাউন্ট" value={teacherCount} icon={UserCheck} />
        <StatCard label="শিক্ষার্থী ও অভিভাবক" value={familyCount} icon={KeyRound} />
      </div>

      {createdSlip && (
        <div className={`${erpCard} p-4 sm:p-5 bg-[#F0FDF4] border-[#BBF7D0] space-y-3`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#15803D]">
                অ্যাকাউন্ট তৈরি সফল — এখনই লগইন তথ্য কপি করে পাঠান
              </div>
              <p className="text-[11px] text-[#166534] mt-0.5">
                নিরাপত্তার কারণে এই পাসওয়ার্ড ডাটাবেজে বা তালিকায় আবার দেখানো হবে না।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedSlip(null)}
              className="text-[#166534] hover:text-[#14532D] p-1"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono bg-white border border-[#BBF7D0] rounded-xl p-3">
            <div className="truncate">
              <span className="text-[#64748B] font-sans block text-[10px]">নাম</span>
              <span className="font-sans font-semibold text-[#172033]">{createdSlip.fullName}</span>
            </div>
            <div className="truncate">
              <span className="text-[#64748B] font-sans block text-[10px]">ইমেইল</span>
              <span className="text-[#172033]">{createdSlip.email}</span>
            </div>
            <div className="truncate">
              <span className="text-[#64748B] font-sans block text-[10px]">অস্থায়ী পাসওয়ার্ড</span>
              <span className="font-bold text-[#15803D]">{createdSlip.password}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleCopySlip} className={erpBtnPrimary}>
              {copiedSlip ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSlip ? 'কপি হয়েছে' : 'লগইন তথ্য কপি করুন (WhatsApp/SMS)'}</span>
            </button>
          </div>
        </div>
      )}

      <div className={`${erpCard} p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="text-xs text-[#64748B]">
          মোট তালিকাভুক্ত রোল অ্যাসাইনমেন্ট: <span className="font-mono font-bold text-[#172033] tabular-nums">{filteredRoles.length}</span>
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={erpSelect}>
          <option value="all">সকল রোল</option>
          <option value="super_admin">Super Admin</option>
          <option value="admin">Admin</option>
          <option value="supervisor">Supervisor</option>
          <option value="editor">Editor</option>
          <option value="teacher">Teacher</option>
          <option value="student">Student</option>
          <option value="guardian">Guardian</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : filteredRoles.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="কোনো পোর্টাল ব্যবহারকারী পাওয়া যায়নি" />
      ) : (
        <div className={erpTableWrap}>
          <table className={erpTable}>
            <thead className={erpThead}>
              <tr>
                <th className={erpTh}>নাম</th>
                <th className={erpTh}>রোল (Role)</th>
                <th className={erpTh}>ফোন</th>
                <th className={erpTh}>User ID</th>
                <th className={erpTh}>তারিখ</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoles.map((row) => (
                <tr key={row.id || `${row.user_id}-${row.role}`} className={erpTr}>
                  <td className={`${erpTd} font-semibold text-[#172033]`}>
                    {row.profile?.full_name || '—'}
                  </td>
                  <td className={erpTd}>
                    <StatusBadge tone={row.role === 'super_admin' || row.role === 'admin' ? 'brand' : 'neutral'}>
                      {PORTAL_ROLE_LABELS[row.role] || row.role}
                    </StatusBadge>
                  </td>
                  <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                    {row.profile?.phone || '—'}
                  </td>
                  <td className={`${erpTd} font-mono text-[11px] text-[#64748B]`}>
                    {row.user_id}
                  </td>
                  <td className={`${erpTd} font-mono tabular-nums text-[#64748B]`}>
                    {row.created_at ? new Date(row.created_at).toLocaleDateString('bn-BD') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div className={erpModalOverlay}>
          <div className={`${erpModalPanel} max-w-md p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#172033] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#15803D]" />
                <span>নতুন পোর্টাল অ্যাকাউন্ট তৈরি</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {serviceUnavailableMsg && (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#D97706]">
                {serviceUnavailableMsg}
              </div>
            )}

            <form onSubmit={handleProvisionUser} className="space-y-3.5 text-xs">
              <div>
                <label className={erpLabel}>পূর্ণ নাম *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div>
                <label className={erpLabel}>ইমেইল *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={erpInput}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold text-[#334155]">পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *</label>
                    <button
                      type="button"
                      onClick={generateTempPassword}
                      className="text-[11px] font-semibold text-[#15803D] hover:underline cursor-pointer"
                    >
                      অটো-তৈরি
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`${erpInput} font-mono`}
                    placeholder="অটো-তৈরি বা লিখুন"
                  />
                </div>
                <div>
                  <label className={erpLabel}>ফোন নম্বর</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={`${erpInput} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={erpLabel}>রোল নির্বাচন *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as PortalRole })}
                  className={`w-full ${erpSelect}`}
                >
                  <option value="teacher">শিক্ষক (Teacher)</option>
                  <option value="student">শিক্ষার্থী (Student)</option>
                  <option value="guardian">অভিভাবক (Guardian)</option>
                  <option value="admin">Admin</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="editor">Editor</option>
                  {cmsSession?.role === 'super_admin' && <option value="super_admin">Super Admin</option>}
                </select>
              </div>
              <div className={`${erpSubCard} p-3 text-[11px] text-[#64748B]`}>
                শিক্ষক বা শিক্ষার্থীর প্রোফাইলের সাথে সরাসরি লিংক করতে চাইলে যথাক্রমে &ldquo;শিক্ষক ও বণ্টন&rdquo; বা &ldquo;শিক্ষার্থী তালিকা&rdquo; থেকেও অ্যাকাউন্ট তৈরি করা যাবে।
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
                <button type="button" onClick={() => setIsModalOpen(false)} className={erpBtnSecondary}>বাতিল</button>
                <button type="submit" disabled={submitting} className={erpBtnPrimary}>
                  {submitting ? 'তৈরি হচ্ছে...' : 'অ্যাকাউন্ট তৈরি করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
