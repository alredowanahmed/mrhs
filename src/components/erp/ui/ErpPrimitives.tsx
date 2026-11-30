'use client';

import React from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { erpCard } from './erp-styles';

export type ErpStatusTone = 'success' | 'warning' | 'error' | 'neutral' | 'brand';

export interface BarChartDatum {
  label: string;
  value: number;
  hint?: string;
}

const TONE_MAP: Record<ErpStatusTone, string> = {
  success: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
  brand: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  warning: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  error: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  neutral: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
};

export function getSemanticTone(raw?: string | null): ErpStatusTone {
  const s = (raw || '').toLowerCase();
  if (
    [
      'active',
      'approved',
      'published',
      'paid',
      'verified_paid',
      'enrolled',
      'present',
      'pass',
      'completed',
      'issued',
      'verified',
    ].includes(s)
  ) {
    return 'success';
  }
  if (
    [
      'pending',
      'submitted',
      'under_review',
      'submitted_for_approval',
      'reviewed',
      'payment_pending',
      'partial',
      'pending_verification',
      'late',
      'draft',
      'marks_entry',
      'scheduled',
      'upcoming',
      'reopened',
      'withheld',
      'retained',
      'promoted',
    ].includes(s)
  ) {
    return 'warning';
  }
  if (
    [
      'rejected',
      'failed',
      'absent',
      'fail',
      'cancelled',
      'refunded',
      'revoked',
      'withdrawn',
      'suspended',
      'transferred',
      'inactive',
    ].includes(s)
  ) {
    return 'error';
  }
  return 'neutral';
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
      <div className="min-w-0">
        <h1 className="text-lg sm:text-xl font-bold text-[#172033] tracking-tight leading-snug">
          {title}
        </h1>
        {description && (
          <p className="text-xs sm:text-[13px] text-[#64748B] mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  href,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'default' | 'slate' | 'green' | 'warning' | 'amber' | 'error' | 'red';
  href?: string;
}) {
  const iconClass =
    tone === 'green'
      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
      : tone === 'warning' || tone === 'amber'
      ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
      : tone === 'error' || tone === 'red'
      ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]';

  const body = (
    <>
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#64748B] truncate">{label}</div>
        <div className="text-xl sm:text-2xl font-bold text-[#172033] font-mono tabular-nums mt-1.5 leading-none">
          {value}
        </div>
        {sublabel && (
          <div className="text-[11px] text-[#64748B] mt-2 truncate">{sublabel}</div>
        )}
      </div>
      {Icon && (
        <div
          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${iconClass}`}
        >
          <Icon className="w-4 h-4" />
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`${erpCard} p-4 sm:p-5 flex items-start justify-between gap-3 hover:border-[#15803D]/40 transition-colors`}
      >
        {body}
      </Link>
    );
  }

  return (
    <div className={`${erpCard} p-4 sm:p-5 flex items-start justify-between gap-3`}>
      {body}
    </div>
  );
}

export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: ErpStatusTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={`${erpCard} p-8 sm:p-10 text-center flex flex-col items-center justify-center`}>
      <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#64748B] mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-bold text-[#172033]">{title}</h3>
      {description && (
        <p className="text-xs text-[#64748B] mt-1 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className={`${erpCard} overflow-hidden animate-pulse`}>
      <div className="h-10 bg-[#F8FAFC] border-b border-[#E2E8F0]" />
      <div className="divide-y divide-[#E2E8F0]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div key={cIdx} className="h-3.5 bg-[#E2E8F0]/70 rounded" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`${erpCard} p-4 sm:p-5 space-y-4 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-[#172033]">{title}</h2>
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function SimpleBarChart({
  data,
  unit = '',
  valueSuffix,
  title,
  subtitle,
  barColor = '#15803D',
  emptyText = 'চার্ট দেখানোর জন্য পর্যাপ্ত তথ্য নেই।',
}: {
  data: BarChartDatum[];
  unit?: string;
  valueSuffix?: string;
  title?: string;
  subtitle?: string;
  barColor?: string;
  emptyText?: string;
}) {
  const suffix = valueSuffix ?? unit;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const content =
    data.length === 0 ? (
      <div className="text-xs text-[#64748B] py-4 text-center">{emptyText}</div>
    ) : (
      <div className="space-y-2.5">
        {data.map((item) => {
          const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#172033] truncate">{item.label}</span>
                <span className="font-mono font-semibold text-[#172033] tabular-nums shrink-0">
                  {item.value.toLocaleString('en-US')}
                  {suffix}
                  {item.hint ? ` · ${item.hint}` : ''}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );

  if (title) {
    return (
      <SectionCard title={title} subtitle={subtitle}>
        {content}
      </SectionCard>
    );
  }

  return content;
}
