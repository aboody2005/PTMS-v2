'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
};

export default function Modal({
  open = true,
  onClose,
  title,
  subtitle,
  icon: Icon,
  iconTone = 'indigo',
  headerExtra,
  children,
  footer,
  size = 'md',
  zIndex = 1000,
  closeOnBackdrop = true,
}) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toneClasses = {
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm animate-fade"
      style={{ zIndex }}
      onClick={() => closeOnBackdrop && onClose?.()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${SIZES[size] || SIZES.md} max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden animate-slide`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-light)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${toneClasses[iconTone] || toneClasses.indigo}`}>
                <Icon className="h-4.5 w-4.5" strokeWidth={2} />
              </div>
            )}
            <div className="min-w-0">
              <h4 className="text-base font-bold text-[var(--text-primary)] truncate">{title}</h4>
              {subtitle && <div className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</div>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerExtra}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t border-[var(--border-light)] bg-[var(--bg-subtle)] flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
