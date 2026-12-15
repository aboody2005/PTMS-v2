'use client';
import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import BrandLogo from '@/components/ui/BrandLogo';
import { ArrowLeft, ArrowRight, Globe, Moon, Sun } from 'lucide-react';

export default function AuthShell({ title, subtitle, wide = false, children }) {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLanguage, t } = useTranslation();
  const isRtl = locale === 'ar';

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[var(--bg-primary)] flex flex-col justify-between px-4 py-6 sm:px-6">
      {/* Subtle Architectural Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 auth-backdrop opacity-60 dark:opacity-100"
        aria-hidden="true"
      />

      {/* Top Utility Bar */}
      <div className="relative z-10 mx-auto w-full max-w-5xl flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]/90 backdrop-blur-sm px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors shadow-[var(--shadow-xs)]"
        >
          {isRtl ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
          <span>{isRtl ? 'الرئيسية' : 'Home'}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)]/90 backdrop-blur-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors shadow-[var(--shadow-xs)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]/90 backdrop-blur-sm px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors shadow-[var(--shadow-xs)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
          </button>
        </div>
      </div>

      {/* Centered Card */}
      <div className="relative z-10 my-6 flex w-full items-center justify-center">
        <div
          className={`w-full ${wide ? 'max-w-[680px]' : 'max-w-[440px]'
            } rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 sm:p-9 shadow-[var(--shadow-lg)] animate-slide`}
        >
          <div className="text-center mb-7">
            <Link href="/" className="inline-flex justify-center mb-5">
              <BrandLogo
                size="lg"
                showSubtitle
                subtitle={isRtl ? 'جامعة الحدباء' : "Al-Hadba'a University"}
              />
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">{title}</h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          {children}
        </div>
      </div>

      {/* Footer Note */}
      <p className="relative z-10 text-center text-xs text-[var(--text-muted)]">
        © {new Date().getFullYear()} {t('brandDesc')}
      </p>
    </div>
  );
}
