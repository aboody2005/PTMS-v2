'use client';
import { SearchX } from 'lucide-react';

export default function EmptyState({ icon: Icon = SearchX, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-12 px-6 ${className}`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-muted)] mb-3.5">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      {title && <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>}
      {description && <p className="mt-1 text-xs text-[var(--text-muted)] max-w-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
