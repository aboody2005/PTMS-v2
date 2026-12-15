'use client';
import { useState, useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { api } from '@/utils/api';
import { format } from 'date-fns';
import { formatTimeOnly12h } from '@/utils/date';
import {
  Menu,
  Globe,
  Sun,
  Moon,
  Bell,
  BellOff,
  CheckCircle2,
  Info,
  AlertTriangle,
  XCircle,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCheck,
} from 'lucide-react';

export default function Topbar({ onMenuToggle, title, collapsed = false, onToggleCollapse }) {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLanguage, t } = useTranslation();
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const loadNotifs = async () => {
    try {
      const data = await api.notifications.list();
      setNotifs(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {}
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadNotifs();
    });
    // Poll only while the tab is visible, and refresh as soon as it becomes visible again
    const interval = setInterval(() => {
      if (!document.hidden) loadNotifs();
    }, 30000);
    const onVisible = () => {
      if (!document.hidden) loadNotifs();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async () => {
    await api.notifications.markAllRead();
    setUnread(0);
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const translateMessage = (msg) => {
    if (!msg) return msg;

    if (msg.startsWith('Your training site was visited and confirmed by ') || msg === 'Your training site was visited and confirmed.') {
      return locale === 'ar'
        ? 'تم زيارة موقع التدريب الخاص بك وتأكيده من قبل المشرف الأكاديمي.'
        : 'Your training site was visited and confirmed by the supervisor.';
    }

    if (locale !== 'ar') return msg;

    if (msg === 'A supervisor teacher has been assigned to your training profile.' || msg === 'A teacher has been assigned to your profile.') {
      return 'تم تعيين مشرف أكاديمي لملف التدريب الخاص بك.';
    }
    if (msg === 'Welcome to the Pharmacy Training Management System! Complete your profile to get started.') {
      return 'مرحباً بك في نظام إدارة التدريب الصيدلاني! أكمل ملفك الشخصي للبدء.';
    }
    return msg;
  };

  const getTypeVisual = (type) => {
    switch (type) {
      case 'success':
        return { Icon: CheckCircle2, cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' };
      case 'warning':
        return { Icon: AlertTriangle, cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400' };
      case 'error':
        return { Icon: XCircle, cls: 'bg-rose-500/12 text-rose-600 dark:text-rose-400' };
      default:
        return { Icon: Info, cls: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400' };
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[var(--bg-secondary)]/85 backdrop-blur-md border-b border-[var(--border-light)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Start: Menu / Collapse + Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Open menu"
          className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? (locale === 'ar' ? 'توسيع القائمة' : 'Expand sidebar') : (locale === 'ar' ? 'طي القائمة' : 'Collapse sidebar')}
            className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5 rtl:scale-x-[-1]" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5 rtl:scale-x-[-1]" />
            )}
          </button>
        )}

        <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
          {title}
        </h2>
      </div>

      {/* End: Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Language Toggle */}
        <button
          type="button"
          onClick={toggleLanguage}
          title={locale === 'en' ? 'Translate to Arabic' : 'ترجمة إلى الإنجليزية'}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-dim)] transition-all"
        >
          <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="hidden xs:inline sm:inline">{locale === 'en' ? 'العربية' : 'EN'}</span>
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? (locale === 'ar' ? 'الوضع النهاري' : 'Switch to light mode') : (locale === 'ar' ? 'الوضع الليلي' : 'Switch to dark mode')}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => {
              const nextOpen = !open;
              setOpen(nextOpen);
              if (nextOpen && unread > 0) markRead();
            }}
            aria-label={t('notificationsTitle')}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4.5 min-w-[18px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-[var(--bg-secondary)]">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute top-full mt-2 end-0 w-[min(calc(100vw-2rem),360px)] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden z-50 animate-slide">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-light)] bg-[var(--bg-subtle)]/60">
                <span className="text-sm font-bold text-[var(--text-primary)]">{t('notificationsTitle')}</span>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    {t('markAllRead')}
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-light)]">
                {notifs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                    <BellOff className="h-7 w-7 text-[var(--text-muted)] mb-2 opacity-60" />
                    <p className="text-sm text-[var(--text-muted)]">{t('noNotificationsYet')}</p>
                  </div>
                ) : (
                  notifs.map((n) => {
                    const { Icon, cls } = getTypeVisual(n.type);
                    return (
                      <div
                        key={n._id}
                        className={`flex gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-hover)] ${
                          !n.isRead ? 'bg-[var(--accent-dim)]/50' : ''
                        }`}
                      >
                        <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cls}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-[13px] text-[var(--text-primary)] leading-relaxed">
                            {translateMessage(n.message)}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
                            {format(new Date(n.createdAt), 'dd MMM, ')}
                            {formatTimeOnly12h(n.createdAt, locale)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
