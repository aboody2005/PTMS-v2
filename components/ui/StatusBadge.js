'use client';

const VARIANTS = {
  success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  warning: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/20',
  error: 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/20',
  indigo: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
  blue: 'bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/20',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border)]',
};

const DOT_COLORS = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
  indigo: 'bg-indigo-500',
  blue: 'bg-blue-500',
  neutral: 'bg-slate-400',
};

export default function StatusBadge({ children, variant = 'neutral', dot = false, icon: Icon, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        VARIANTS[variant] || VARIANTS.neutral
      } ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_COLORS[variant] || DOT_COLORS.neutral}`} />}
      {Icon && <Icon className="h-3 w-3 shrink-0" strokeWidth={2.2} />}
      <span>{children}</span>
    </span>
  );
}
