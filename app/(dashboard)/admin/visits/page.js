'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { format } from 'date-fns';
import { useTranslation } from '@/context/LanguageContext';
import dynamic from 'next/dynamic';
import { formatDateTime12h } from '@/utils/date';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  formatAttendanceRange,
  formatTrainingDays,
  formatTrainingMonth,
  formatGenderLabel,
} from '@/utils/trainingFormat';
import {
  Eye,
  Users,
  CheckCircle2,
  Clock,
  Search,
  UserCheck,
  Calendar,
  Building2,
  MapPin,
} from 'lucide-react';

const MapInner = dynamic(() => import('@/components/MapInner'), { ssr: false });

export default function AdminVisits() {
  const { locale } = useTranslation();
  const isRtl = locale === 'ar';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc');

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: rawStudents, error: studErr }, { data: rawVisits }] = await Promise.all([
        supabase
          .from('students')
          .select(`
            *,
            profiles!user_id(id, name, phone, gender, email, profile_image),
            locations(*),
            teacher:profiles!teacher_id(id, name, email)
          `)
          .order('created_at', { ascending: false }),
        supabase.from('visits').select('*'),
      ]);

      if (studErr) throw studErr;

      const visitByStudentId = new Map();
      (rawVisits || []).forEach((v) => {
        if (v.student_id && !visitByStudentId.has(v.student_id)) {
          visitByStudentId.set(v.student_id, v);
        }
      });

      const enriched = (rawStudents || [])
        .filter((s) => {
          const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
          return p != null;
        })
        .map((s) => {
          const profile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
          const location = Array.isArray(s.locations) ? s.locations[0] : s.locations;
          const teacher = Array.isArray(s.teacher) ? s.teacher[0] : s.teacher;
          const visit = visitByStudentId.get(s.id);
          return {
            _id: s.id,
            name: profile?.name || '—',
            email: profile?.email || '',
            phone: profile?.phone || '—',
            gender: profile?.gender || '',
            profileImage: profile?.profile_image || '',
            university: s.university || '—',
            pharmacyName: s.pharmacy_name || '—',
            startDate: s.start_date || null,
            endDate: s.end_date || null,
            status: s.status || 'active',
            latitude: s.latitude || null,
            longitude: s.longitude || null,
            location: location ? { name: location.name, city: location.city, region: location.region } : null,
            teacher: teacher ? { id: teacher.id, name: teacher.name } : null,
            isVisited: !!visit,
            visitDate: visit?.visited_at || null,
            visitNotes: visit?.notes || '',
            visitTeacherName: visit?.teacher_name || '',
            attendanceStart: s.attendance_start || '',
            attendanceEnd: s.attendance_end || '',
            trainingDays: Array.isArray(s.training_days) ? s.training_days : [],
          };
        });

      setRows(enriched);

      const teacherMap = new Map();
      enriched.forEach((r) => {
        if (r.teacher) teacherMap.set(r.teacher.id, r.teacher.name);
      });
      setTeachers(Array.from(teacherMap.entries()).map(([id, name]) => ({ id, name })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, []);

  const filtered = rows
    .filter((r) => {
      const locStr = r.location ? `${r.location.city} ${r.location.region || ''}` : '';
      const pharmacy = r.pharmacyName || '';
      const matchSearch =
        !search ||
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.email.toLowerCase().includes(search.toLowerCase()) ||
        pharmacy.toLowerCase().includes(search.toLowerCase()) ||
        locStr.toLowerCase().includes(search.toLowerCase());
      const matchStatus =
        filterStatus === 'all' ? true : filterStatus === 'visited' ? r.isVisited : !r.isVisited;
      const matchTeacher = !teacherFilter || r.teacher?.id === teacherFilter;
      return matchSearch && matchStatus && matchTeacher;
    })
    .sort((a, b) => {
      if (sortOrder === 'asc') return a.name.localeCompare(b.name, isRtl ? 'ar' : 'en');
      return b.name.localeCompare(a.name, isRtl ? 'ar' : 'en');
    });

  const visitedCount = rows.filter((r) => r.isVisited).length;
  const notVisitedCount = rows.filter((r) => !r.isVisited).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRtl ? 'الزيارات الميدانية' : 'Field Visits'}
        description={
          isRtl
            ? 'نظرة شاملة على جميع زيارات الطلاب من قِبَل المشرفين'
            : 'Comprehensive overview of all student visits by supervisors'
        }
        icon={Eye}
      />

      {/* Summary Filter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={isRtl ? 'إجمالي الطلاب' : 'Total Students'}
          value={rows.length}
          active={filterStatus === 'all'}
          onClick={() => setFilterStatus('all')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="emerald"
          label={isRtl ? 'تمت زيارتهم' : 'Visited'}
          value={visitedCount}
          active={filterStatus === 'visited'}
          onClick={() => setFilterStatus('visited')}
        />
        <StatCard
          icon={Clock}
          tone="amber"
          label={isRtl ? 'لم تتم زيارتهم' : 'Not Visited'}
          value={notVisitedCount}
          active={filterStatus === 'not_visited'}
          onClick={() => setFilterStatus('not_visited')}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="card !p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={isRtl ? 'بحث بالاسم أو الصيدلية...' : 'Search by name or pharmacy...'}
          />

          <select className="form-control" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">{isRtl ? 'جميع الطلاب' : 'All Students'}</option>
            <option value="visited">{isRtl ? 'تمت الزيارة' : 'Visited'}</option>
            <option value="not_visited">{isRtl ? 'لم تتم الزيارة' : 'Not Visited'}</option>
          </select>

          <select className="form-control" value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)}>
            <option value="">{isRtl ? 'جميع المشرفين' : 'All Supervisors'}</option>
            {teachers.map((tc) => (
              <option key={tc.id} value={tc.id}>{tc.name}</option>
            ))}
          </select>

          <select className="form-control" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="asc">{isRtl ? 'ترتيب: أ - ي' : 'Sort: A - Z'}</option>
            <option value="desc">{isRtl ? 'ترتيب: ي - أ' : 'Sort: Z - A'}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={Search} title={isRtl ? 'لم يتم العثور على طلاب.' : 'No students found.'} />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block table-wrapper shadow-[var(--shadow-sm)]">
            <table>
              <thead>
                <tr>
                  <th>{isRtl ? 'الطالب' : 'Student'}</th>
                  <th>{isRtl ? 'الجامعة' : 'University'}</th>
                  <th>{isRtl ? 'الصيدلية / الموقع' : 'Pharmacy / Location'}</th>
                  <th>{isRtl ? 'المشرف الأكاديمي' : 'Supervisor'}</th>
                  <th>{isRtl ? 'حالة الزيارة' : 'Visit Status'}</th>
                  <th className="text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const monthTag = formatTrainingMonth(r.startDate, locale);
                  return (
                    <tr key={r._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                            {r.profileImage ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={r.profileImage} alt={r.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                            ) : (
                              r.name?.charAt(0)
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-sm text-[var(--text-primary)]">{r.name}</p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                              <span>{r.phone}</span>
                              {monthTag && <span>· {monthTag}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="text-sm text-[var(--text-secondary)]">{r.university}</td>

                      <td className="text-sm max-w-[220px]">
                        <p className="font-medium text-[var(--text-primary)] break-words">{r.pharmacyName}</p>
                        {r.location && (
                          <p className="text-xs text-[var(--text-muted)] break-words">
                            {r.location.name} — {r.location.city}
                          </p>
                        )}
                      </td>

                      <td className="text-sm">
                        {r.teacher ? (
                          <StatusBadge variant="indigo" icon={UserCheck}>{r.teacher.name}</StatusBadge>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                      </td>

                      <td>
                        {r.isVisited ? (
                          <div className="space-y-1">
                            <StatusBadge variant="success" icon={CheckCircle2}>
                              {isRtl ? 'تمت الزيارة' : 'Visited'}
                            </StatusBadge>
                            {r.visitDate && (
                              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                {format(new Date(r.visitDate), 'dd/MM/yyyy')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <StatusBadge variant="error" icon={Clock}>
                            {isRtl ? 'لم تتم الزيارة' : 'Not Visited'}
                          </StatusBadge>
                        )}
                      </td>

                      <td className="text-end">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(r)}>
                          <Eye className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'عرض الزيارة' : 'Show Visit'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((r) => (
              <div key={r._id} className="card !p-4 space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                      {r.profileImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={r.profileImage} alt={r.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        r.name?.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[var(--text-primary)] truncate">{r.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{r.phone}</p>
                    </div>
                  </div>
                  <StatusBadge variant={r.isVisited ? 'success' : 'error'}>
                    {r.isVisited ? (isRtl ? 'تمت الزيارة' : 'Visited') : (isRtl ? 'لم تتم الزيارة' : 'Not Visited')}
                  </StatusBadge>
                </div>

                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                    <span>{r.pharmacyName}</span>
                  </p>
                  {r.location && (
                    <p className="text-[var(--text-muted)] flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{r.location.name} — {r.location.city}</span>
                    </p>
                  )}
                  {r.teacher && (
                    <p className="text-[var(--accent)] font-medium flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>{r.teacher.name}</span>
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button type="button" className="btn btn-secondary btn-sm w-full" onClick={() => setSelected(r)}>
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isRtl ? 'عرض الزيارة' : 'Show Visit'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={
          selected
            ? isRtl
              ? `تفاصيل الطالب — ${selected.name}`
              : `Student Details — ${selected.name}`
            : ''
        }
        icon={selected?.isVisited ? CheckCircle2 : Clock}
        iconTone={selected?.isVisited ? 'emerald' : 'amber'}
        headerExtra={
          selected?.isVisited ? (
            <StatusBadge variant="success">{isRtl ? 'تمت الزيارة' : 'Visited'}</StatusBadge>
          ) : null
        }
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>
            {isRtl ? 'إغلاق' : 'Close'}
          </button>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-4 text-sm">
              {[
                [isRtl ? 'الطالب' : 'Student', selected.name],
                [isRtl ? 'الهاتف' : 'Phone', selected.phone],
                [isRtl ? 'الجنس' : 'Gender', formatGenderLabel(selected.gender, locale)],
                [isRtl ? 'الصيدلية' : 'Pharmacy', selected.pharmacyName],
                [
                  isRtl ? 'الموقع' : 'Location',
                  selected.location ? `${selected.location.city}, ${selected.location.name}` : '—',
                ],
                [isRtl ? 'المشرف الأكاديمي' : 'Supervisor', selected.teacher?.name || '—'],
                [
                  isRtl ? 'الحالة' : 'Status',
                  selected.status === 'completed' ? (isRtl ? 'مكتمل' : 'Completed') : (isRtl ? 'نشط' : 'Active'),
                ],
                [isRtl ? 'شهر التدريب' : 'Month of Training', formatTrainingMonth(selected.startDate, locale) || '—'],
                [isRtl ? 'أيام التدريب' : 'Training Days', formatTrainingDays(selected.trainingDays, locale)],
                [
                  isRtl ? 'ساعات التواجد' : 'Attendance Hours',
                  formatAttendanceRange(selected.attendanceStart, selected.attendanceEnd, locale),
                ],
              ].map(([l, v]) => (
                <div key={l}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{l}</p>
                  <p className="mt-0.5 font-semibold text-[var(--text-primary)]">{v}</p>
                </div>
              ))}
            </div>

            {selected.isVisited ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span>
                    {isRtl ? 'تاريخ الزيارة: ' : 'Visited on: '}
                    <strong>{formatDateTime12h(selected.visitDate, locale)}</strong>
                  </span>
                </div>
                {selected.visitTeacherName && (
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {isRtl ? 'زار بواسطة: ' : 'Visited by: '}
                      <strong>{selected.visitTeacherName}</strong>
                    </span>
                  </div>
                )}
                {selected.visitNotes && (
                  <div className="mt-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-light)] p-3">
                    <p className="text-xs font-semibold text-[var(--text-muted)] mb-1">
                      {isRtl ? 'ملاحظات الزيارة:' : 'Visit Notes:'}
                    </p>
                    <p className="text-sm text-[var(--text-primary)]">{selected.visitNotes}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="alert alert-error">
                <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{isRtl ? 'لم يزر المشرف هذا الطالب بعد.' : 'Supervisor has not visited this student yet.'}</span>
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
