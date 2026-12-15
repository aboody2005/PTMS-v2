'use client';
import { useEffect, useState } from 'react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import { useTranslation } from '@/context/LanguageContext';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  TRAINING_DAYS,
  formatTrainingDays,
  formatTrainingMonth,
  getTrainingMonthKey,
} from '@/utils/trainingFormat';
import {
  Link2,
  Lock,
  Unlock,
  GraduationCap,
  Activity,
  CheckCircle2,
  UserCheck,
  Search,
  Building2,
  MapPin,
  Calendar,
  Edit3,
  Save,
  Loader2,
  RotateCcw,
} from 'lucide-react';

export default function AdminAssignments() {
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({ startDate: '', endDate: '', status: '', teacherId: '', locationId: '', trainingDays: [], name: '', email: '', gender: '' });
  const [lockEdits, setLockEdits] = useState(false);
  const [updatingLock, setUpdatingLock] = useState(false);
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    async function load() {
      // Start the (non-blocking) lock-state request together with the main data
      const lockPromise = api.students.getLockStudentEdits().catch(() => null);

      try {
        const [sRes, tRes, lRes] = await Promise.all([
          api.students.list({ limit: 10000 }),
          api.teachers.list(),
          api.locations.list({ all: true }),
        ]);
        setStudents(sRes.students || []);
        setTeachers(tRes.teachers || []);

        const sortedLocs = (lRes.locations || []).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' })
        );
        setLocations(sortedLocs);
      } catch {}
      finally {
        setLoading(false);
      }

      const lockRes = await lockPromise;
      if (lockRes) setLockEdits(lockRes.lockStudentEdits);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const assign = async (studentId, teacherId) => {
    setSaving(studentId);
    try {
      await api.students.update(studentId, { teacherId: teacherId || null });
      toast.success(isRtl ? 'تم تعيين المشرف بنجاح!' : 'Teacher assigned successfully!');
      setStudents((prev) => prev.map((s) => (s._id === studentId ? { ...s, teacherId: teachers.find((tc) => tc._id === teacherId) } : s)));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(null);
    }
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setEditForm({
      startDate: student.startDate ? student.startDate.split('T')[0] : '',
      endDate: student.endDate ? student.endDate.split('T')[0] : '',
      status: student.status || 'active',
      teacherId: student.teacherId?._id || student.teacherId || '',
      locationId: student.locationId?._id || student.locationId || '',
      trainingDays: Array.isArray(student.trainingDays) ? student.trainingDays : [],
      name: student.userId?.name || '',
      email: student.userId?.email || '',
      gender: student.userId?.gender || '',
    });
  };

  const getEditTrainingMonthValue = () => {
    const key = getTrainingMonthKey(editForm.startDate);
    return key === 'july' || key === 'august' ? key : '';
  };

  const handleEditTrainingMonthChange = (e) => {
    const val = e.target.value;
    const year = editForm.startDate ? new Date(editForm.startDate).getFullYear() : 2026;
    if (val === 'july') {
      setEditForm((p) => ({ ...p, startDate: `${year}-07-01`, endDate: `${year}-07-31` }));
    } else if (val === 'august') {
      setEditForm((p) => ({ ...p, startDate: `${year}-08-01`, endDate: `${year}-08-31` }));
    } else {
      setEditForm((p) => ({ ...p, startDate: '', endDate: '' }));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(editingStudent._id);
    try {
      const profileId = editingStudent.userId?._id || editingStudent.user_id;
      if (profileId) {
        await api.users.adminUpdate(profileId, {
          name: editForm.name,
          email: editForm.email,
          gender: editForm.gender,
        });
      }

      const payload = {
        startDate: editForm.startDate || null,
        endDate: editForm.endDate || null,
        status: editForm.status,
        teacherId: editForm.teacherId || null,
        locationId: editForm.locationId || null,
        trainingDays: editForm.trainingDays,
      };
      await api.students.update(editingStudent._id, payload);
      toast.success(isRtl ? 'تم تحديث بيانات الطالب بنجاح!' : 'Student updated successfully!');

      const sRes = await api.students.list({ limit: 10000 });
      setStudents(sRes.students || []);
      setEditingStudent(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(null);
    }
  };

  const handleToggleLock = async () => {
    setUpdatingLock(true);
    try {
      const targetState = !lockEdits;
      await api.students.setLockStudentEdits(targetState);
      setLockEdits(targetState);
      toast.success(
        isRtl
          ? targetState ? 'تم إيقاف تعديل بيانات الطلاب بنجاح!' : 'تم السماح بتعديل بيانات الطلاب!'
          : targetState ? 'Student edits locked successfully!' : 'Student edits allowed!'
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingLock(false);
    }
  };

  const getStudentLocationId = (s) => {
    if (!s.locationId) return '';
    if (typeof s.locationId === 'object') return String(s.locationId._id || '');
    return String(s.locationId);
  };

  const getLocationDisplay = (s) => {
    if (!s.locationId) return null;
    if (typeof s.locationId === 'object' && s.locationId._id) {
      return { city: s.locationId.city, region: s.locationId.region || s.locationId.name };
    }
    const loc = locations.find((l) => String(l._id) === String(s.locationId));
    if (loc) return { city: loc.city, region: loc.region || loc.name };
    return null;
  };

  const getTeacherName = (s) => {
    if (!s.teacherId) return null;
    if (typeof s.teacherId === 'object') return s.teacherId.name || null;
    const teacher = teachers.find((tc) => String(tc._id) === String(s.teacherId));
    return teacher?.name || null;
  };

  const getTeacherIdValue = (s) => {
    if (!s.teacherId) return '';
    if (typeof s.teacherId === 'object') return String(s.teacherId._id || '');
    return String(s.teacherId);
  };

  const filtered = students
    .filter((s) => {
      const loc = getLocationDisplay(s);
      const locString = loc ? `${loc.city} ${loc.region || ''}` : '';
      const pharmacy = s.pharmacyName || '';

      const matchSearch =
        !search ||
        s.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
        pharmacy.toLowerCase().includes(search.toLowerCase()) ||
        locString.toLowerCase().includes(search.toLowerCase());

      const filterLocId = String(locationFilter || '').trim();
      let matchLocation = !filterLocId;
      if (filterLocId) {
        const selectedLoc = locations.find((l) => String(l._id) === filterLocId);
        if (selectedLoc) {
          const sLoc = getLocationDisplay(s);
          if (sLoc) {
            const sCity = String(sLoc.city || '').trim().toLowerCase();
            const sReg = String(sLoc.region || '').trim().toLowerCase();
            const fCity = String(selectedLoc.city || '').trim().toLowerCase();
            const fReg = String(selectedLoc.region || selectedLoc.name || '').trim().toLowerCase();
            if (sCity === fCity && sReg === fReg) matchLocation = true;
          }
        }
        if (!matchLocation) {
          matchLocation = getStudentLocationId(s).trim() === filterLocId;
        }
      }

      const sMonth = getTrainingMonthKey(s.startDate);
      const matchMonth = !monthFilter || sMonth === monthFilter;
      const matchStatus = !statusFilter || s.status === statusFilter;
      const matchTeacher = !teacherFilter || (teacherFilter === 'unassigned' && !s.teacherId);

      return matchSearch && matchLocation && matchMonth && matchStatus && matchTeacher;
    })
    .sort((a, b) => {
      if (sortBy === 'month') {
        const getMonthOrder = (s) => {
          const m = getTrainingMonthKey(s.startDate);
          if (m === 'july') return 1;
          if (m === 'august') return 2;
          if (m === 'other') return 3;
          return 4;
        };
        const diff = getMonthOrder(a) - getMonthOrder(b);
        if (diff !== 0) return diff;
      } else if (sortBy === 'status') {
        const statusOrder = { active: 1, completed: 2 };
        const diff = (statusOrder[a.status] || 3) - (statusOrder[b.status] || 3);
        if (diff !== 0) return diff;
      }
      return (a.userId?.name || '').localeCompare(b.userId?.name || '', 'ar');
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('assignmentsTitle')}
        description={isRtl ? 'تعيين المعلمين المشرفين للطلاب ومتابعة تقدمهم' : 'Assign supervisor teachers to students and manage training records'}
        icon={Link2}
      />

      {/* Student Edits Lock Control */}
      <div className="card !p-4 sm:!p-5 border-s-4 border-s-[var(--accent)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {lockEdits ? <Lock className="h-4.5 w-4.5 text-[var(--accent)]" /> : <Unlock className="h-4.5 w-4.5 text-[var(--accent)]" />}
            <h4 className="font-bold text-sm sm:text-base text-[var(--text-primary)]">
              {isRtl ? 'التحكم في تعديل البيانات للطلاب' : 'Student Edits Control'}
            </h4>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            {isRtl
              ? 'إيقاف أو السماح للطلاب بتعديل الصيدلية، ساعات التواجد، التواريخ، وموقع الخريطة.'
              : 'Stop or allow students to edit their pharmacy, hours, dates, and map location.'}
          </p>
          <StatusBadge variant={lockEdits ? 'error' : 'success'} dot className="mt-1">
            {lockEdits
              ? (isRtl ? 'تعديل البيانات متوقف حالياً للطلاب' : 'Student edits are currently locked')
              : (isRtl ? 'تعديل البيانات متاح حالياً للطلاب' : 'Student edits are currently allowed')}
          </StatusBadge>
        </div>

        <button
          type="button"
          className={`btn shrink-0 ${lockEdits ? 'btn-success' : 'bg-rose-600 hover:bg-rose-700 text-white'}`}
          onClick={handleToggleLock}
          disabled={updatingLock}
        >
          {updatingLock ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : lockEdits ? (
            <Unlock className="h-4 w-4" />
          ) : (
            <Lock className="h-4 w-4" />
          )}
          <span>
            {updatingLock
              ? (isRtl ? 'جاري التحديث...' : 'Updating...')
              : lockEdits
                ? (isRtl ? 'السماح بالتعديل' : 'Allow Editing')
                : (isRtl ? 'إيقاف التعديل' : 'Stop Editing')}
          </span>
        </button>
      </div>

      {/* Interactive Filter Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={GraduationCap}
          tone="indigo"
          label={isRtl ? 'إجمالي الطلاب' : 'Total Students'}
          value={students.length}
          active={!statusFilter && !monthFilter && !locationFilter && !teacherFilter}
          onClick={() => {
            setStatusFilter('');
            setMonthFilter('');
            setLocationFilter('');
            setTeacherFilter('');
          }}
        />
        <StatCard
          icon={Activity}
          tone="emerald"
          label={isRtl ? 'تدريب نشط' : 'Active'}
          value={students.filter((s) => s.status !== 'completed').length}
          active={statusFilter === 'active'}
          onClick={() => setStatusFilter(statusFilter === 'active' ? '' : 'active')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="blue"
          label={isRtl ? 'مكتمل' : 'Completed'}
          value={students.filter((s) => s.status === 'completed').length}
          active={statusFilter === 'completed'}
          onClick={() => setStatusFilter(statusFilter === 'completed' ? '' : 'completed')}
        />
        <StatCard
          icon={UserCheck}
          tone="amber"
          label={isRtl ? 'بدون مشرف' : 'Unassigned'}
          value={students.filter((s) => !s.teacherId).length}
          active={teacherFilter === 'unassigned'}
          onClick={() => setTeacherFilter(teacherFilter === 'unassigned' ? '' : 'unassigned')}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="card !p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchInput
            placeholder={isRtl ? 'البحث عن الطلاب...' : 'Search students...'}
            value={search}
            onChange={setSearch}
          />

          <select className="form-control" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="">{t('allLocations')}</option>
            {locations.map((l) => (
              <option key={l._id} value={l._id}>
                {l.city} — {l.name} {!l.isActive && (isRtl ? ' (غير نشط)' : ' (Inactive)')}
              </option>
            ))}
          </select>

          <select className="form-control" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="">{isRtl ? 'كل شهور التدريب' : 'All Training Months'}</option>
            <option value="july">{isRtl ? 'يوليو' : 'July'}</option>
            <option value="august">{isRtl ? 'أغسطس' : 'August'}</option>
            <option value="not_set">{isRtl ? 'غير محدد' : 'Not Set'}</option>
          </select>

          <select className="form-control" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">{isRtl ? 'ترتيب: الاسم' : 'Sort: Name'}</option>
            <option value="month">{isRtl ? 'ترتيب: الشهر' : 'Sort: Month'}</option>
            <option value="status">{isRtl ? 'ترتيب: الحالة' : 'Sort: Status'}</option>
          </select>
        </div>

        {(search || locationFilter || monthFilter || statusFilter || teacherFilter) && (
          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-light)] text-xs text-[var(--text-muted)]">
            <span>
              {isRtl ? `عرض ${filtered.length} من ${students.length} طالب` : `Showing ${filtered.length} of ${students.length} students`}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setLocationFilter('');
                setMonthFilter('');
                setStatusFilter('');
                setTeacherFilter('');
              }}
              className="btn btn-ghost btn-sm !py-1 text-xs"
            >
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
            title={isRtl ? 'لا توجد نتائج مطابقة.' : 'No matching students found.'}
            description={isRtl ? 'جرب تغيير الفلتر أو مسح البحث.' : 'Try adjusting your filters or search.'}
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
                  <th>{isRtl ? 'المشرف الحالي' : 'Current Teacher'}</th>
                  <th>{isRtl ? 'تعيين مشرف' : 'Assign Teacher'}</th>
                  <th className="w-16 text-center">{t('edit')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const loc = getLocationDisplay(s);
                  const teacherName = getTeacherName(s);
                  const teacherIdVal = getTeacherIdValue(s);
                  const isCompleted = s.status === 'completed';
                  const monthLabel = formatTrainingMonth(s.startDate, locale);
                  const initials = (s.userId?.name || '?').charAt(0).toUpperCase();
                  const daysText = Array.isArray(s.trainingDays) && s.trainingDays.length > 0
                    ? formatTrainingDays(s.trainingDays, locale)
                    : null;

                  return (
                    <tr key={s._id}>
                      <td>
                        <div className="flex items-start gap-3 min-w-[220px]">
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
                            <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{s.userId?.email}</p>
                            {daysText && (
                              <p className="text-[11px] font-medium text-[var(--accent)] mt-0.5 inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 shrink-0" />
                                <span>{daysText}</span>
                              </p>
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
                          {loc && (
                            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span className="break-words">{loc.city}{loc.region ? ` — ${loc.region}` : ''}</span>
                            </p>
                          )}
                        </div>
                      </td>

                      <td>
                        {teacherName ? (
                          <StatusBadge variant="indigo" icon={UserCheck}>
                            {teacherName}
                          </StatusBadge>
                        ) : (
                          <span className="text-xs italic text-[var(--text-muted)]">
                            {isRtl ? 'غير معين' : 'Unassigned'}
                          </span>
                        )}
                      </td>

                      <td className="min-w-[190px]">
                        <div className="flex items-center gap-2">
                          <select
                            className="form-control !min-h-[36px] !py-1.5 text-xs"
                            value={teacherIdVal}
                            onChange={(e) => assign(s._id, e.target.value)}
                            disabled={saving === s._id}
                          >
                            <option value="">{isRtl ? '— إلغاء التعيين —' : '— Unassign —'}</option>
                            {teachers.map((tc) => (
                              <option key={tc._id} value={tc._id}>{tc.name}</option>
                            ))}
                          </select>
                          {saving === s._id && <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)] shrink-0" />}
                        </div>
                      </td>

                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon btn-sm"
                          title={isRtl ? 'تعديل' : 'Edit'}
                          onClick={() => openEditModal(s)}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-[var(--border-light)] bg-[var(--bg-subtle)]/40 text-xs text-[var(--text-muted)]">
              {isRtl ? `عرض ${filtered.length} من ${students.length} طالب` : `Showing ${filtered.length} of ${students.length} students`}
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((s) => {
              const loc = getLocationDisplay(s);
              const teacherName = getTeacherName(s);
              const teacherIdVal = getTeacherIdValue(s);
              const isCompleted = s.status === 'completed';
              const monthLabel = formatTrainingMonth(s.startDate, locale);
              const initials = (s.userId?.name || '?').charAt(0).toUpperCase();
              const daysText = Array.isArray(s.trainingDays) && s.trainingDays.length > 0
                ? formatTrainingDays(s.trainingDays, locale)
                : null;

              return (
                <div key={s._id} className="card !p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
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
                        <p className="text-xs text-[var(--text-muted)] truncate">{s.userId?.email}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <StatusBadge variant={isCompleted ? 'indigo' : 'success'} className="text-[10px]">
                            {isCompleted ? (isRtl ? 'مكتمل' : 'Done') : (isRtl ? 'نشط' : 'Active')}
                          </StatusBadge>
                          {monthLabel && <StatusBadge variant="warning" className="text-[10px]">{monthLabel}</StatusBadge>}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="btn btn-secondary btn-icon btn-sm" onClick={() => openEditModal(s)}>
                      <Edit3 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-1.5 text-xs">
                    <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                      <span>{s.pharmacyName || (isRtl ? 'غير محدد' : 'Not set')}</span>
                    </p>
                    {loc && (
                      <p className="text-[var(--text-muted)] flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{loc.city}{loc.region ? ` — ${loc.region}` : ''}</span>
                      </p>
                    )}
                    {daysText && (
                      <p className="text-[var(--accent)] font-medium flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{daysText}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]">
                    {teacherName ? (
                      <StatusBadge variant="indigo" icon={UserCheck}>{teacherName}</StatusBadge>
                    ) : (
                      <span className="text-xs italic text-[var(--text-muted)]">{isRtl ? 'غير معين' : 'Unassigned'}</span>
                    )}
                    <select
                      className="form-control !min-h-[36px] !py-1 text-xs w-44"
                      value={teacherIdVal}
                      onChange={(e) => assign(s._id, e.target.value)}
                      disabled={saving === s._id}
                    >
                      <option value="">{isRtl ? '— تعيين مشرف —' : '— Assign —'}</option>
                      {teachers.map((tc) => (
                        <option key={tc._id} value={tc._id}>{tc.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Edit Student Modal */}
      <Modal
        open={!!editingStudent}
        onClose={() => setEditingStudent(null)}
        title={isRtl ? 'تعديل بيانات تدريب الطالب' : 'Edit Student Training Info'}
        icon={Edit3}
        size="md"
        zIndex={1100}
      >
        {editingStudent && (
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
            <div className="form-group">
              <label className="form-label">{t('fullNameLabel')}</label>
              <input
                type="text"
                className="form-control"
                required
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">{t('emailLabel')}</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('genderLabel')}</label>
                <select
                  className="form-control"
                  required
                  value={editForm.gender}
                  onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))}
                >
                  <option value="">{t('genderSelect')}</option>
                  <option value="male">{t('genderMale')}</option>
                  <option value="female">{t('genderFemale')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">{isRtl ? 'شهر التدريب' : 'Month of Training'}</label>
                <select className="form-control" value={getEditTrainingMonthValue()} onChange={handleEditTrainingMonthChange}>
                  <option value="">{isRtl ? 'اختر شهر التدريب...' : 'Select training month...'}</option>
                  <option value="july">{isRtl ? 'شهر السابع' : 'July'}</option>
                  <option value="august">{isRtl ? 'شهر الثامن' : 'August'}</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t('statusLabel')}</label>
                <select className="form-control" value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="active">{t('activeTraining')}</option>
                  <option value="completed">{t('completedHours')}</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'أيام التدريب' : 'Training Days'}</label>
              <div className="flex flex-wrap gap-2">
                {TRAINING_DAYS.map(({ key, ar, en }) => {
                  const sel = editForm.trainingDays.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setEditForm((p) => ({
                          ...p,
                          trainingDays: p.trainingDays.includes(key)
                            ? p.trainingDays.filter((d) => d !== key)
                            : [...p.trainingDays, key],
                        }))
                      }
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        sel
                          ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent-text)]'
                          : 'border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {isRtl ? ar : en}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">{isRtl ? 'الصيدلية / الموقع' : 'Pharmacy / Location'}</label>
                <select className="form-control" value={editForm.locationId} onChange={(e) => setEditForm((p) => ({ ...p, locationId: e.target.value }))}>
                  <option value="">{isRtl ? '— غير محدد —' : '— Select Location —'}</option>
                  {locations.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.city} — {l.name} {!l.isActive && (isRtl ? ' (غير نشط)' : ' (Inactive)')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t('roleTeacher')}</label>
                <select className="form-control" value={editForm.teacherId} onChange={(e) => setEditForm((p) => ({ ...p, teacherId: e.target.value }))}>
                  <option value="">{isRtl ? '— غير معين —' : '— Unassigned —'}</option>
                  {teachers.map((tc) => (
                    <option key={tc._id} value={tc._id}>{tc.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border-light)]">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingStudent(null)}>
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving === editingStudent._id}>
                {saving === editingStudent._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span>{saving === editingStudent._id ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : t('saveProfile')}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
