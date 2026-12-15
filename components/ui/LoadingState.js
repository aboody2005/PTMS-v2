'use client';

export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-11 w-11 border-[3.5px]',
  };
  return (
    <div
      className={`animate-spin rounded-full border-[var(--border)] border-t-[var(--accent)] ${sizes[size] || sizes.md} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

/**
 * Page-level loading placeholder. Renders a content skeleton (header, stat
 * cards, table) instead of a lone spinner, and fades in after a short delay so
 * fast responses never flash a loading state at all.
 */
export function PageLoader() {
  return (
    <div className="space-y-6 animate-fade-delayed" role="status" aria-label="Loading">
      <div className="flex items-center gap-3.5">
        <div className="skeleton h-11 w-11 rounded-xl shrink-0" />
        <div className="space-y-2">
          <div className="skeleton h-4 w-44" />
          <div className="skeleton h-3 w-64 max-w-[60vw]" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 flex items-center gap-3"
          >
            <div className="skeleton h-10 w-10 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-5 w-12" />
            </div>
          </div>
        ))}
      </div>

      <TableSkeleton rows={4} />
    </div>
  );
}

/**
 * Full app-shell placeholder (sidebar + topbar + content) shown while the
 * session is being restored, so the layout doesn't jump when it resolves.
 */
export function DashboardSkeleton() {
  return (
    <div className="min-h-screen w-full bg-[var(--bg-primary)] flex" role="status" aria-label="Loading">
      <aside className="hidden lg:flex w-[264px] shrink-0 flex-col gap-3 border-e border-[var(--border)] bg-[var(--bg-card)] p-4">
        <div className="flex items-center gap-3 pb-3">
          <div className="skeleton h-10 w-10 rounded-xl" />
          <div className="skeleton h-4 w-28" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-9 w-full rounded-lg" />
        ))}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-16 shrink-0 border-b border-[var(--border)] bg-[var(--bg-card)] px-4 sm:px-6 flex items-center justify-between">
          <div className="skeleton h-5 w-32" />
          <div className="flex items-center gap-2">
            <div className="skeleton h-9 w-9 rounded-lg" />
            <div className="skeleton h-9 w-9 rounded-lg" />
            <div className="skeleton h-9 w-9 rounded-full" />
          </div>
        </div>

        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="skeleton h-11 w-11 rounded-xl" />
            <div className="space-y-2">
              <div className="skeleton h-4 w-44" />
              <div className="skeleton h-3 w-60 max-w-[55vw]" />
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-[78px] rounded-2xl" />
            ))}
          </div>
          <TableSkeleton rows={4} />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
      <div className="h-11 bg-[var(--bg-subtle)] border-b border-[var(--border)] px-5 flex items-center gap-4">
        <div className="skeleton h-3 w-28" />
        <div className="skeleton h-3 w-36" />
        <div className="skeleton h-3 w-24 ms-auto" />
      </div>
      <div className="divide-y divide-[var(--border-light)]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-5 py-4 flex items-center gap-4">
            <div className="skeleton h-9 w-9 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3.5 w-44" />
              <div className="skeleton h-3 w-28" />
            </div>
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
