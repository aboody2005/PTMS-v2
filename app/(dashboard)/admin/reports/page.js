'use client';
import { useEffect, useState } from 'react';
import { api } from '@/utils/api';
import { exportReportsExcel, exportAssignmentsExcel } from '@/utils/exportCSV';
import { format } from 'date-fns';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { formatTrainingMonth } from '@/utils/trainingFormat';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Activity,
  Award,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locations, setLocations] = useState([]);
  const [locationFilter, setLocationFilter] = useState('');
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';

  useEffect(() => {
    async function load() {
      try {
        const [rData, lData] = await Promise.all([api.reports.get(), api.locations.list()]);
        setReports(rData.reports || []);
        setStats(rData.stats || {});

        const sortedLocs = (lData.locations || []).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' })
        );
        setLocations(sortedLocs);
      } catch {
        toast.error(locale === 'ar' ? 'فشل تحميل التقارير' : 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportAssignments = async () => {
    const loadingToast = toast.loading(isRtl ? 'جاري تحضير ملف التوزيع...' : 'Preparing assignments file...');
    try {
      await exportAssignmentsExcel(
        filtered,
        isRtl ? 'توزيع_الطلاب_على_المشرفين' : 'student_supervisor_assignments',
        locale
      );
      toast.dismiss(loadingToast);
      toast.success(isRtl ? 'تم تحميل ملف التوزيع بنجاح!' : 'Assignments file downloaded!');
    } catch {
      toast.dismiss(loadingToast);
      toast.error(isRtl ? 'فشل تحميل الملف.' : 'Failed to generate file.');
    }
  };

  const handleExportExcel = async () => {
    const loadingToast = toast.loading(isRtl ? 'جاري تحضير ملف Excel...' : 'Preparing Excel...');
    try {
      await exportReportsExcel(filtered, isRtl ? 'تقرير_الترشيح_الكامل' : 'admin_report', locale);
      toast.dismiss(loadingToast);
      toast.success(isRtl ? 'تم تحميل ملف Excel بنجاح!' : 'Excel downloaded successfully!');
    } catch {
      toast.dismiss(loadingToast);
      toast.error(isRtl ? 'فشل تحميل ملف Excel.' : 'Failed to generate Excel.');
    }
  };

  const filtered = reports
    .filter((r) => {
      const locStr = `${r.student.city || ''} ${r.student.location || ''}`;
      const pharmacy = r.student.pharmacyName || '';
      const matchSearch =
        !search ||
        r.student.name?.toLowerCase().includes(search.toLowerCase()) ||
        r.student.email?.toLowerCase().includes(search.toLowerCase()) ||
        pharmacy.toLowerCase().includes(search.toLowerCase()) ||
        locStr.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || r.student.status === statusFilter;
      let matchLocation = !locationFilter;
      if (locationFilter) {
        const selectedLoc = locations.find((l) => String(l._id) === locationFilter);
        if (selectedLoc) {
          const sCity = String(r.student.city || '').trim().toLowerCase();
          const sLocName = String(r.student.location || '').trim().toLowerCase();
          const fCity = String(selectedLoc.city || '').trim().toLowerCase();
          const fLocName = String(selectedLoc.name || '').trim().toLowerCase();
          if (sCity === fCity && sLocName === fLocName) matchLocation = true;
        }
        if (!matchLocation) matchLocation = r.student.locationId === locationFilter;
      }
      return matchSearch && matchStatus && matchLocation;
    })
    .sort((a, b) => (a.student.name || '').localeCompare(b.student.name || '', 'ar'));

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRtl ? 'جميع تقارير التدريب' : 'All Reports'}
        description={
          isRtl
            ? `${stats.totalStudents || 0} طالب، ${stats.totalVisits || 0} زيارة ميدانية تم تسجيلها`
            : `${stats.totalStudents || 0} students, ${stats.totalVisits || 0} visits logged`
        }
        icon={BarChart3}
        actions={
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-primary" onClick={handleExportExcel}>
              <Download className="h-4 w-4" />
              <span>Excel / {t('sideReports')}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary text-indigo-600 dark:text-indigo-400 border-indigo-500/30"
              onClick={handleExportAssignments}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>{isRtl ? 'Excel / توزيع المشرفين' : 'Excel / Assignments'}</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={GraduationCap} tone="indigo" label={t('totalStudents')} value={stats.totalStudents || 0} />
        <StatCard icon={Activity} tone="emerald" label={t('activeTraining')} value={stats.activeStudents || 0} />
        <StatCard icon={Award} tone="blue" label={t('completedHours')} value={stats.completedStudents || 0} />
        <StatCard icon={CheckCircle2} tone="amber" label={t('totalVisits')} value={stats.totalVisits || 0} />
      </div>

      {/* Filters */}
      <div className="card !p-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SearchInput
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={setSearch}
          />

          <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
            <option value="active">{t('activeTraining')}</option>
            <option value="completed">{t('completedHours')}</option>
          </select>

          <select className="form-control" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="">{t('allLocations')}</option>
            {locations.map((l) => (
              <option key={l._id} value={l._id}>
                {l.city} — {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={BarChart3} title={isRtl ? 'لا توجد بيانات متاحة حالياً.' : 'No data available.'} />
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
                  <th>{t('roleTeacher')}</th>
                  <th>{t('statusLabel')}</th>
                  <th>{isRtl ? 'تاريخ آخر زيارة' : 'Last Visit'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => {
                  const monthTag = formatTrainingMonth(r.student.startDate, locale);
                  return (
                    <tr key={r.student.id}>
                      <td className="text-[var(--text-muted)] tabular-nums">{i + 1}</td>
                      <td>
                        <p className="font-semibold text-[var(--text-primary)]">{r.student.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{r.student.email}</p>
                        {monthTag && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <Calendar className="h-3 w-3" />
                            <span>{monthTag}</span>
                          </p>
                        )}
                      </td>
                      <td className="text-sm">{r.student.university || '—'}</td>
                      <td className="text-sm max-w-[180px] break-words">{r.student.pharmacyName || '—'}</td>
                      <td className="text-sm max-w-[190px] break-words">
                        {r.student.city ? `${r.student.city}, ${r.student.location}` : '—'}
                      </td>
                      <td className="text-sm">
                        {r.student.teacher || <span className="text-[var(--text-muted)]">{isRtl ? 'غير معين' : 'Unassigned'}</span>}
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
            {filtered.map((r, i) => (
              <div key={r.student.id} className="card !p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">#{i + 1}</span>
                    <p className="font-bold text-sm text-[var(--text-primary)] truncate">{r.student.name}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{r.student.email}</p>
                  </div>
                  <StatusBadge variant={r.student.status === 'completed' ? 'indigo' : 'success'} dot>
                    {r.student.status === 'completed' ? t('completedHours') : t('activeTraining')}
                  </StatusBadge>
                </div>

                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs space-y-1.5">
                  <p><span className="text-[var(--text-muted)]">{isRtl ? 'الصيدلية: ' : 'Pharmacy: '}</span><strong>{r.student.pharmacyName || '—'}</strong></p>
                  <p><span className="text-[var(--text-muted)]">{isRtl ? 'الموقع: ' : 'Location: '}</span>{r.student.city ? `${r.student.city}, ${r.student.location}` : '—'}</p>
                  <p><span className="text-[var(--text-muted)]">{t('roleTeacher')}: </span>{r.student.teacher || (isRtl ? 'غير معين' : 'Unassigned')}</p>
                  <p><span className="text-[var(--text-muted)]">{isRtl ? 'آخر زيارة: ' : 'Last Visit: '}</span>{r.lastVisit ? format(new Date(r.lastVisit), 'dd/MM/yyyy') : (isRtl ? 'لا يوجد' : 'None')}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
