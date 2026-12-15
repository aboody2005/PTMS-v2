'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/utils/api';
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
  Activity,
  CheckCircle2,
  Calendar,
  Building2,
  UserCheck,
  MapPin,
  Clock,
  Edit3,
  ClipboardList,
} from 'lucide-react';

function ProfileRing({ pct }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center">
      <svg width={104} height={104} className="-rotate-90">
        <circle cx={52} cy={52} r={r} fill="none" stroke="var(--border)" strokeWidth={8} />
        <circle
          cx={52}
          cy={52}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={8}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [student, setStudent] = useState(null);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // visits.list() scopes itself to the signed-in student, so both requests can run together
        const [sRes, vRes] = await Promise.all([api.students.my(), api.visits.list()]);
        setStudent(sRes.student);
        setVisits(vRes.visits || []);
      } catch {}
      finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const calcCompletion = () => {
    if (visits.length > 0) return 100;
    if (!student || !user) return 0;
    const fields = [
      user.name,
      user.email,
      user.phone,
      user.gender,
      user.profileImage,
      student.university,
      student.pharmacyName,
      student.startDate,
      student.locationId,
    ];
    const filled = fields.filter(Boolean).length;
    const rawPct = Math.round((filled / fields.length) * 100);
    return rawPct >= 100 ? 90 : rawPct;
  };

  const daysLeft = () => {
    if (!student?.startDate) return 0;
    const datePart = student.startDate.split('T')[0];
    const month = parseInt(datePart.split('-')[1], 10);
    const year = parseInt(datePart.split('-')[0], 10);
    if (month !== 7 && month !== 8) return 0;

    const endUtc = new Date(Date.UTC(year, month - 1, 31));
    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const diff = Math.floor((endUtc - todayUtc) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  if (loading) return <PageLoader />;

  const completion = calcCompletion();
  const days = daysLeft();
  const monthLabel = formatTrainingMonth(student?.startDate, locale) || (isRtl ? 'غير محدد' : 'Not set');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t('welcomeBack')} ${user?.name?.split(' ')[0] || ''}`}
        description={isRtl ? 'نظرة عامة على حالة تدريبك الصيدلاني والزيارات الميدانية' : 'Overview of your pharmacy training progress and supervisor visits'}
        actions={
          <Link href="/student/profile" className="btn btn-primary btn-sm">
            <Edit3 className="h-4 w-4" />
            <span>{isRtl ? 'تحديث الملف الشخصي' : 'Edit Profile'}</span>
          </Link>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Activity}
          tone="indigo"
          label={t('statusLabel')}
          value={student?.status === 'completed' ? t('completedHours') : t('activeTraining')}
          valueClassName="text-lg sm:text-xl"
        />
        <StatCard
          icon={CheckCircle2}
          tone={visits.length > 0 ? 'emerald' : 'slate'}
          label={isRtl ? 'حالة الزيارة' : 'Visit Status'}
          value={visits.length > 0 ? (isRtl ? 'تمت الزيارة' : 'Visited') : (isRtl ? 'لم تتم الزيارة' : 'Not Visited')}
          valueClassName="text-lg sm:text-xl"
        />
        <StatCard
          icon={Calendar}
          tone="amber"
          label={isRtl ? 'الأيام المتبقية' : 'Days Remaining'}
          value={days > 0 ? days : 0}
        />
        <StatCard
          icon={Building2}
          tone="blue"
          label={isRtl ? 'الصيدلية' : 'Pharmacy'}
          value={student?.pharmacyName || (isRtl ? 'غير محدد' : 'Not set')}
          valueClassName="text-base sm:text-lg"
        />
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Completion */}
        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{isRtl ? 'نسبة اكتمال الملف الشخصي' : 'Profile Completion'}</h4>
            <Link href="/student/profile" className="btn btn-secondary btn-sm">
              <Edit3 className="h-3.5 w-3.5" />
              <span>{isRtl ? 'تعديل الملف' : 'Edit Profile'}</span>
            </Link>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ProfileRing pct={completion} />
            <div className="w-full flex-1 divide-y divide-[var(--border-light)]">
              {[
                { label: isRtl ? 'الاسم الكامل' : 'Full Name', val: user?.name },
                { label: t('emailLabel'), val: user?.email },
                { label: t('phoneLabel'), val: user?.phone || (isRtl ? 'غير محدد' : 'Not set') },
                { label: isRtl ? 'الصيدلية' : 'Pharmacy', val: student?.pharmacyName || (isRtl ? 'غير محدد' : 'Not set') },
              ].map(({ label, val }) => (
                <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="text-[var(--text-muted)] shrink-0">{label}</span>
                  <span className="font-semibold text-[var(--text-primary)] truncate text-end" title={val}>
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Training Details */}
        <div className="card">
          <div className="card-header">
            <h4 className="card-title">{isRtl ? 'تفاصيل التدريب' : 'Training Details'}</h4>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                <UserCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {isRtl ? 'المشرف الأكاديمي المعين' : 'Assigned Teacher'}
                </p>
                <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                  {student?.teacherId
                    ? (isRtl ? 'تم تعيين مشرف أكاديمي' : 'Assigned')
                    : (isRtl ? 'لم يتم التعيين بعد' : 'Not assigned yet')}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--border-light)]">
              <div className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="inline-flex items-center gap-2 text-[var(--text-muted)] shrink-0">
                  <MapPin className="h-4 w-4 text-[var(--accent)]" />
                  <span>{isRtl ? 'الموقع' : 'Location'}</span>
                </span>
                <span className="font-semibold text-[var(--text-primary)] text-end">
                  {student?.locationId ? `${student.locationId.name}, ${student.locationId.city}` : (isRtl ? 'غير محدد' : 'Not set')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="inline-flex items-center gap-2 text-[var(--text-muted)] shrink-0">
                  <Clock className="h-4 w-4 text-[var(--accent)]" />
                  <span>{isRtl ? 'شهر التدريب' : 'Month of Training'}</span>
                </span>
                <span className="font-semibold text-[var(--text-primary)] text-end">{monthLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visit History */}
      <div className="card !p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-light)] flex items-center justify-between">
          <h4 className="card-title">{isRtl ? 'سجل الزيارات' : 'Visit History'}</h4>
          <StatusBadge variant="neutral">{visits.length}</StatusBadge>
        </div>

        {visits.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={isRtl ? 'لم يتم تسجيل أي زيارات بعد.' : 'No visits recorded yet.'}
            description={isRtl ? 'سيظهر هنا سجل زيارات المشرف الأكاديمي بمجرد إتمام الزيارة.' : 'Supervisor field visit confirmations will appear here once completed.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>{isRtl ? 'المشرف' : 'Supervisor'}</th>
                  <th>{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th>{isRtl ? 'الوقت' : 'Time'}</th>
                  <th>{t('statusLabel')}</th>
                </tr>
              </thead>
              <tbody>
                {visits.slice(0, 8).map((v) => (
                  <tr key={v._id}>
                    <td className="font-semibold">{isRtl ? 'المشرف الأكاديمي' : 'Academic Supervisor'}</td>
                    <td>{format(new Date(v.visitedAt), 'dd MMM yyyy')}</td>
                    <td className="text-[var(--text-secondary)]">{formatTimeOnly12h(v.visitedAt, locale)}</td>
                    <td>
                      <StatusBadge variant="success" icon={CheckCircle2}>
                        {isRtl ? 'تمت الزيارة' : v.status}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
