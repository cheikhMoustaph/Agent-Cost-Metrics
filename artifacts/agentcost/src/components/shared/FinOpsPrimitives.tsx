/**
 * Shared accessible FinOps UI primitives matching the CM. brand system.
 */
import React from 'react';
import { cn } from '@/lib/utils';

export function KpiCard({
  label,
  value,
  sublabel,
  accent,
  tone = 'default',
  testId,
}: {
  label: string;
  value: string;
  sublabel?: string;
  accent?: boolean;
  tone?: 'default' | 'green' | 'amber' | 'red' | 'blue';
  testId?: string;
}) {
  const toneClasses: Record<string, string> = {
    default: 'text-foreground',
    green: 'text-emerald-600 dark:text-emerald-400',
    amber: 'text-amber-600 dark:text-amber-400',
    red: 'text-rose-600 dark:text-rose-400',
    blue: 'text-[#155DFB] dark:text-[#60A5FA]',
  };

  return (
    <div
      className={cn(
        'rounded-xl border p-4 sm:p-5 transition-colors cm-card-print print-break-inside-avoid',
        accent
          ? 'bg-[#121929] text-white border-[#1E293B]'
          : 'bg-card border-border text-card-foreground'
      )}
    >
      <p
        className={cn(
          'text-[11px] font-semibold uppercase tracking-wider mb-1.5',
          accent ? 'text-slate-300' : 'text-muted-foreground'
        )}
      >
        {label}
      </p>
      <p
        dir="ltr"
        data-testid={testId}
        className={cn(
          'font-mono text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums leading-tight',
          accent ? 'text-white' : toneClasses[tone]
        )}
      >
        {value}
      </p>
      {sublabel && (
        <p
          className={cn(
            'text-xs mt-1.5 leading-snug',
            accent ? 'text-slate-400' : 'text-muted-foreground'
          )}
        >
          {sublabel}
        </p>
      )}
    </div>
  );
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  prefix,
  suffix,
  hint,
  testId,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  testId?: string;
}) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange(min);
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    let next = Math.max(min, parsed);
    if (max !== undefined) next = Math.min(max, next);
    onChange(next);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-foreground">
        {label}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute start-3 text-xs font-mono text-muted-foreground">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={handleChange}
          data-testid={testId}
          className={cn(
            'w-full h-9 rounded-lg border border-border bg-background text-sm font-mono tabular-nums text-foreground placeholder:text-muted-foreground focus:border-[#155DFB] focus:outline-none transition-colors',
            prefix ? 'ps-7' : 'ps-3',
            suffix ? 'pe-12' : 'pe-3'
          )}
        />
        {suffix && (
          <span className="pointer-events-none absolute end-3 text-[11px] font-mono text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="text-[11px] text-muted-foreground leading-snug">{hint}</p>}
    </div>
  );
}

export function PanelCard({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground cm-card-print',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-border/80">
        <div>
          <h3 className="text-sm sm:text-[15px] font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 no-print">{actions}</div>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatusBadge({
  status,
  labels,
}: {
  status: 'verified' | 'unverified' | 'enterprise';
  labels: { verified: string; unverified: string; enterprise: string };
}) {
  const styles = {
    verified:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    unverified:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    enterprise:
      'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap',
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  );
}
