'use client';
import { useEffect, useState, useMemo } from 'react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import { useTranslation } from '@/context/LanguageContext';
import PageHeader from '@/components/ui/PageHeader';
import StatusBadge from '@/components/ui/StatusBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { getTrainingMonthKey } from '@/utils/trainingFormat';
import {
  ArrowLeftRight,
  UserCheck,
  MapPin,
  Building2,
  GraduationCap,
  Lock,
  ClipboardList,
  Loader2,
  Check,
} from 'lucide-react';

export default function StudentDistribution() {
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [checkedStudents, setCheckedStudents] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('');

  // Confirmation modal states
  const [releaseTarget, setReleaseTarget] = useState(null); // { studentId, studentName, currentTeacherName }
  const [releasing, setReleasing] = useState(false);
  const [applyConfirmUpdates, setApplyConfirmUpdates] = useState(null);

  const getStudentLocationId = (s) => {
    if (!s.locationId) return '';
    if (typeof s.locationId === 'object') return String(s.locationId._id || '');
    return String(s.locationId);
  };

  const getStudentTeacherId = (s) => {
    if (!s.teacherId) return '';
    if (typeof s.teacherId === 'object') return String(s.teacherId._id || '');
    return String(s.teacherId);
  };

  const filteredStudents = useMemo(() => {
    let result = students;
    if (monthFilter) {
      result = result.filter((s) => getTrainingMonthKey(s.startDate) === monthFilter);
    }
    if (assignmentFilter) {
      if (assignmentFilter === 'assigned') {
        result = result.filter((s) => !!getStudentTeacherId(s));
      } else if (assignmentFilter === 'unassigned') {
        result = result.filter((s) => !getStudentTeacherId(s));
      }
    }
    return result;
  }, [students, monthFilter, assignmentFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, sRes, lRes] = await Promise.all([
        api.teachers.list(),
        api.students.list({ limit: 10000, includeAvatar: false }),
        api.locations.list({ all: true }),
      ]);
      setTeachers(tRes.teachers || []);
      setStudents(sRes.students || []);
      setLocations(lRes.locations || []);
      return { teachers: tRes.teachers || [], students: sRes.students || [] };
    } catch (err) {
      toast.error(isRtl ? 'فشل تحميل البيانات' : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const studentCountByPharmacy = useMemo(() => {
    const counts = {};
    filteredStudents.forEach((s) => {
      const locId = getStudentLocationId(s);
      if (locId) counts[locId] = (counts[locId] || 0) + 1;
    });
    return counts;
  }, [filteredStudents]);

  const locationsByCity = useMemo(() => {
    const groups = {};
    locations.forEach((loc) => {
      if (!loc.isActive) return;
      if (monthFilter || assignmentFilter) {
        const studentCount = studentCountByPharmacy[loc._id] || 0;
        if (studentCount === 0) return;
      }
      const city = loc.city || (isRtl ? 'غير محدد' : 'Unspecified');
      if (!groups[city]) groups[city] = [];
      groups[city].push(loc);
    });
    return groups;
  }, [locations, isRtl, monthFilter, assignmentFilter, studentCountByPharmacy]);

  const teacherStats = useMemo(() => {
    const stats = {};
    filteredStudents.forEach((s) => {
      const tId = getStudentTeacherId(s);
      if (tId) stats[tId] = (stats[tId] || 0) + 1;
    });
    return stats;
  }, [filteredStudents]);

  const recomputePrechecked = (teacherObj, list) => {
    if (!teacherObj) {
      setCheckedStudents(new Set());
      return;
    }
    const prechecked = new Set();
    list.forEach((s) => {
      if (getStudentTeacherId(s) === teacherObj._id) {
        prechecked.add(s._id);
      }
    });
    setCheckedStudents(prechecked);
  };

  const selectTeacher = (teacher) => {
    setSelectedTeacher(teacher);
    recomputePrechecked(teacher, filteredStudents);
  };

  const handleMonthFilterChange = (val) => {
    setMonthFilter(val);
    let nextFiltered = students;
    if (val) nextFiltered = nextFiltered.filter((s) => getTrainingMonthKey(s.startDate) === val);
    if (assignmentFilter === 'assigned') nextFiltered = nextFiltered.filter((s) => !!getStudentTeacherId(s));
    else if (assignmentFilter === 'unassigned') nextFiltered = nextFiltered.filter((s) => !getStudentTeacherId(s));
    recomputePrechecked(selectedTeacher, nextFiltered);
  };

  const handleAssignmentFilterChange = (val) => {
    setAssignmentFilter(val);
    let nextFiltered = students;
    if (monthFilter) nextFiltered = nextFiltered.filter((s) => getTrainingMonthKey(s.startDate) === monthFilter);
    if (val === 'assigned') nextFiltered = nextFiltered.filter((s) => !!getStudentTeacherId(s));
    else if (val === 'unassigned') nextFiltered = nextFiltered.filter((s) => !getStudentTeacherId(s));
    recomputePrechecked(selectedTeacher, nextFiltered);
  };

  const handleToggleStudent = (studentId) => {
    setCheckedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const handleTogglePharmacy = (eligibleStudents) => {
    const allChecked = eligibleStudents.every((s) => checkedStudents.has(s._id));
    setCheckedStudents((prev) => {
      const next = new Set(prev);
      eligibleStudents.forEach((s) => {
        if (allChecked) next.delete(s._id);
        else next.add(s._id);
      });
      return next;
    });
  };

  const handleToggleCity = (cityPharmacies) => {
    const cityEligibleStudents = [];
    cityPharmacies.forEach((loc) => {
      const locStudents = filteredStudents.filter((s) => getStudentLocationId(s) === loc._id);
      const eligible = locStudents.filter(
        (s) => !getStudentTeacherId(s) || getStudentTeacherId(s) === selectedTeacher._id
      );
      cityEligibleStudents.push(...eligible);
    });

    const allChecked = cityEligibleStudents.every((s) => checkedStudents.has(s._id));
    setCheckedStudents((prev) => {
      const next = new Set(prev);
      cityEligibleStudents.forEach((s) => {
        if (allChecked) next.delete(s._id);
        else next.add(s._id);
      });
      return next;
    });
  };

  const executeReleaseStudent = async () => {
    if (!releaseTarget) return;
    const { studentId, studentName } = releaseTarget;
    setReleasing(true);
    try {
      await api.students.update(studentId, { teacherId: null });
      toast.success(
        isRtl
          ? `تم إلغاء تعيين الطالب ${studentName} بنجاح.`
          : `Successfully unassigned ${studentName}.`
      );
      setReleaseTarget(null);
      const data = await loadData();
      if (selectedTeacher) {
        const latestTeachers = data?.teachers || teachers;
        const latestStudents = data?.students || students;
        const updatedTeacher = latestTeachers.find((tc) => tc._id === selectedTeacher._id) || selectedTeacher;
        setSelectedTeacher(updatedTeacher);

        let nextFiltered = latestStudents;
        if (monthFilter) nextFiltered = nextFiltered.filter((s) => getTrainingMonthKey(s.startDate) === monthFilter);
        if (assignmentFilter === 'assigned') nextFiltered = nextFiltered.filter((s) => !!getStudentTeacherId(s));
        else if (assignmentFilter === 'unassigned') nextFiltered = nextFiltered.filter((s) => !getStudentTeacherId(s));
        recomputePrechecked(updatedTeacher, nextFiltered);
      }
    } catch {
      toast.error(isRtl ? 'فشل إلغاء تعيين الطالب' : 'Failed to unassign student');
    } finally {
      setReleasing(false);
    }
  };

  const handleApplyDistribution = () => {
    if (!selectedTeacher) return;

    const updates = [];
    filteredStudents.forEach((s) => {
      const currentTeacherId = getStudentTeacherId(s);
      const isEligible = !currentTeacherId || currentTeacherId === selectedTeacher._id;
      if (isEligible) {
        if (checkedStudents.has(s._id)) {
          if (currentTeacherId !== selectedTeacher._id) {
            updates.push({ studentId: s._id, teacherId: selectedTeacher._id });
          }
        } else {
          if (currentTeacherId === selectedTeacher._id) {
            updates.push({ studentId: s._id, teacherId: null });
          }
        }
      }
    });

    if (updates.length === 0) {
      toast(isRtl ? 'لم يتم إجراء أي تغييرات.' : 'No changes were made.');
      return;
    }
    setApplyConfirmUpdates(updates);
  };

  const executeApplyDistribution = async () => {
    if (!selectedTeacher || !applyConfirmUpdates) return;
    const updates = applyConfirmUpdates;
    setApplying(true);
    try {
      await Promise.all(
        updates.map((upd) => api.students.update(upd.studentId, { teacherId: upd.teacherId }))
      );

      toast.success(
        isRtl
          ? `تم تطبيق التوزيع بنجاح! تم تحديث ${updates.length} طالب.`
          : `Distribution applied successfully! Updated ${updates.length} student(s).`
      );
      setApplyConfirmUpdates(null);

      const data = await loadData();
      const latestTeachers = data?.teachers || teachers;
      const latestStudents = data?.students || students;
      const updatedTeacher = latestTeachers.find((tc) => tc._id === selectedTeacher._id) || selectedTeacher;
      setSelectedTeacher(updatedTeacher);

      let nextFiltered = latestStudents;
      if (monthFilter) nextFiltered = nextFiltered.filter((s) => getTrainingMonthKey(s.startDate) === monthFilter);
      if (assignmentFilter === 'assigned') nextFiltered = nextFiltered.filter((s) => !!getStudentTeacherId(s));
      else if (assignmentFilter === 'unassigned') nextFiltered = nextFiltered.filter((s) => !getStudentTeacherId(s));
      recomputePrechecked(updatedTeacher, nextFiltered);
    } catch {
      toast.error(isRtl ? 'حدث خطأ أثناء حفظ التوزيع' : 'An error occurred while saving distribution');
    } finally {
      setApplying(false);
    }
  };

  const filteredTeachers = useMemo(() => {
    return teachers.filter(
      (tc) =>
        tc.name?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        tc.profile?.specialty?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        tc.profile?.department?.toLowerCase().includes(teacherSearch.toLowerCase())
    );
  }, [teachers, teacherSearch]);

  const affectedStudentsList = useMemo(() => {
    if (!selectedTeacher) return [];
    return filteredStudents.filter((s) => checkedStudents.has(s._id));
  }, [filteredStudents, selectedTeacher, checkedStudents]);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('sideDistribution')}
        description={
          isRtl
            ? 'توزيع وتعيين المشرفين الأكاديميين على الطلاب بشكل جماعي بناءً على مواقع صيدليات التدريب.'
            : 'Bulk assign academic supervisors to students based on training pharmacy locations.'
        }
        icon={ArrowLeftRight}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              className="form-control w-44"
              value={monthFilter}
              onChange={(e) => handleMonthFilterChange(e.target.value)}
              aria-label={isRtl ? 'شهر التدريب' : 'Training Month'}
            >
              <option value="">{isRtl ? 'كل شهور التدريب' : 'All Training Months'}</option>
              <option value="july">{isRtl ? 'شهر السابع' : 'July (Month 7)'}</option>
              <option value="august">{isRtl ? 'شهر الثامن' : 'August (Month 8)'}</option>
            </select>

            <select
              className="form-control w-44"
              value={assignmentFilter}
              onChange={(e) => handleAssignmentFilterChange(e.target.value)}
              aria-label={isRtl ? 'حالة التعيين' : 'Assignment Status'}
            >
              <option value="">{isRtl ? 'كل الطلاب' : 'All Students'}</option>
              <option value="assigned">{isRtl ? 'معين' : 'Assigned'}</option>
              <option value="unassigned">{isRtl ? 'غير معين' : 'Unassigned'}</option>
            </select>
          </div>
        }
      />

      {/* Supervisors Table Panel */}
      <div className="card !p-0 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border-light)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {isRtl ? 'قائمة المشرفين' : 'Supervisors List'}
          </h3>
          <SearchInput
            className="w-full sm:w-72"
            placeholder={isRtl ? 'البحث عن مشرف...' : 'Search supervisor...'}
            value={teacherSearch}
            onChange={setTeacherSearch}
          />
        </div>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th className="w-12 text-center">#</th>
                <th>{isRtl ? 'الاسم' : 'Name'}</th>
                <th>{isRtl ? 'القسم' : 'Department'}</th>
                <th>{isRtl ? 'التخصص' : 'Specialty'}</th>
                <th className="text-center">{isRtl ? 'الطلاب المعينون' : 'Assigned Students'}</th>
                <th className="text-end">{isRtl ? 'الإجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[var(--text-muted)]">
                    {isRtl ? 'لا يوجد مشرفين مطابقين للبحث.' : 'No matching supervisors.'}
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher, idx) => {
                  const isSelected = selectedTeacher?._id === teacher._id;
                  const assignedCount = teacherStats[teacher._id] || 0;
                  return (
                    <tr
                      key={teacher._id}
                      onClick={() => selectTeacher(teacher)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[var(--accent-dim)]' : ''
                      }`}
                    >
                      <td className="text-center text-[var(--text-muted)] tabular-nums">{idx + 1}</td>
                      <td>
                        <div className="flex items-center gap-2.5 font-semibold text-[var(--text-primary)]">
                          <UserCheck className="h-4 w-4 text-[var(--accent)] shrink-0" />
                          <span>{teacher.name}</span>
                        </div>
                      </td>
                      <td className="text-sm text-[var(--text-secondary)]">{teacher.profile?.department || '—'}</td>
                      <td className="text-sm text-[var(--text-secondary)]">{teacher.profile?.specialty || '—'}</td>
                      <td className="text-center">
                        <StatusBadge variant={assignedCount > 0 ? 'indigo' : 'neutral'}>
                          {assignedCount} {isRtl ? 'طالب' : 'students'}
                        </StatusBadge>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className={`btn btn-sm min-w-[84px] ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                          <span>{isSelected ? (isRtl ? 'محدد' : 'Selected') : (isRtl ? 'تحديد' : 'Select')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Distribution Workspace */}
      {!selectedTeacher ? (
        <div className="card">
          <EmptyState
            icon={ArrowLeftRight}
            title={t('distribSelectTeacherPrompt')}
            description={
              isRtl
                ? 'اختر مشرفاً من الجدول أعلاه لعرض وتوزيع الصيدليات والمواقع الطلابية الخاصة به.'
                : 'Select a supervisor from the table above to manage and distribute their student pharmacies and locations.'
            }
          />
        </div>
      ) : (
        <div className="card space-y-6">
          {/* Selected Teacher Banner */}
          <div className="flex items-center gap-4 rounded-xl border border-indigo-500/25 bg-[var(--accent-dim)] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white font-extrabold text-lg">
              {selectedTeacher.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h4 className="text-base font-bold text-[var(--text-primary)]">
                {isRtl ? `توزيع الصيدليات للمشرف: ${selectedTeacher.name}` : `Distribution for Supervisor: ${selectedTeacher.name}`}
              </h4>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {selectedTeacher.profile?.department || (isRtl ? 'لا يوجد قسم' : 'No department')}
              </p>
            </div>
          </div>

          {/* Cities & Pharmacies Tree */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[var(--text-primary)] pb-2 border-b border-[var(--border-light)]">
              {t('distribLocations')}
            </h3>

            {Object.keys(locationsByCity).length === 0 ? (
              <EmptyState
                icon={MapPin}
                title={isRtl ? 'لا توجد مواقع نشطة مضافة في النظام.' : 'No active locations in the system.'}
              />
            ) : (
              Object.keys(locationsByCity)
                .sort()
                .map((city) => {
                  const cityPharmacies = locationsByCity[city];
                  const cityEligibleStudents = [];
                  cityPharmacies.forEach((loc) => {
                    const locStudents = filteredStudents.filter((s) => getStudentLocationId(s) === loc._id);
                    const eligible = locStudents.filter(
                      (s) => !getStudentTeacherId(s) || getStudentTeacherId(s) === selectedTeacher._id
                    );
                    cityEligibleStudents.push(...eligible);
                  });

                  const allCityChecked =
                    cityEligibleStudents.length > 0 && cityEligibleStudents.every((s) => checkedStudents.has(s._id));
                  const someCityChecked =
                    cityEligibleStudents.some((s) => checkedStudents.has(s._id)) && !allCityChecked;
                  const cityCheckedCount = cityEligibleStudents.filter((s) => checkedStudents.has(s._id)).length;

                  return (
                    <div
                      key={city}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] overflow-hidden"
                    >
                      {/* City Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                        <label className="inline-flex items-center gap-2.5 font-bold text-sm text-[var(--text-primary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allCityChecked}
                            ref={(el) => {
                              if (el) el.indeterminate = someCityChecked;
                            }}
                            onChange={() => handleToggleCity(cityPharmacies)}
                            className="h-4.5 w-4.5 rounded accent-indigo-600 cursor-pointer"
                          />
                          <MapPin className="h-4 w-4 text-[var(--accent)]" />
                          <span>{city}</span>
                        </label>
                        <StatusBadge variant="neutral">
                          {cityCheckedCount} {isRtl ? 'طالب محدد' : 'students selected'}
                        </StatusBadge>
                      </div>

                      {/* Pharmacies */}
                      <div className="p-3 sm:p-4 space-y-2.5">
                        {cityPharmacies.map((loc) => {
                          const studentCount = studentCountByPharmacy[loc._id] || 0;
                          const locStudents = filteredStudents.filter((s) => getStudentLocationId(s) === loc._id);
                          const eligibleStudents = locStudents.filter(
                            (s) => !getStudentTeacherId(s) || getStudentTeacherId(s) === selectedTeacher._id
                          );
                          const isPharmacyChecked =
                            eligibleStudents.length > 0 && eligibleStudents.every((s) => checkedStudents.has(s._id));
                          const isPharmacySomeChecked =
                            eligibleStudents.some((s) => checkedStudents.has(s._id)) && !isPharmacyChecked;

                          return (
                            <div
                              key={loc._id}
                              className={`rounded-xl border p-3 transition-colors space-y-2.5 ${
                                isPharmacyChecked
                                  ? 'border-[var(--accent)] bg-[var(--accent-dim)]/30'
                                  : 'border-[var(--border-light)] bg-[var(--bg-card)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isPharmacyChecked}
                                    ref={(el) => {
                                      if (el) el.indeterminate = isPharmacySomeChecked;
                                    }}
                                    onChange={() => handleTogglePharmacy(eligibleStudents)}
                                    className="h-4 w-4 rounded accent-indigo-600 cursor-pointer shrink-0"
                                  />
                                  <Building2 className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                                  <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                                    {loc.name}
                                  </span>
                                </label>
                                <StatusBadge variant={studentCount > 0 ? 'success' : 'neutral'}>
                                  {studentCount} {isRtl ? 'طالب' : 'students'}
                                </StatusBadge>
                              </div>

                              {locStudents.length > 0 && (
                                <div className="ms-6 rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-subtle)]/60 p-2.5 space-y-2">
                                  {locStudents.map((st) => {
                                    const stTeacherId = getStudentTeacherId(st);
                                    const stTeacherName = st.teacherId?.name || st.teacherId || '';
                                    const isSelfAssigned = stTeacherId === selectedTeacher._id;
                                    const isEligible = !stTeacherId || isSelfAssigned;

                                    let statusText = isRtl ? 'غير معين' : 'Unassigned';
                                    if (isSelfAssigned) statusText = isRtl ? 'معين لديك' : 'Assigned to you';
                                    else if (stTeacherId) statusText = isRtl ? `معين لـ ${stTeacherName}` : `Assigned to ${stTeacherName}`;

                                    return (
                                      <div
                                        key={st._id}
                                        className={`flex flex-wrap items-center justify-between gap-2 py-1 ${
                                          isEligible ? '' : 'opacity-80'
                                        }`}
                                      >
                                        <label
                                          className={`flex items-center gap-2.5 flex-1 min-w-0 ${
                                            isEligible ? 'cursor-pointer' : 'cursor-default'
                                          }`}
                                        >
                                          {isEligible ? (
                                            <input
                                              type="checkbox"
                                              checked={checkedStudents.has(st._id)}
                                              onChange={() => handleToggleStudent(st._id)}
                                              className="h-4 w-4 rounded accent-indigo-600 cursor-pointer shrink-0"
                                            />
                                          ) : (
                                            <Lock className="h-4 w-4 text-amber-500 shrink-0" />
                                          )}
                                          <GraduationCap className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                                          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                                            {st.userId?.name || '—'} {st.pharmacyName ? `(${st.pharmacyName})` : ''}
                                          </span>
                                        </label>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <StatusBadge
                                            variant={isSelfAssigned ? 'indigo' : stTeacherId ? 'warning' : 'neutral'}
                                            className="text-[11px]"
                                          >
                                            {statusText}
                                          </StatusBadge>
                                          {stTeacherId && !isSelfAssigned && (
                                            <button
                                              type="button"
                                              className="btn btn-danger btn-sm !py-1 !px-2 !text-[11px]"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setReleaseTarget({
                                                  studentId: st._id,
                                                  studentName: st.userId?.name,
                                                  currentTeacherName: stTeacherName,
                                                });
                                              }}
                                            >
                                              {isRtl ? 'إلغاء التعيين القديم' : 'Release Old'}
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
            )}
          </div>

          {/* Affected Students Preview */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
              <ClipboardList className="h-4 w-4 text-[var(--accent)]" />
              <span>{t('distribAffectedStudents')}</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {isRtl
                ? `سيتم ربط ${affectedStudentsList.length} طالب بالمشرف المختار (الطلاب المحددون فقط).`
                : `${affectedStudentsList.length} student(s) will be assigned to the selected supervisor (selected students only).`}
            </p>
            {affectedStudentsList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {affectedStudentsList.map((st) => (
                  <span
                    key={st._id}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {st.userId?.name} {st.pharmacyName ? `(${st.pharmacyName})` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => selectTeacher(selectedTeacher)}
              disabled={applying}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary min-w-[160px]"
              onClick={handleApplyDistribution}
              disabled={applying || checkedStudents.size === 0}
            >
              {applying && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{applying ? (isRtl ? 'جاري الحفظ...' : 'Applying...') : t('distribSaveBtn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Release Student Confirm */}
      <ConfirmDialog
        open={!!releaseTarget}
        onClose={() => setReleaseTarget(null)}
        onConfirm={executeReleaseStudent}
        loading={releasing}
        title={isRtl ? 'إلغاء تعيين الطالب' : 'Unassign Student'}
        message={
          releaseTarget
            ? isRtl
              ? `هل أنت متأكد من إلغاء تعيين الطالب ${releaseTarget.studentName} من المشرف ${releaseTarget.currentTeacherName || 'السابق'}؟`
              : `Are you sure you want to unassign ${releaseTarget.studentName} from supervisor ${releaseTarget.currentTeacherName || 'previous'}?`
            : ''
        }
        confirmText={isRtl ? 'إلغاء التعيين' : 'Unassign'}
        cancelText={t('cancel')}
      />

      {/* Apply Distribution Confirm */}
      <ConfirmDialog
        open={!!applyConfirmUpdates}
        onClose={() => setApplyConfirmUpdates(null)}
        onConfirm={executeApplyDistribution}
        loading={applying}
        tone="primary"
        title={t('distribSaveBtn')}
        message={
          applyConfirmUpdates && selectedTeacher
            ? isRtl
              ? `سيتم تحديث تعيين ${applyConfirmUpdates.length} طالب للمشرف ${selectedTeacher.name}. هل أنت متأكد؟`
              : `This will update the assignment of ${applyConfirmUpdates.length} student(s) for supervisor ${selectedTeacher.name}. Are you sure?`
            : ''
        }
        confirmText={t('distribSaveBtn')}
        cancelText={t('cancel')}
      />
    </div>
  );
}
