'use client';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { DashboardSkeleton } from '@/components/ui/LoadingState';

const routeTitleKeys = {
  '/student/dashboard': 'sideDashboard',
  '/student/profile': 'sideMyProfile',
  '/teacher/dashboard': 'sideDashboard',
  '/teacher/students': 'sideMyStudents',
  '/teacher/reports': 'sideReports',
  '/teacher/profile': 'sideMyProfile',
  '/admin/dashboard': 'sideDashboard',
  '/admin/users': 'sideUsers',
  '/admin/distribution': 'sideDistribution',
  '/admin/assignments': 'sideAssignments',
  '/admin/locations': 'sideLocations',
  '/admin/visits': 'sideVisits',
  '/admin/visits/student-data': 'sideStudentData',
  '/admin/visits/student-data/incomplete': 'sideIncompleteData',
  '/admin/visits/student-data/gps-audit': 'sideGpsAudit',
  '/admin/visits/student-data/notes': 'sideStudentNotes',
  '/admin/reports': 'sideReports',
  '/admin/profile': 'sideMyProfile',
};

/** Roles that are allowed to access each URL prefix. */
const ROLE_PREFIXES = ['admin', 'teacher', 'student'];

/**
 * Extract the role segment from a pathname like "/admin/dashboard" → "admin".
 * Returns null if the path doesn't start with a known role prefix.
 */
function getRolePrefixFromPath(pathname) {
  for (const role of ROLE_PREFIXES) {
    if (pathname === `/${role}` || pathname.startsWith(`/${role}/`)) {
      return role;
    }
  }
  return null;
}

export default function DashboardLayout({ children }) {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ptms_sidebar_collapsed');
      if (saved === 'true') {
        Promise.resolve().then(() => setSidebarCollapsed(true));
      }
    } catch {}
  }, []);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ptms_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (loading) return;

    // 1. Not logged in → send to login
    if (!user) {
      router.replace('/login');
      return;
    }

    // 2. Logged in but accessing a route that belongs to a different role
    const routeRole = getRolePrefixFromPath(pathname);
    if (routeRole && routeRole !== user.role) {
      // Redirect to the user's own dashboard — never show them another role's pages
      router.replace(`/${user.role}/dashboard`);
    }
  }, [loading, user, pathname, router]);

  // Show the app-shell skeleton while auth resolves OR while a redirect is in progress
  if (loading || !user) {
    return <DashboardSkeleton />;
  }

  // Keep the skeleton instead of forbidden content while a role-mismatch redirect is pending
  const routeRole = getRolePrefixFromPath(pathname);
  if (routeRole && routeRole !== user.role) {
    return <DashboardSkeleton />;
  }

  const titleKey = routeTitleKeys[pathname] || 'sideDashboard';
  const title = t(titleKey);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[var(--bg-primary)] flex">
      <Sidebar
        mobileOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
      />
      <main
        className={`flex-1 flex flex-col min-h-screen min-w-0 w-full transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:ps-[76px]' : 'lg:ps-[264px]'
        }`}
      >
        <Topbar
          onMenuToggle={() => setSidebarOpen(true)}
          title={title}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-6 sm:px-6 lg:px-8 animate-fade">
          {children}
        </div>
      </main>
    </div>
  );
}
