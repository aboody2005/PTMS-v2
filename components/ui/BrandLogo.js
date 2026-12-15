'use client';

export default function BrandLogo({ size = 'md', showSubtitle = false, subtitle = 'Pharmacy Training', collapsed = false }) {
  const iconSizes = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-11 w-11 rounded-xl',
  };
  const svgSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none min-w-0">
      <div
        className={`${iconSizes[size] || iconSizes.md} shrink-0 bg-gradient-to-br from-indigo-600 to-blue-600 dark:from-indigo-500 dark:to-blue-500 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25 ring-1 ring-white/15`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={svgSizes[size] || svgSizes.md}
          aria-hidden="true"
        >
          <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 flex flex-col text-start">
          <span className="font-extrabold tracking-tight text-[var(--text-primary)] leading-none text-lg">
            PTMS
          </span>
          {showSubtitle && (
            <span className="text-[11px] font-medium text-[var(--text-muted)] truncate mt-0.5 leading-tight">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
