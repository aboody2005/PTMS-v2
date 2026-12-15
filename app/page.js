'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import BrandLogo from '@/components/ui/BrandLogo';
import {
  Globe,
  Sun,
  Moon,
  Menu,
  X,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  UserCheck,
  MapPin,
  BarChart3,
  BellRing,
  ShieldCheck,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLanguage, t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isRtl = locale === 'ar';

  // Typewriter effect for Developer Card
  const roles = ['Representative of Students', 'Full Stack Developer', 'Designer'];
  const [roleIndex, setRoleIndex] = useState(0);
  const [currentRoleText, setCurrentRoleText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer;
    const activeRole = roles[roleIndex];
    if (isDeleting) {
      timer = setTimeout(() => {
        setCurrentRoleText((prev) => prev.slice(0, -1));
      }, 50);
    } else {
      timer = setTimeout(() => {
        setCurrentRoleText(activeRole.slice(0, currentRoleText.length + 1));
      }, 100);
    }

    if (!isDeleting && currentRoleText === activeRole) {
      timer = setTimeout(() => setIsDeleting(true), 1500);
    } else if (isDeleting && currentRoleText === '') {
      timer = setTimeout(() => {
        setIsDeleting(false);
        setRoleIndex((prev) => (prev + 1) % roles.length);
      }, 0);
    }
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRoleText, isDeleting, roleIndex]);

  // Redirect logged-in users to their dashboard.
  // The public landing page renders immediately and never waits for the auth
  // session to resolve — visitors see content right away.
  useEffect(() => {
    if (!loading && user) {
      router.replace(`/${user.role}/dashboard`);
    }
  }, [user, loading, router]);

  const features = [
    { icon: GraduationCap, tone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400', title: t('featureStudentProfile'), desc: t('featureStudentProfileDesc') },
    { icon: UserCheck, tone: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', title: t('featureSupervisor'), desc: t('featureSupervisorDesc') },
    { icon: MapPin, tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', title: t('featureGpsLocation'), desc: t('featureGpsLocationDesc') },
    { icon: BarChart3, tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', title: t('featureAdminPanel'), desc: t('featureAdminPanelDesc') },
    {
      icon: BellRing,
      tone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      title: isRtl ? 'إشعارات وتأكيدات فورية' : 'Real-Time Notifications',
      desc: isRtl
        ? 'إشعارات فورية للطلاب عند تعيين المشرف الأكاديمي أو توثيق الزيارة الميدانية للصيدلية.'
        : 'Instant alerts when supervisors are assigned or pharmacy field visits are confirmed.',
    },
    {
      icon: FileSpreadsheet,
      tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      title: isRtl ? 'تقارير وتدقيق البيانات' : 'Excel Reports & Audits',
      desc: isRtl
        ? 'تصدير تقارير منسقة بصيغة Excel وتدقيق إحداثيات GPS والبيانات الناقصة بسهولة.'
        : 'Export formatted Excel workbooks alongside built-in GPS and completeness audits.',
    },
  ];

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-[var(--border-light)] bg-[var(--bg-secondary)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <BrandLogo size="md" />
          </Link>

          <div className="hidden md:flex items-center gap-7">
            <a href="#about" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
              {t('navAbout')}
            </a>
            <a href="#features" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
              {t('navFeatures')}
            </a>
            <a href="#contact" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
              {t('navContact')}
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              title={locale === 'en' ? 'Translate to Arabic' : 'ترجمة إلى الإنجليزية'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            <div className="hidden md:flex items-center gap-2 ms-1">
              <Link href="/login" className="btn btn-secondary btn-sm">
                {t('navLogin')}
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                {t('navRegister')}
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation menu"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            >
              {menuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-4 space-y-3 animate-slide">
            <div className="flex flex-col gap-2">
              <a href="#about" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
                {t('navAbout')}
              </a>
              <a href="#features" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
                {t('navFeatures')}
              </a>
              <a href="#contact" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
                {t('navContact')}
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-light)]">
              <Link href="/login" onClick={() => setMenuOpen(false)} className="btn btn-secondary btn-sm w-full">
                {t('navLogin')}
              </Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} className="btn btn-primary btn-sm w-full">
                {t('navRegister')}
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 sm:py-28 lg:py-32 px-4 sm:px-6">
        <div
          className="pointer-events-none absolute inset-0 hero-backdrop"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isRtl ? 'جامعة الحدباء — كلية الصيدلة' : "Al-Hadba'a University — College of Pharmacy"}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.15]">
            {isRtl ? (
              <>
                {t('brandDesc')}
                <span className="block mt-2 bg-gradient-to-r from-indigo-600 to-blue-500 dark:from-indigo-400 dark:to-blue-400 bg-clip-text text-transparent">
                  {t('brandName')}
                </span>
              </>
            ) : (
              <>
                Pharmacy Training{' '}
                <span className="block mt-1 bg-gradient-to-r from-indigo-600 to-blue-500 dark:from-indigo-400 dark:to-blue-400 bg-clip-text text-transparent">
                  Management System
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            {t('heroSubtitle')}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link href="/register" className="btn btn-primary btn-lg">
              <span>{t('getStarted')}</span>
              <ArrowIcon className="h-4.5 w-4.5" />
            </Link>
            <Link href="/login" className="btn btn-secondary btn-lg">
              {t('navLogin')}
            </Link>
          </div>

          {/* Portals Highlights Strip */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-3 text-start max-w-3xl mx-auto">
            {[
              {
                icon: GraduationCap,
                tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
                title: isRtl ? 'بوابة الطالب' : 'Student Portal',
                sub: isRtl ? 'تسجيل الصيدلية، الجدول، وموقع GPS' : 'Pharmacy setup, schedule & GPS pin',
              },
              {
                icon: UserCheck,
                tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
                title: isRtl ? 'بوابة المشرف' : 'Supervisor Portal',
                sub: isRtl ? 'متابعة الطلاب وتوثيق الزيارات' : 'Field visits, maps & Excel reports',
              },
              {
                icon: ShieldCheck,
                tone: 'text-blue-600 dark:text-blue-400 bg-blue-500/10',
                title: isRtl ? 'لوحة الإدارة' : 'Admin Console',
                sub: isRtl ? 'التوزيع الذكي والتدقيق الشامل' : 'Distribution, roster & GPS audits',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]/90 backdrop-blur-sm px-4 py-3.5 shadow-[var(--shadow-xs)]"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                  <item.icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">{item.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 sm:py-20 px-4 sm:px-6 border-t border-[var(--border-light)]">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-7 sm:p-10 shadow-[var(--shadow-sm)] text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 mb-4">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t('navAbout')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">{t('aboutTitle')}</h2>
            <p className="mt-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {t('aboutText1')}
            </p>
            <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {t('aboutText2')}
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 bg-[var(--bg-secondary)] border-y border-[var(--border-light)]">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">{t('featureTitle')}</h2>
            <p className="mt-2.5 text-sm sm:text-base text-[var(--text-muted)]">{t('heroSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, tone, title, desc }, idx) => (
              <div
                key={idx}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-xs)] hover:border-indigo-500/40 hover:shadow-[var(--shadow)] transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone} mb-4`}>
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] mb-2">{title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact / Developer Card */}
      <section id="contact" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">{t('contactTitle')}</h2>
          <p className="mt-2.5 text-sm sm:text-base text-[var(--text-muted)]">{t('contactSubtitle')}</p>

          <div className="mt-9 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-8 shadow-[var(--shadow)] transition-all hover:border-indigo-500/40 max-w-sm mx-auto">
            <div className="mx-auto h-24 w-24 rounded-full overflow-hidden border-2 border-indigo-500/30 ring-4 ring-indigo-500/10 mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/developer-avatar.png" alt="Abdulrahman Abdulsattar" className="h-full w-full object-cover" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Abdulrahman Abdulsattar</h3>
            <div className="mt-1.5 min-h-[24px] flex items-center justify-center gap-0.5 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              <span>{currentRoleText}</span>
              <span className="animate-pulse">|</span>
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              <a
                href="https://t.me/aboody_dev"
                target="_blank"
                rel="noopener noreferrer"
                title="Telegram"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-dim)] transition-colors"
              >
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.11.02-1.93 1.23-5.46 3.62-.51.35-.98.53-1.39.51-.46-.01-1.35-.26-2.01-.48-.81-.27-1.46-.42-1.4-.88.03-.24.37-.49 1.02-.75 3.99-1.74 6.66-2.88 7.99-3.44 3.81-1.59 4.6-1.87 5.12-1.88.11 0 .37.03.54.17.14.12.18.28.2.45-.02.07-.02.2-.04.28z" />
                </svg>
              </a>
              <a
                href="https://instagram.com/1_xf3"
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-dim)] transition-colors"
              >
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-light)] bg-[var(--bg-secondary)] py-8 px-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start">
          <BrandLogo size="sm" />
          <p className="text-xs text-[var(--text-muted)]">
            © {new Date().getFullYear()} {t('brandDesc')}. {t('allRightsReserved')}
          </p>
          <div className="flex items-center gap-5 text-sm font-semibold text-[var(--text-secondary)]">
            <Link href="/login" className="hover:text-[var(--accent)] transition-colors">{t('navLogin')}</Link>
            <Link href="/register" className="hover:text-[var(--accent)] transition-colors">{t('navRegister')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
