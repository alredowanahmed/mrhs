'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { erpCard } from './erp-styles';

export type ErpStatusTone = 'success' | 'warning' | 'error' | 'neutral' | 'brand';

export interface BarChartDatum {
  label: string;
  value: number;
  hint?: string;
}

export interface FilterTabOption {
  value: string;
  label: string;
  count?: number;
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const TONE_MAP: Record<ErpStatusTone, string> = {
  success: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  brand: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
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
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-4 border-b border-[#E2E8F0]">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-[#172033] tracking-tight leading-snug">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] sm:text-sm text-[#475569] mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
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
  actionLabel,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'default' | 'slate' | 'green' | 'warning' | 'amber' | 'error' | 'red';
  href?: string;
  actionLabel?: string;
}) {
  const iconClass =
    tone === 'green'
      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
      : tone === 'warning' || tone === 'amber'
      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
      : tone === 'error' || tone === 'red'
      ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]';

  const body = (
    <>
      <div className="min-w-0 flex-1">
        <div className="text-xs sm:text-[13px] font-medium text-[#475569] truncate">
          {label}
        </div>
        <div className="text-2xl sm:text-[26px] font-bold text-[#172033] font-mono tabular-nums mt-1.5 leading-none">
          {value}
        </div>
        {sublabel && (
          <div className="text-xs text-[#64748B] mt-2 leading-snug truncate">
            {sublabel}
            {actionLabel ? (
              <span className="ml-1.5 font-semibold text-[#15803D]">· {actionLabel}</span>
            ) : null}
          </div>
        )}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconClass}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`${erpCard} p-4 sm:p-5 flex items-start justify-between gap-3 hover:border-[#15803D]/50 hover:shadow-sm transition-all`}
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
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {children}
    </span>
  );
}

export function ErpFilterTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: FilterTabOption[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              active
                ? 'bg-[#15803D] text-white border-[#15803D]'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#172033]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`font-mono text-xs tabular-nums ${
                  active ? 'text-white/90' : 'text-[#64748B]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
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
      <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#64748B] mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-[#172033]">{title}</h3>
      {description && (
        <p className="text-xs sm:text-[13px] text-[#64748B] mt-1.5 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className={`${erpCard} overflow-hidden animate-pulse`}>
      <div className="h-11 bg-[#F8FAFC] border-b border-[#E2E8F0]" />
      <div className="divide-y divide-[#E2E8F0]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="px-4 py-3.5 grid gap-3"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div key={cIdx} className="h-4 bg-[#E2E8F0]/70 rounded" />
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
          {subtitle && (
            <p className="text-xs sm:text-[13px] text-[#64748B] mt-0.5">{subtitle}</p>
          )}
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
      <div className="text-xs sm:text-[13px] text-[#64748B] py-6 text-center">{emptyText}</div>
    ) : (
      <div className="space-y-3">
        {data.map((item) => {
          const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                <span className="font-medium text-[#172033] truncate">{item.label}</span>
                <span className="font-mono font-semibold text-[#172033] tabular-nums shrink-0">
                  {item.value.toLocaleString('en-US')}
                  {suffix}
                  {item.hint ? ` · ${item.hint}` : ''}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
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

export function ErpTrendChart({
  data,
  title,
  subtitle,
  valuePrefix = '',
  valueSuffix = '',
  strokeColor = '#15803D',
  emptyText = 'পর্যাপ্ত তথ্য এখনো যুক্ত হয়নি।',
  actions,
}: {
  data: BarChartDatum[];
  title: string;
  subtitle?: string;
  valuePrefix?: string;
  valueSuffix?: string;
  strokeColor?: string;
  emptyText?: string;
  actions?: React.ReactNode;
}) {
  const gradId = useId();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <SectionCard title={title} subtitle={subtitle} actions={actions}>
        <div className="py-8 text-center text-xs sm:text-[13px] text-[#64748B]">{emptyText}</div>
      </SectionCard>
    );
  }

  const width = 560;
  const height = 190;
  const padL = 16;
  const padR = 16;
  const padT = 24;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? padL + innerW / 2 : padL + (idx / (data.length - 1)) * innerW;
    const y = padT + innerH - (d.value / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const focusedIdx = activeIdx !== null && points[activeIdx] ? activeIdx : points.length - 1;
  const focusedPoint = points[focusedIdx];

  return (
    <SectionCard title={title} subtitle={subtitle} actions={actions}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
        <div className="text-xs sm:text-[13px] text-[#64748B]">
          নির্বাচিত: <span className="font-semibold text-[#172033]">{focusedPoint.label}</span>
        </div>
        <div className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#15803D]">
          {valuePrefix}
          {focusedPoint.value.toLocaleString('en-US')}
          {valueSuffix}
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={title}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const yPos = padT + ratio * innerH;
            return (
              <line
                key={ratio}
                x1={padL}
                y1={yPos}
                x2={width - padR}
                y2={yPos}
                stroke="#E2E8F0"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {points.length > 1 && <path d={areaPath} fill={`url(#${gradId})`} />}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt, idx) => {
            const isSelected = idx === focusedIdx;
            return (
              <g key={`${pt.label}-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5 : 3.5}
                  fill={isSelected ? strokeColor : '#FFFFFF'}
                  stroke={strokeColor}
                  strokeWidth="2"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                />
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[#64748B] text-[10px] font-medium"
                >
                  {pt.label.length > 10 ? `${pt.label.slice(0, 9)}…` : pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </SectionCard>
  );
}

export function ErpDonutChart({
  title,
  subtitle,
  centerValue,
  centerLabel,
  segments,
  actions,
}: {
  title: string;
  subtitle?: string;
  centerValue: string;
  centerLabel: string;
  segments: DonutSegment[];
  actions?: React.ReactNode;
}) {
  const total = Math.max(
    1,
    segments.reduce((sum, s) => sum + Math.max(0, s.value), 0)
  );
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const renderedSegments = segments.reduce<
    Array<DonutSegment & { dash: number; offset: number }>
  >((acc, seg) => {
    const val = Math.max(0, seg.value);
    const dash = (val / total) * circumference;
    const prevUsed = acc.reduce((sum, item) => sum + item.dash, 0);
    acc.push({ ...seg, dash, offset: -prevUsed });
    return acc;
  }, []);

  return (
    <SectionCard title={title} subtitle={subtitle} actions={actions}>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth="12"
            />
            {renderedSegments.map((seg) => (
              <circle
                key={seg.label}
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-lg font-bold font-mono tabular-nums text-[#172033]">
              {centerValue}
            </span>
            <span className="text-[11px] font-medium text-[#64748B]">{centerLabel}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {segments.map((seg) => {
            const pct = Math.round((Math.max(0, seg.value) / total) * 100);
            return (
              <div
                key={seg.label}
                className="flex items-center justify-between gap-3 text-xs sm:text-[13px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-[#172033] font-medium truncate">{seg.label}</span>
                </div>
                <span className="font-mono font-semibold text-[#172033] tabular-nums shrink-0">
                  {seg.value.toLocaleString('en-US')}{' '}
                  <span className="text-[#64748B] font-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </SectionCard>
  );
}
