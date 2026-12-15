'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/utils/api';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import { useTranslation } from '@/context/LanguageContext';
import { formatTimeOnly12h } from '@/utils/date';
import { formatTrainingMonth } from '@/utils/trainingFormat';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  GraduationCap,
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Users,
  CalendarCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';

  useEffect(() => {
    async function load() {
      try {
        const [sRes, vRes] = await Promise.all([
          api.students.list({ limit: 100 }),
          api.visits.list(),
        ]);
        setStudents(sRes.students || []);
        setVisits(vRes.visits || []);
      } catch { }
      finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <PageLoader />;

  const active = students.filter((s) => s.status === 'active').length;
  const completed = students.filter((s) => s.status === 'completed').length;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRtl ? 'لوحة تحكم المشرف' : 'Teacher Dashboard'}
        description={`${t('welcomeBack')} ${user?.name}`}
        actions={
          <Link href="/teacher/students" className="btn btn-primary btn-sm">
            <span>{t('sideMyStudents')}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={GraduationCap} tone="indigo" label={t('totalStudents')} value={students.length} />
        <StatCard icon={Activity} tone="emerald" label={t('activeTraining')} value={active} />
        <StatCard icon={CheckCircle2} tone="blue" label={t('completedHours')} value={completed} />
        <StatCard icon={ClipboardCheck} tone="amber" label={t('totalVisits')} value={visits.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Students Preview */}
        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{t('sideMyStudents')}</h4>
            <Link href="/teacher/students" className="btn btn-secondary btn-sm">
              {isRtl ? 'عرض الكل' : 'View All'}
            </Link>
          </div>
          {students.length === 0 ? (
            <EmptyState
              icon={Users}
              title={isRtl ? 'لم يتم تعيين طلاب بعد.' : 'No students assigned yet.'}
            />
          ) : (
            <div className="divide-y divide-[var(--border-light)]">
              {students.slice(0, 5).map((s) => {
                const monthTag = formatTrainingMonth(s.startDate, locale);

                return (
                  <div key={s._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 font-bold text-sm overflow-hidden">
                      {s.userId?.profileImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={s.userId.profileImage} alt={s.userId.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        s.userId?.name?.charAt(0) || '?'
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {s.userId?.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                        {s.pharmacyName || s.locationId?.name || '—'}
                        {monthTag ? ` • ${monthTag}` : ''}
                      </p>
                    </div>
                    <StatusBadge variant={s.status === 'completed' ? 'indigo' : 'success'} dot>
                      {s.status === 'completed' ? t('completedHours') : t('activeTraining')}
                    </StatusBadge>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Visits */}
        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{isRtl ? 'الزيارات الأخيرة' : 'Recent Visits'}</h4>
            <Link href="/teacher/reports" className="btn btn-secondary btn-sm">
              {t('sideReports')}
            </Link>
          </div>
          {visits.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title={isRtl ? 'لم يتم تسجيل أي زيارات بعد.' : 'No visits recorded yet.'}
            />
          ) : (
            <div className="divide-y divide-[var(--border-light)]">
              {visits.slice(0, 5).map((v) => (
                <div key={v._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{v.studentName}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {format(new Date(v.visitedAt), 'dd MMM yyyy, ')}{formatTimeOnly12h(v.visitedAt, locale)}
                    </p>
                  </div>
                  <StatusBadge variant="success" dot>
                    {t('visited')}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
