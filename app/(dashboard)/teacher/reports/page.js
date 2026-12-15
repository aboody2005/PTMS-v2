'use client';
import { useEffect, useState } from 'react';
import { api } from '@/utils/api';
import { exportReportsExcel } from '@/utils/exportCSV';
import { format } from 'date-fns';
import { useTranslation } from '@/context/LanguageContext';
import { formatTrainingMonth } from '@/utils/trainingFormat';
import toast from 'react-hot-toast';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  BarChart3,
  Download,
  GraduationCap,
  CheckCircle2,
  Activity,
  Award,
  Calendar,
} from 'lucide-react';

export default function TeacherReports() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';

  useEffect(() => {
    async function load() {
      try {
        const data = await api.reports.get();
        setReports(data.reports || []);
        setStats(data.stats || {});
      } catch {
        toast.error(locale === 'ar' ? 'فشل تحميل التقارير' : 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = async () => {
    const loadingToast = toast.loading(isRtl ? 'جاري تحضير ملف Excel...' : 'Preparing Excel...');
    try {
      const teacherName = reports[0]?.student?.teacher || '';

      await exportReportsExcel(
        reports,
        isRtl ? 'تقرير_تدريب_الطلاب' : 'teacher_report',
        locale,
        [],
        teacherName
      );
      toast.dismiss(loadingToast);
      toast.success(isRtl ? 'تم تحميل ملف Excel بنجاح!' : 'Excel downloaded successfully!');
    } catch (e) {
      toast.dismiss(loadingToast);
      toast.error(isRtl ? 'فشل تحميل ملف Excel.' : 'Failed to generate Excel.');
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('sideReports')}
        description={isRtl ? 'تقارير تدريب الطلاب للمشرفين الأكاديميين' : 'Student training reports for academic supervisors'}
        icon={BarChart3}
        actions={
          <button type="button" className="btn btn-primary" onClick={handleExportExcel}>
            <Download className="h-4 w-4" />
            <span>Excel / {t('sideReports')}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={GraduationCap} tone="indigo" label={t('totalStudents')} value={stats.totalStudents || 0} />
        <StatCard icon={CheckCircle2} tone="emerald" label={t('totalVisits')} value={stats.totalVisits || 0} />
        <StatCard icon={Activity} tone="blue" label={t('activeTraining')} value={stats.activeStudents || 0} />
        <StatCard icon={Award} tone="amber" label={t('completedHours')} value={stats.completedStudents || 0} />
      </div>

      {reports.length === 0 ? (
        <div className="card">
          <EmptyState icon={BarChart3} title={t('noReportsYet')} />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block table-wrapper shadow-[var(--shadow-sm)]">
            <table>
              <thead>
                <tr>
                  <th className="w-12">#</th>
                  <th>{t('studentName')}</th>
                  <th>{t('universityLabel')}</th>
                  <th>{isRtl ? 'صيدلية التدريب' : 'Pharmacy'}</th>
                  <th>{isRtl ? 'موقع الصيدلية' : 'Location'}</th>
                  <th>{t('statusLabel')}</th>
                  <th>{isRtl ? 'تاريخ آخر زيارة' : 'Last Visit'}</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r, i) => {
                  const monthTag = formatTrainingMonth(r.student.startDate, locale);
                  return (
                    <tr key={r.student.id}>
                      <td className="text-[var(--text-muted)] tabular-nums">{i + 1}</td>
                      <td>
                        <p className="font-semibold text-[var(--text-primary)]">{r.student.name}</p>
                        {monthTag && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                            <Calendar className="h-3 w-3" />
                            <span>{monthTag}</span>
                          </p>
                        )}
                      </td>
                      <td className="text-sm">{r.student.university || '—'}</td>
                      <td className="text-sm max-w-[200px] break-words">{r.student.pharmacyName || '—'}</td>
                      <td className="text-sm max-w-[220px] break-words">
                        {r.student.city ? `${r.student.city}, ${r.student.location}` : '—'}
                      </td>
                      <td>
                        <StatusBadge variant={r.student.status === 'completed' ? 'indigo' : 'success'} dot>
                          {r.student.status === 'completed' ? t('completedHours') : t('activeTraining')}
                        </StatusBadge>
                      </td>
                      <td className="text-sm text-[var(--text-muted)] tabular-nums">
                        {r.lastVisit ? format(new Date(r.lastVisit), 'dd/MM/yyyy') : (isRtl ? 'لا يوجد' : 'None')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {reports.map((r, i) => {
              const monthTag = formatTrainingMonth(r.student.startDate, locale);
              return (
                <div key={r.student.id} className="card !p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">#{i + 1}</span>
                      <p className="font-bold text-sm text-[var(--text-primary)]">{r.student.name}</p>
                      {monthTag && <p className="text-xs text-[var(--text-muted)] mt-0.5">{monthTag}</p>}
                    </div>
                    <StatusBadge variant={r.student.status === 'completed' ? 'indigo' : 'success'} dot>
                      {r.student.status === 'completed' ? t('completedHours') : t('activeTraining')}
                    </StatusBadge>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs space-y-1.5">
                    <p><span className="text-[var(--text-muted)]">{isRtl ? 'الصيدلية: ' : 'Pharmacy: '}</span><strong>{r.student.pharmacyName || '—'}</strong></p>
                    <p><span className="text-[var(--text-muted)]">{isRtl ? 'الموقع: ' : 'Location: '}</span>{r.student.city ? `${r.student.city}, ${r.student.location}` : '—'}</p>
                    <p><span className="text-[var(--text-muted)]">{isRtl ? 'آخر زيارة: ' : 'Last Visit: '}</span>{r.lastVisit ? format(new Date(r.lastVisit), 'dd/MM/yyyy') : (isRtl ? 'لا يوجد' : 'None')}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
