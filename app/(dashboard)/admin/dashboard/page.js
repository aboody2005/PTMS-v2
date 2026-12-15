'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/utils/api';
import { Doughnut, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { useTranslation } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import { PageLoader } from '@/components/ui/LoadingState';
import { Users, GraduationCap, UserCheck, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export default function AdminDashboard() {
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const { locale, t } = useTranslation();
  const { theme } = useTheme();
  const isRtl = locale === 'ar';
  const isDark = theme === 'dark';

  useEffect(() => {
    async function load() {
      try {
        const [rRes, uRes] = await Promise.all([
          api.reports.get(),
          api.users.list({ limit: 1000, includeAvatar: false }),
        ]);
        setReports(rRes.reports || []);
        setStats(rRes.stats || {});
        setUsers(uRes.users || []);
      } catch {}
      finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <PageLoader />;

  const teachers = users.filter((u) => u.role === 'teacher').length;
  const students = users.filter((u) => u.role === 'student').length;

  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(36, 50, 82, 0.55)' : 'rgba(226, 232, 240, 0.8)';

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: isDark ? '#cbd5e1' : '#334155',
          font: { size: 12, weight: '600' },
          padding: 16,
          usePointStyle: true,
          pointStyle: 'circle',
        },
      },
    },
  };

  const doughnutData = {
    labels: [t('activeTraining'), t('completedHours')],
    datasets: [
      {
        data: [stats.activeStudents || 0, stats.completedStudents || 0],
        backgroundColor: [isDark ? '#10b981' : '#059669', isDark ? '#6366f1' : '#4f46e5'],
        borderColor: isDark ? '#131c31' : '#ffffff',
        borderWidth: 3,
      },
    ],
  };

  const months = isRtl
    ? ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const now = new Date();
  const last6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i);
    return { label: months[d.getMonth()], month: d.getMonth(), year: d.getFullYear() };
  });

  const visitsByMonth = last6.map(({ month, year }) => {
    return reports.reduce(
      (acc, r) =>
        acc +
        r.visits.filter((v) => {
          const vd = new Date(v.visitedAt);
          return vd.getMonth() === month && vd.getFullYear() === year;
        }).length,
      0
    );
  });

  const barData = {
    labels: last6.map((m) => m.label),
    datasets: [
      {
        label: isRtl ? 'الزيارات' : 'Visits',
        data: visitsByMonth,
        backgroundColor: isDark ? 'rgba(99, 102, 241, 0.78)' : 'rgba(79, 70, 229, 0.85)',
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const barOpts = {
    ...chartOpts,
    scales: {
      x: { ticks: { color: tickColor }, grid: { display: false } },
      y: { ticks: { color: tickColor, precision: 0 }, grid: { color: gridColor }, beginAtZero: true },
    },
  };

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRtl ? 'لوحة التحكم للمسؤول' : 'Admin Dashboard'}
        description={isRtl ? 'نظرة عامة على النظام والتحليلات ومؤشرات التدريب' : 'System overview, supervision analytics, and training metrics'}
        actions={
          <Link href="/admin/assignments" className="btn btn-primary btn-sm">
            <span>{t('sideAssignments')}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={isRtl ? 'إجمالي المستخدمين' : 'Total Users'}
          value={users.length}
        />
        <StatCard icon={GraduationCap} tone="emerald" label={t('totalStudents')} value={students} />
        <StatCard icon={UserCheck} tone="blue" label={t('totalTeachers')} value={teachers} />
        <StatCard icon={CheckCircle2} tone="amber" label={t('totalVisits')} value={stats.totalVisits || 0} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{isRtl ? 'توزيع حالة الطلاب' : 'Student Status Distribution'}</h4>
          </div>
          <div className="h-64">
            <Doughnut data={doughnutData} options={chartOpts} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{isRtl ? 'الزيارات شهرياً (آخر 6 أشهر)' : 'Visits per Month (Last 6)'}</h4>
          </div>
          <div className="h-64">
            <Bar data={barData} options={barOpts} />
          </div>
        </div>
      </div>

      {/* Recently Joined Users */}
      <div className="card !p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-light)] flex items-center justify-between gap-3">
          <h4 className="card-title">{isRtl ? 'المستخدمون المنضمون حديثاً' : 'Recently Joined Users'}</h4>
          <Link href="/admin/users" className="btn btn-secondary btn-sm">
            {isRtl ? 'عرض الكل' : 'View All'}
          </Link>
        </div>

        <div className="hidden sm:block overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>{isRtl ? 'الاسم الكامل' : 'Full Name'}</th>
                <th>{isRtl ? 'البريد الإلكتروني' : 'Email Address'}</th>
                <th>{isRtl ? 'الدور' : 'Role'}</th>
                <th>{isRtl ? 'تاريخ الانضمام' : 'Joined'}</th>
              </tr>
            </thead>
            <tbody>
              {users.slice(0, 8).map((u) => (
                <tr key={u._id}>
                  <td className="font-semibold text-[var(--text-primary)]">{u.name}</td>
                  <td className="text-sm text-[var(--text-muted)]">{u.email}</td>
                  <td>
                    <StatusBadge
                      variant={u.role === 'admin' ? 'error' : u.role === 'teacher' ? 'indigo' : 'success'}
                      dot
                    >
                      {u.role === 'admin' ? t('roleAdmin') : u.role === 'teacher' ? t('roleTeacher') : t('roleStudent')}
                    </StatusBadge>
                  </td>
                  <td className="text-sm text-[var(--text-muted)] tabular-nums">
                    {new Date(u.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sm:hidden divide-y divide-[var(--border-light)]">
          {users.slice(0, 8).map((u) => (
            <div key={u._id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[var(--text-primary)] truncate">{u.name}</p>
                <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{u.email}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  {new Date(u.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}
                </p>
              </div>
              <StatusBadge
                variant={u.role === 'admin' ? 'error' : u.role === 'teacher' ? 'indigo' : 'success'}
                dot
              >
                {u.role === 'admin' ? t('roleAdmin') : u.role === 'teacher' ? t('roleTeacher') : t('roleStudent')}
              </StatusBadge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
