'use client';
import { useEffect, useState } from 'react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';
import { useTranslation } from '@/context/LanguageContext';
import { formatDateTime12h } from '@/utils/date';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  TIME_SLOTS,
  TRAINING_DAYS,
  formatAttendanceRange,
  formatGenderLabel,
  formatTrainingDays,
  formatTrainingMonth,
} from '@/utils/trainingFormat';
import {
  Users,
  CheckCircle2,
  Clock,
  Search,
  Building2,
  MapPin,
  Calendar,
  GraduationCap,
  Check,
  Loader2,
  Eye,
  RotateCcw,
} from 'lucide-react';

const MapInner = dynamic(() => import('@/components/MapInner'), { ssr: false });

export default function TeacherStudents() {
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [students, setStudents] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dayFilter, setDayFilter] = useState('');
  const [timeFilter, setTimeFilter] = useState('');
  const [visitFilter, setVisitFilter] = useState('all'); // 'all' | 'visited' | 'not_visited'
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [viewMode, setViewMode] = useState('visit'); // 'visit' | 'view'
  const [visiting, setVisiting] = useState(false);
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 1000 };
      if (locationFilter) params.locationId = locationFilter;

      const needsSeparateLocations = Boolean(locationFilter || page > 1) && locations.length === 0;
      const [sRes, allStudentsRes] = await Promise.all([
        api.students.list(params),
        needsSeparateLocations ? api.students.list({ limit: 1000, includeAvatar: false }) : Promise.resolve(null),
      ]);

      setStudents(sRes.students || []);

      const sourceForLocations = allStudentsRes ? allStudentsRes.students : !locationFilter && page === 1 ? sRes.students : null;
      if (sourceForLocations) {
        const locationMap = new Map();
        (sourceForLocations || []).forEach((student) => {
          if (student.locationId && student.locationId._id) {
            locationMap.set(student.locationId._id, student.locationId);
          }
        });
        const uniqueLocs = Array.from(locationMap.values()).sort((a, b) => {
          const cityCompare = (a.city || '').localeCompare(b.city || '');
          if (cityCompare !== 0) return cityCompare;
          return (a.name || '').localeCompare(b.name || '');
        });
        setLocations(uniqueLocs);
      }
    } catch {}
    finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, locationFilter]);

  const filtered = students
    .filter((s) => {
      const locStr = s.locationId ? `${s.locationId.city} ${s.locationId.region || s.locationId.name || ''}` : '';
      const pharmacy = s.pharmacyName || '';
      const matchSearch =
        !search ||
        s.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
        pharmacy.toLowerCase().includes(search.toLowerCase()) ||
        locStr.toLowerCase().includes(search.toLowerCase());
      const matchDay = !dayFilter || (Array.isArray(s.trainingDays) && s.trainingDays.includes(dayFilter));
      const matchTime = !timeFilter || s.attendanceStart === timeFilter;
      const matchVisit =
        visitFilter === 'all' ? true : visitFilter === 'visited' ? s.isVisited : !s.isVisited;
      return matchSearch && matchDay && matchTime && matchVisit;
    })
    .sort((a, b) => (a.userId?.name || '').localeCompare(b.userId?.name || '', 'ar'));

  const availableDays = TRAINING_DAYS.filter((d) =>
    students.some((s) => Array.isArray(s.trainingDays) && s.trainingDays.includes(d.key))
  );
  const availableTimes = TIME_SLOTS.filter((slot) =>
    students.some((s) => s.attendanceStart === slot.value)
  );

  const openVisit = (s) => {
    setSelected(s);
    setViewMode('visit');
  };

  const openView = (s) => {
    setSelected(s);
    setViewMode('view');
  };

  const markVisited = async () => {
    if (!selected || visiting) return;
    setVisiting(true);
    try {
      await api.visits.create({ studentId: selected._id });
      toast.success(
        isRtl
          ? `تم تأكيد زيارة الطالب ${selected.userId?.name}`
          : `Visit confirmed for ${selected.userId?.name}`
      );
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(
        err.message || (isRtl ? 'تعذر تسجيل الزيارة، يرجى المحاولة مجدداً.' : 'Failed to record visit. Please try again.')
      );
    } finally {
      setVisiting(false);
    }
  };

  const closeModal = () => setSelected(null);
  const hasFilters = Boolean(search || locationFilter || dayFilter || timeFilter || visitFilter !== 'all');
  const clearFilters = () => {
    setSearch('');
    setLocationFilter('');
    setDayFilter('');
    setTimeFilter('');
    setVisitFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('sideMyStudents')}
        description={
          isRtl
            ? 'عرض وإدارة الطلاب المعينين لك في التدريب الميداني'
            : 'View and manage your assigned training students'
        }
        badge={
          <StatusBadge variant="indigo">
            {filtered.length} {isRtl ? 'طالب' : 'students'}
          </StatusBadge>
        }
        icon={GraduationCap}
      />

      {/* Interactive Filter Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={isRtl ? 'إجمالي الطلاب' : 'Total Students'}
          value={students.length}
          active={visitFilter === 'all'}
          onClick={() => setVisitFilter('all')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="emerald"
          label={isRtl ? 'تمت زيارتهم' : 'Visited'}
          value={students.filter((s) => s.isVisited).length}
          active={visitFilter === 'visited'}
          onClick={() => setVisitFilter('visited')}
        />
        <StatCard
          icon={Clock}
          tone="amber"
          label={isRtl ? 'لم تتم زيارتهم' : 'Not Visited'}
          value={students.filter((s) => !s.isVisited).length}
          active={visitFilter === 'not_visited'}
          onClick={() => setVisitFilter('not_visited')}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="card !p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchInput
            className="sm:col-span-2 lg:col-span-1"
            placeholder={isRtl ? 'بحث بالاسم أو الصيدلية...' : 'Search by name or pharmacy...'}
            value={search}
            onChange={setSearch}
          />

          <select
            className="form-control"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{isRtl ? 'جميع المواقع' : 'All Locations'}</option>
            {locations.map((l) => (
              <option key={l._id} value={l._id}>
                {l.city} — {l.name}
              </option>
            ))}
          </select>

          <select className="form-control" value={dayFilter} onChange={(e) => setDayFilter(e.target.value)}>
            <option value="">{isRtl ? 'جميع الأيام' : 'All Days'}</option>
            {availableDays.map((d) => (
              <option key={d.key} value={d.key}>{isRtl ? d.ar : d.fullEn}</option>
            ))}
          </select>

          <select className="form-control" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
            <option value="">{isRtl ? 'جميع الأوقات' : 'All Times'}</option>
            {availableTimes.map((slot) => (
              <option key={slot.value} value={slot.value}>{isRtl ? slot.ar : slot.en}</option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-light)] text-xs text-[var(--text-muted)]">
            <span>
              {isRtl ? `عرض ${filtered.length} من ${students.length} طالب` : `Showing ${filtered.length} of ${students.length} students`}
            </span>
            <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm !py-1 text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isRtl ? 'مسح الفلاتر' : 'Reset Filters'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Students Table / Cards */}
      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Search}
            title={isRtl ? 'لم يتم العثور على طلاب.' : 'No students found.'}
            description={isRtl ? 'جرب تعديل الفلاتر أو مسح حقل البحث.' : 'Try adjusting your filters or search query.'}
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block table-wrapper shadow-[var(--shadow-sm)]">
            <table>
              <thead>
                <tr>
                  <th>{isRtl ? 'الطالب' : 'Student'}</th>
                  <th>{isRtl ? 'الصيدلية / الموقع' : 'Pharmacy / Location'}</th>
                  <th>{isRtl ? 'أيام التدريب' : 'Training Days'}</th>
                  <th>{isRtl ? 'ساعات التواجد' : 'Attendance Hours'}</th>
                  <th className="text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const isCompleted = s.status === 'completed';
                  const monthLabel = formatTrainingMonth(s.startDate, locale);
                  const initials = s.userId?.name ? s.userId.name.charAt(0).toUpperCase() : '?';

                  return (
                    <tr key={s._id}>
                      <td>
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div
                            className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden ${
                              isCompleted
                                ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
                                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {s.userId?.profileImage ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={s.userId.profileImage} alt={s.userId.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-sm text-[var(--text-primary)]">{s.userId?.name || '—'}</span>
                              <StatusBadge variant={isCompleted ? 'indigo' : 'success'} className="text-[10px]">
                                {isCompleted ? (isRtl ? 'مكتمل' : 'Done') : (isRtl ? 'نشط' : 'Active')}
                              </StatusBadge>
                              {monthLabel && (
                                <StatusBadge variant="warning" className="text-[10px]">{monthLabel}</StatusBadge>
                              )}
                            </div>
                            {s.university && (
                              <p className="text-xs text-[var(--text-muted)] mt-0.5">{s.university}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="space-y-1 max-w-[230px]">
                          <p className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                            <span className="break-words">{s.pharmacyName || (isRtl ? 'غير محدد' : 'Not set')}</span>
                          </p>
                          {s.locationId && (
                            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span className="break-words">{s.locationId.city} — {s.locationId.name}</span>
                            </p>
                          )}
                        </div>
                      </td>

                      <td>
                        {Array.isArray(s.trainingDays) && s.trainingDays.length > 0 ? (
                          <span className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            <span>{formatTrainingDays(s.trainingDays, locale)}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                        )}
                      </td>

                      <td>
                        {s.attendanceStart ? (
                          <span className="text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap">
                            <Clock className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                            <span>{formatAttendanceRange(s.attendanceStart, s.attendanceEnd, locale)}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                        )}
                      </td>

                      <td className="text-end">
                        {s.isVisited ? (
                          <button
                            type="button"
                            onClick={() => openView(s)}
                            className="btn btn-emerald-soft btn-sm"
                            title={isRtl ? 'عرض تفاصيل الزيارة' : 'View visit details'}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isRtl ? 'تمت الزيارة' : 'Visited'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openVisit(s)}
                            className="btn btn-success btn-sm"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{isRtl ? 'زيارة' : 'Visit'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((s) => {
              const isCompleted = s.status === 'completed';
              const monthLabel = formatTrainingMonth(s.startDate, locale);
              const initials = s.userId?.name ? s.userId.name.charAt(0).toUpperCase() : '?';

              return (
                <div key={s._id} className="card !p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden ${
                          isCompleted
                            ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
                            : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {s.userId?.profileImage ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={s.userId.profileImage} alt={s.userId.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[var(--text-primary)] truncate">{s.userId?.name || '—'}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <StatusBadge variant={isCompleted ? 'indigo' : 'success'} className="text-[10px]">
                            {isCompleted ? (isRtl ? 'مكتمل' : 'Done') : (isRtl ? 'نشط' : 'Active')}
                          </StatusBadge>
                          {monthLabel && <StatusBadge variant="warning" className="text-[10px]">{monthLabel}</StatusBadge>}
                        </div>
                      </div>
                    </div>

                    {s.isVisited ? (
                      <button type="button" onClick={() => openView(s)} className="btn btn-emerald-soft btn-sm shrink-0">
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'تمت الزيارة' : 'Visited'}</span>
                      </button>
                    ) : (
                      <button type="button" onClick={() => openVisit(s)} className="btn btn-success btn-sm shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'زيارة' : 'Visit'}</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <Building2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                      <span>{s.pharmacyName || (isRtl ? 'غير محدد' : 'Not set')}</span>
                    </div>
                    {s.locationId && (
                      <div className="flex items-center gap-2 text-[var(--text-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{s.locationId.city} — {s.locationId.name}</span>
                      </div>
                    )}
                    {Array.isArray(s.trainingDays) && s.trainingDays.length > 0 && (
                      <div className="flex items-center gap-2 font-semibold text-[var(--accent)]">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatTrainingDays(s.trainingDays, locale)}</span>
                      </div>
                    )}
                    {s.attendanceStart && (
                      <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatAttendanceRange(s.attendanceStart, s.attendanceEnd, locale)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Detail / Confirm Visit Modal */}
      <Modal
        open={!!selected}
        onClose={closeModal}
        title={
          selected
            ? viewMode === 'view'
              ? (isRtl ? `تفاصيل الطالب — ${selected.userId?.name}` : `Student Details — ${selected.userId?.name}`)
              : (isRtl ? `تأكيد الزيارة — ${selected.userId?.name}` : `Confirm Visit — ${selected.userId?.name}`)
            : ''
        }
        icon={viewMode === 'view' ? CheckCircle2 : MapPin}
        iconTone={viewMode === 'view' ? 'emerald' : 'indigo'}
        headerExtra={
          viewMode === 'view' ? (
            <StatusBadge variant="success" icon={Check}>{isRtl ? 'تمت الزيارة' : 'Visited'}</StatusBadge>
          ) : null
        }
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
            {viewMode === 'visit' && (
              <button type="button" className="btn btn-success btn-sm" onClick={markVisited} disabled={visiting}>
                {visiting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{isRtl ? 'جاري التسجيل...' : 'Recording...'}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isRtl ? 'تأكيد الزيارة' : 'Confirm Visit'}</span>
                  </>
                )}
              </button>
            )}
          </>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-4 text-sm">
              {[
                [isRtl ? 'الطالب' : 'Student', selected.userId?.name || '—'],
                [isRtl ? 'الهاتف' : 'Phone', selected.userId?.phone || '—'],
                [isRtl ? 'الجنس' : 'Gender', formatGenderLabel(selected.userId?.gender, locale)],
                [isRtl ? 'الصيدلية' : 'Pharmacy', selected.pharmacyName || '—'],
                [
                  isRtl ? 'الموقع' : 'Location',
                  selected.locationId
                    ? `${selected.locationId.city}, ${selected.locationId.region || selected.locationId.name}`
                    : '—',
                ],
                [isRtl ? 'شهر التدريب' : 'Month of Training', formatTrainingMonth(selected.startDate, locale) || '—'],
                [isRtl ? 'أيام التدريب' : 'Training Days', formatTrainingDays(selected.trainingDays, locale)],
                [
                  isRtl ? 'ساعات التواجد' : 'Attendance Hours',
                  formatAttendanceRange(selected.attendanceStart, selected.attendanceEnd, locale),
                ],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{label}</p>
                  <p className="mt-0.5 font-semibold text-[var(--text-primary)]">{val}</p>
                </div>
              ))}
            </div>

            {viewMode === 'view' && selected.visitDate && (
              <div className="alert alert-success">
                <Calendar className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {isRtl ? 'تاريخ الزيارة: ' : 'Visited on: '}
                  <strong>{formatDateTime12h(selected.visitDate, locale)}</strong>
                </span>
              </div>
            )}

            {selected.latitude && selected.longitude && (
              <div>
                <p className="form-label mb-2">
                  {isRtl ? 'موقع الطالب الجغرافي (GPS)' : "Student's GPS Location"}
                </p>
                <MapInner lat={selected.latitude} lng={selected.longitude} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
