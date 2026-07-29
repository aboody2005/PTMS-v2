'use client';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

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
  const pathname = usePathname();
  const router = useRouter();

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

  // Show spinner while auth is resolving OR while a redirect is in progress
  if (loading || !user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <div className="spinner" style={{ width: 48, height: 48 }} />
      </div>
    );
  }

  // Show spinner instead of forbidden content while role mismatch redirect is pending
  const routeRole = getRolePrefixFromPath(pathname);
  if (routeRole && routeRole !== user.role) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <div className="spinner" style={{ width: 48, height: 48 }} />
      </div>
    );
  }

  const titleKey = routeTitleKeys[pathname] || 'sideDashboard';
  const title = t(titleKey);

  return (
    <div className="dashboard-layout">
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <Topbar onMenuToggle={() => setSidebarOpen(true)} title={title} />
        <div className="dashboard-content animate-fade">
          {children}
        </div>
      </main>
    </div>
  );
}

