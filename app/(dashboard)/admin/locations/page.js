'use client';
import { useEffect, useState, useMemo } from 'react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import { useTranslation } from '@/context/LanguageContext';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/ui/PageHeader';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { MapPin, Plus, Edit3, GitMerge, Trash2, ArrowDown, Loader2, Save } from 'lucide-react';

export default function AdminLocations() {
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', city: '', region: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Delete / Merge confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [mergeSource, setMergeSource] = useState(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeConfirmOpen, setMergeConfirmOpen] = useState(false);
  const [merging, setMerging] = useState(false);

  const load = async () => {
    try {
      const data = await api.locations.list();
      const locList = data.locations || [];

      const { data: studentLocs, error: studentError } = await supabase
        .from('students')
        .select('location_id');

      if (studentError) throw studentError;

      const counts = {};
      (studentLocs || []).forEach((s) => {
        if (s.location_id) {
          counts[s.location_id] = (counts[s.location_id] || 0) + 1;
        }
      });

      const mapped = locList.map((l) => ({
        ...l,
        studentCount: counts[l._id] || 0,
      }));

      setLocations(mapped);
    } catch (err) {
      console.error('Error loading locations:', err);
    } finally {
      setLoading(false);
    }
  };

  const sortedLocations = useMemo(() => {
    let filtered = [...locations];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (l) => (l.name && l.name.toLowerCase().includes(q)) || (l.city && l.city.toLowerCase().includes(q))
      );
    }
    if (filterType === 'selected') filtered = filtered.filter((l) => l.studentCount > 0);
    else if (filterType === 'unselected') filtered = filtered.filter((l) => l.studentCount === 0);

    return filtered.sort((a, b) => {
      const cityCompare = (a.city || '').localeCompare(b.city || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' });
      if (cityCompare !== 0) return cityCompare;
      return (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' });
    });
  }, [locations, locale, filterType, search]);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, []);

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', city: '', region: '' });
    setModal(true);
  };

  const openEdit = (loc) => {
    setEditItem(loc);
    setForm({ name: loc.name, city: loc.city, region: '' });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await api.locations.update(editItem._id, form);
        toast.success(isRtl ? 'تم تحديث الموقع بنجاح' : 'Location updated');
      } else {
        await api.locations.create(form);
        toast.success(isRtl ? 'تم إضافة الموقع بنجاح' : 'Location added');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.locations.delete(deleteTarget._id);
      toast.success(isRtl ? 'تم حذف الموقع بنجاح' : 'Location deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const openMerge = (loc) => {
    setMergeSource(loc);
    setMergeTargetId('');
  };

  const requestMergeConfirm = () => {
    if (!mergeTargetId) return;
    if (mergeTargetId === mergeSource._id) {
      toast.error(isRtl ? 'لا يمكن دمج الموقع مع نفسه' : 'Cannot merge a location with itself');
      return;
    }
    setMergeConfirmOpen(true);
  };

  const executeMerge = async () => {
    if (!mergeSource || !mergeTargetId) return;
    setMerging(true);
    try {
      const { error: reassignError } = await supabase
        .from('students')
        .update({ location_id: mergeTargetId })
        .eq('location_id', mergeSource._id);
      if (reassignError) throw reassignError;

      const { error: deleteError } = await supabase
        .from('locations')
        .delete()
        .eq('id', mergeSource._id);
      if (deleteError) throw deleteError;

      toast.success(
        isRtl
          ? 'تم الدمج بنجاح! جميع الطلاب انتقلوا إلى الموقع الجديد.'
          : 'Merge successful! All students moved to the target location.'
      );

      setMergeConfirmOpen(false);
      setMergeSource(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMerging(false);
    }
  };

  const targetLoc = locations.find((l) => l._id === mergeTargetId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('sideLocations')}
        description={isRtl ? 'إدارة مواقع صيدليات التدريب' : 'Manage training pharmacy locations'}
        icon={MapPin}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>{t('addLocation')}</span>
          </button>
        }
      />

      {/* Toolbar */}
      <div className="card !p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={isRtl ? 'بحث باسم الموقع أو المدينة...' : 'Search by location or city...'}
            className="flex-1 max-w-md"
          />

          <div className="flex items-center gap-2">
            <select
              className="form-control w-full sm:w-48"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">{isRtl ? 'جميع المواقع' : 'All Locations'}</option>
              <option value="selected">{isRtl ? 'المواقع المختارة' : 'Selected Locations'}</option>
              <option value="unselected">{isRtl ? 'المواقع غير المختارة' : 'Unselected'}</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : sortedLocations.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={MapPin}
            title={
              search
                ? (isRtl ? 'لم يتم العثور على مواقع مطابقة للبحث.' : 'No matching locations found.')
                : (isRtl ? 'لا توجد مواقع بعد.' : 'No locations yet.')
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block table-wrapper shadow-[var(--shadow-sm)]">
            <table>
              <thead>
                <tr>
                  <th className="w-14 text-center">#</th>
                  <th>{t('cityLabel')}</th>
                  <th>{isRtl ? 'موقع الصيدلية' : 'Pharmacy Location'}</th>
                  <th className="text-center">{isRtl ? 'عدد الطلبة' : 'Students'}</th>
                  <th className="text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {sortedLocations.map((l, i) => (
                  <tr key={l._id}>
                    <td className="text-center text-[var(--text-muted)] tabular-nums">{i + 1}</td>
                    <td className="text-[var(--text-secondary)]">{l.city}</td>
                    <td className="font-semibold text-[var(--text-primary)]">{l.name}</td>
                    <td className="text-center">
                      <StatusBadge variant={l.studentCount > 0 ? 'success' : 'neutral'}>
                        {l.studentCount}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(l)}>
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm text-indigo-600 dark:text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/10"
                          onClick={() => openMerge(l)}
                          title={isRtl ? 'دمج مع موقع آخر' : 'Merge into another location'}
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'دمج' : 'Merge'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm btn-icon"
                          onClick={() => setDeleteTarget(l)}
                          aria-label={t('delete')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {sortedLocations.map((l, i) => (
              <div key={l._id} className="card !p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[var(--text-muted)] font-semibold">#{i + 1} · {l.city}</span>
                    <p className="font-bold text-sm text-[var(--text-primary)] mt-0.5">{l.name}</p>
                  </div>
                  <StatusBadge variant={l.studentCount > 0 ? 'success' : 'neutral'}>
                    {l.studentCount} {isRtl ? 'طالب' : 'students'}
                  </StatusBadge>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-light)]">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(l)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm text-indigo-600 dark:text-indigo-400"
                    onClick={() => openMerge(l)}
                  >
                    <GitMerge className="h-3.5 w-3.5" />
                    <span>{isRtl ? 'دمج' : 'Merge'}</span>
                  </button>
                  <button type="button" className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteTarget(l)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editItem ? t('editLocation') : t('addLocation')}
        icon={MapPin}
        size="sm"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">{t('cityLabel')} *</label>
            <input
              className="form-control"
              placeholder={isRtl ? 'مثال: الموصل' : 'e.g. Mosul'}
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isRtl ? 'موقع الصيدلية' : 'Pharmacy Location'} *</label>
            <input
              className="form-control"
              placeholder={isRtl ? 'مثال: حي الزهور' : 'e.g. Al-Zuhour'}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border-light)]">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal(false)}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>
                {saving
                  ? (isRtl ? 'جاري الحفظ...' : 'Saving...')
                  : editItem
                    ? (isRtl ? 'تعديل' : 'Update')
                    : t('addLocation')}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Merge Modal */}
      <Modal
        open={!!mergeSource}
        onClose={() => !merging && setMergeSource(null)}
        title={isRtl ? 'دمج الموقع المكرر' : 'Merge Duplicate Location'}
        icon={GitMerge}
        size="md"
        zIndex={1200}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMergeSource(null)} disabled={merging}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={requestMergeConfirm}
              disabled={!mergeTargetId || merging}
            >
              <GitMerge className="h-4 w-4" />
              <span>{isRtl ? 'تأكيد الدمج' : 'Confirm Merge'}</span>
            </button>
          </>
        }
      >
        {mergeSource && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-4">
              <p className="text-xs font-semibold text-rose-500 mb-1">
                {isRtl ? 'الموقع المكرر (سيُحذف)' : 'Duplicate to remove'}
              </p>
              <p className="font-bold text-[var(--text-primary)]">{mergeSource.name}</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {mergeSource.city} · {isRtl ? `${mergeSource.studentCount} طالب` : `${mergeSource.studentCount} student(s)`}
              </p>
            </div>

            <div className="flex justify-center text-[var(--text-muted)]">
              <ArrowDown className="h-5 w-5" />
            </div>

            <div className="form-group">
              <label className="form-label">
                {isRtl ? 'اختر الموقع الصحيح (سيتم الاحتفاظ به)' : 'Select the correct location to keep'}
              </label>
              <select
                className="form-control"
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
              >
                <option value="">{isRtl ? '— اختر الموقع —' : '— Select location —'}</option>
                {locations
                  .filter((l) => l._id !== mergeSource._id)
                  .sort((a, b) => (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en'))
                  .map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.name} — {l.city} ({l.studentCount} {isRtl ? 'طالب' : 'students'})
                    </option>
                  ))}
              </select>
            </div>

            {mergeTargetId && (
              <div className="alert alert-success text-xs sm:text-sm">
                <span>
                  {isRtl
                    ? `سيتم نقل ${mergeSource.studentCount} طالب إلى الموقع المختار، ثم يُحذف الموقع المكرر تلقائياً.`
                    : `${mergeSource.studentCount} student(s) will be moved to the selected location, then the duplicate will be removed.`}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        loading={deleting}
        title={isRtl ? 'حذف الموقع' : 'Delete Location'}
        message={
          deleteTarget
            ? isRtl
              ? `هل تريد حذف "${deleteTarget.name}"؟`
              : `Delete "${deleteTarget.name}"?`
            : ''
        }
        confirmText={t('delete')}
        cancelText={t('cancel')}
      />

      {/* Merge Confirm */}
      <ConfirmDialog
        open={mergeConfirmOpen}
        onClose={() => setMergeConfirmOpen(false)}
        onConfirm={executeMerge}
        loading={merging}
        title={isRtl ? 'تأكيد الدمج النهائي' : 'Confirm Location Merge'}
        message={
          mergeSource && targetLoc
            ? isRtl
              ? `سيتم نقل ${mergeSource.studentCount} طالب من "${mergeSource.name}" إلى "${targetLoc.name}" ثم حذف الموقع المكرر نهائياً. هل أنت متأكد؟`
              : `Move ${mergeSource.studentCount} student(s) from "${mergeSource.name}" to "${targetLoc.name}" and permanently delete the duplicate. Confirm?`
            : ''
        }
        confirmText={isRtl ? 'دمج وحذف المكرر' : 'Merge & Delete'}
        cancelText={t('cancel')}
      />
    </div>
  );
}
