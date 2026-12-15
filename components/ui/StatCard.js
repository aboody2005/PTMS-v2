'use client';

const TONES = {
  indigo: {
    iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/15',
    valueText: 'text-[var(--text-primary)]',
    activeRing: 'ring-2 ring-indigo-500 border-indigo-500/60 bg-indigo-500/[0.04]',
  },
  blue: {
    iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/15',
    valueText: 'text-[var(--text-primary)]',
    activeRing: 'ring-2 ring-blue-500 border-blue-500/60 bg-blue-500/[0.04]',
  },
  emerald: {
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/15',
    valueText: 'text-emerald-600 dark:text-emerald-400',
    activeRing: 'ring-2 ring-emerald-500 border-emerald-500/60 bg-emerald-500/[0.04]',
  },
  amber: {
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/15',
    valueText: 'text-amber-600 dark:text-amber-400',
    activeRing: 'ring-2 ring-amber-500 border-amber-500/60 bg-amber-500/[0.04]',
  },
  rose: {
    iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/15',
    valueText: 'text-rose-600 dark:text-rose-400',
    activeRing: 'ring-2 ring-rose-500 border-rose-500/60 bg-rose-500/[0.04]',
  },
  slate: {
    iconBg: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-slate-500/15',
    valueText: 'text-[var(--text-secondary)]',
    activeRing: 'ring-2 ring-slate-400 border-slate-400/60 bg-slate-500/[0.04]',
  },
};

export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'indigo',
  active = false,
  onClick,
  valueClassName = '',
}) {
  const palette = TONES[tone] || TONES.indigo;
  const interactive = typeof onClick === 'function';

  const Tag = interactive ? 'button' : 'div';

  return (
    <Tag
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`group relative w-full text-start rounded-2xl border bg-[var(--bg-card)] p-4 sm:p-5 transition-all duration-200 flex items-center gap-4 shadow-[var(--shadow-xs)] ${
        active
          ? palette.activeRing
          : 'border-[var(--border)] hover:border-indigo-500/35 hover:shadow-[var(--shadow-sm)]'
      } ${interactive ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0' : ''}`}
    >
      {Icon && (
        <div
          className={`flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105 ${palette.iconBg}`}
        >
          <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" strokeWidth={2} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-[var(--text-muted)] truncate">{label}</p>
        <div
          className={`mt-1 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums truncate ${
            valueClassName || palette.valueText
          }`}
          title={typeof value === 'string' || typeof value === 'number' ? String(value) : undefined}
        >
          {value}
        </div>
        {subtext && (
          <p className="mt-0.5 text-[11px] font-medium text-[var(--text-muted)] truncate">{subtext}</p>
        )}
      </div>
    </Tag>
  );
}
