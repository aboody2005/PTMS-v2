'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import BrandLogo from '@/components/ui/BrandLogo';
import StatusBadge from '@/components/ui/StatusBadge';
import {
  LayoutDashboard,
  User,
  GraduationCap,
  BarChart3,
  Users,
  ArrowLeftRight,
  Link2,
  MapPin,
  Eye,
  Database,
  AlertTriangle,
  Navigation,
  FileText,
  LogOut,
  Loader2,
  X,
} from 'lucide-react';

export default function Sidebar({ mobileOpen, onClose, collapsed = false }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const { locale, t } = useTranslation();
  const [loggingOut, setLoggingOut] = useState(false);
  const isRtl = locale === 'ar';

  const navGroups = {
    student: [
      {
        title: isRtl ? 'مساحة العمل' : 'Workspace',
        items: [
          { href: '/student/dashboard', icon: LayoutDashboard, labelKey: 'sideDashboard' },
          { href: '/student/profile', icon: User, labelKey: 'sideMyProfile' },
        ],
      },
    ],
    teacher: [
      {
        title: isRtl ? 'الإشراف الأكاديمي' : 'Supervision',
        items: [
          { href: '/teacher/dashboard', icon: LayoutDashboard, labelKey: 'sideDashboard' },
          { href: '/teacher/students', icon: GraduationCap, labelKey: 'sideMyStudents' },
        ],
      },
      {
        title: isRtl ? 'التقارير والحساب' : 'Reports & Account',
        items: [
          { href: '/teacher/reports', icon: BarChart3, labelKey: 'sideReports' },
          { href: '/teacher/profile', icon: User, labelKey: 'sideMyProfile' },
        ],
      },
    ],
    admin: [
      {
        title: isRtl ? 'نظرة عامة' : 'Overview',
        items: [
          { href: '/admin/dashboard', icon: LayoutDashboard, labelKey: 'sideDashboard' },
        ],
      },
      {
        title: isRtl ? 'الإدارة والتوزيع' : 'Management',
        items: [
          { href: '/admin/users', icon: Users, labelKey: 'sideUsers' },
          { href: '/admin/distribution', icon: ArrowLeftRight, labelKey: 'sideDistribution' },
          { href: '/admin/assignments', icon: Link2, labelKey: 'sideAssignments' },
          { href: '/admin/locations', icon: MapPin, labelKey: 'sideLocations' },
        ],
      },
      {
        title: isRtl ? 'المتابعة والتدقيق' : 'Visits & Audits',
        items: [
          { href: '/admin/visits', icon: Eye, labelKey: 'sideVisits' },
          { href: '/admin/visits/student-data', icon: Database, labelKey: 'sideStudentData' },
          { href: '/admin/visits/student-data/incomplete', icon: AlertTriangle, labelKey: 'sideIncompleteData', isChild: true },
          { href: '/admin/visits/student-data/gps-audit', icon: Navigation, labelKey: 'sideGpsAudit', isChild: true },
          { href: '/admin/visits/student-data/notes', icon: FileText, labelKey: 'sideStudentNotes', isChild: true },
        ],
      },
      {
        title: isRtl ? 'التقارير والحساب' : 'Reports & Account',
        items: [
          { href: '/admin/reports', icon: BarChart3, labelKey: 'sideReports' },
          { href: '/admin/profile', icon: User, labelKey: 'sideMyProfile' },
        ],
      },
    ],
  };

  const groups = navGroups[user?.role] || [];
  const userRoleKey = user?.role
    ? `role${user.role.charAt(0).toUpperCase() + user.role.slice(1)}`
    : '';
  const roleVariant = user?.role === 'admin' ? 'error' : user?.role === 'teacher' ? 'indigo' : 'success';

  const handleLogout = () => {
    if (loggingOut) return;
    setLoggingOut(true);
    logout();
  };

  const mobileClosedTranslate = isRtl ? 'translate-x-full' : '-translate-x-full';

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden animate-fade"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 start-0 z-50 flex flex-col bg-[var(--bg-secondary)] border-e border-[var(--border)] shadow-[var(--shadow-sm)] transition-all duration-200 ease-out ${
          collapsed ? 'w-[264px] lg:w-[76px]' : 'w-[264px]'
        } ${mobileOpen ? 'translate-x-0' : `${mobileClosedTranslate} lg:translate-x-0`}`}
      >
        {/* Brand Header */}
        <div className={`h-16 flex items-center border-b border-[var(--border-light)] shrink-0 ${collapsed ? 'justify-between px-4 lg:justify-center lg:px-2' : 'justify-between px-5'}`}>
          <Link href={`/${user?.role || 'student'}/dashboard`} onClick={onClose} className="min-w-0">
            <BrandLogo
              size="md"
              collapsed={collapsed}
              showSubtitle={!collapsed}
              subtitle={isRtl ? 'نظام التدريب الصيدلاني' : 'Pharmacy Training'}
            />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User Profile Card */}
        <div className={`px-3 pt-4 pb-2 shrink-0 ${collapsed ? 'lg:px-2.5' : ''}`}>
          <div
            className={`flex items-center gap-3 rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)]/70 transition-colors ${
              collapsed ? 'p-2.5 lg:justify-center lg:p-2' : 'p-3'
            }`}
            title={collapsed ? `${user?.name} (${t(userRoleKey)})` : undefined}
          >
            <div className="h-9 w-9 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-2 ring-[var(--bg-secondary)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
              {user?.profileImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={user.profileImage} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || '?'
              )}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="text-sm font-bold text-[var(--text-primary)] truncate leading-tight">
                {user?.name}
              </p>
              <div className="mt-1">
                <StatusBadge variant={roleVariant} dot className="text-[10px] px-2 py-0">
                  {t(userRoleKey)}
                </StatusBadge>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5" aria-label="Sidebar Navigation">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!collapsed ? (
                <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {group.title}
                </p>
              ) : (
                <div className="hidden lg:block mx-2 my-2 border-t border-[var(--border-light)]" />
              )}

              <div className="space-y-0.5">
                {group.items.map(({ href, icon: Icon, labelKey, isChild }) => {
                  const isActive = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onClose}
                      aria-current={isActive ? 'page' : undefined}
                      title={collapsed ? t(labelKey) : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl font-medium transition-all duration-150 ${
                        collapsed
                          ? 'px-3 py-2.5 lg:justify-center lg:px-0 lg:py-2.5'
                          : isChild
                            ? 'ps-9 pe-3 py-2 text-[13px]'
                            : 'px-3 py-2.5 text-sm'
                      } ${
                        isActive
                          ? 'bg-[var(--accent-dim)] text-[var(--accent-text)] font-semibold shadow-xs'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <span
                          className={`absolute top-1.5 bottom-1.5 start-0 w-[3px] rounded-full bg-[var(--accent)] ${
                            collapsed ? 'lg:hidden' : ''
                          }`}
                        />
                      )}
                      {isChild && !collapsed && (
                        <span
                          aria-hidden="true"
                          className={`absolute start-5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full ${
                            isActive ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                          }`}
                        />
                      )}
                      <Icon
                        className={`shrink-0 transition-transform duration-150 ${
                          isChild ? 'h-4 w-4' : 'h-[18px] w-[18px]'
                        } ${isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'}`}
                        strokeWidth={isActive ? 2.2 : 1.9}
                      />
                      <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>
                        {t(labelKey)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout Footer */}
        <div className="p-3 border-t border-[var(--border-light)] shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? t('navLogout') : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--red-dim)] hover:text-[var(--red)] transition-colors disabled:opacity-60 ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            {loggingOut ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin shrink-0" />
            ) : (
              <LogOut className="h-[18px] w-[18px] shrink-0" />
            )}
            <span className={collapsed ? 'lg:hidden' : ''}>
              {loggingOut ? `${t('navLogout')}...` : t('navLogout')}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
