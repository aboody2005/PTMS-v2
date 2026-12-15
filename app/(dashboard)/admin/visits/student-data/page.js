'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import {
  Database,
  Users,
  CheckCircle2,
  Clock,
  PieChart,
  Search,
  Trash2,
  RefreshCw,
  Download,
  Upload,
  Plus,
  Edit3,
  FileUp,
  Info,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

function parseFileNames(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const names = [];
  for (const line of lines) {
    const cols = line.split(',').map((c) => c.replace(/^["']|["']$/g, '').trim());
    const best = cols
      .filter((c) => c && isNaN(Number(c)))
      .sort((a, b) => b.length - a.length)[0];
    if (best) names.push(best);
  }
  return names;
}

function ProgressBar({ value }) {
  const pct = Math.min(100, Math.max(0, value));
  const barClass = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="w-full h-2.5 rounded-full bg-[var(--border)] overflow-hidden mt-2">
      <div
        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function StudentDataPage() {
  const { locale } = useTranslation();
  const { getToken } = useAuth();
  const ar = locale === 'ar';

  const authHeaders = useCallback(async () => {
    const token = await getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [getToken]);

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [selected, setSelected] = useState(new Set());

  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [importModal, setImportModal] = useState(false);

  const [addName, setAddName] = useState('');
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);

  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/official-students', { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStudents(data.students || []);
    } catch {
      if (!silent) toast.error(ar ? 'فشل تحميل بيانات الطلبة' : 'Failed to load student data');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [ar, authHeaders]);

  useEffect(() => {
    const init = async () => {
      await load();
      try {
        const headers = await authHeaders();
        await fetch('/api/official-students/sync', { headers });
        await load({ silent: true });
      } catch { }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalCount = students.length;
  const registeredCount = students.filter((s) => s.is_registered).length;
  const remainingCount = totalCount - registeredCount;
  const percentage = totalCount > 0 ? Math.round((registeredCount / totalCount) * 100) : 0;

  const filtered = students
    .filter((s) => {
      const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === 'all' ? true : filter === 'registered' ? s.is_registered : !s.is_registered;
      return matchSearch && matchFilter;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'ar');
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name, 'ar');
      if (sortBy === 'status_reg') return (b.is_registered ? 1 : 0) - (a.is_registered ? 1 : 0);
      if (sortBy === 'status_not') return (a.is_registered ? 1 : 0) - (b.is_registered ? 1 : 0);
      return 0;
    });

  const allFilteredSelected = filtered.length > 0 && filtered.every((s) => selected.has(s.id));

  const toggleSelect = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach((s) => next.delete(s.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach((s) => next.add(s.id));
        return next;
      });
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const names = addName.split('\n').map((n) => n.trim()).filter(Boolean);
    if (names.length === 0) return toast.error(ar ? 'أدخل اسماً واحداً على الأقل' : 'Enter at least one name');
    setSaving(true);
    try {
      const ah = await authHeaders();
      if (names.length === 1) {
        const res = await fetch('/api/official-students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...ah },
          body: JSON.stringify({ name: names[0] }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        toast.success(ar ? 'تمت الإضافة بنجاح' : 'Student added');
      } else {
        const res = await fetch('/api/official-students/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...ah },
          body: JSON.stringify({ names }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        const skippedMsg = data.skipped > 0
          ? (ar ? ` (${data.skipped} مكرر تم تجاهله)` : ` (${data.skipped} duplicates skipped)`)
          : '';
        toast.success(ar ? `تمت إضافة ${data.inserted} طالب${skippedMsg}` : `Added ${data.inserted} students${skippedMsg}`);
      }
      setAddModal(false);
      setAddName('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return toast.error(ar ? 'الاسم مطلوب' : 'Name is required');
    setSaving(true);
    try {
      const ah = await authHeaders();
      const res = await fetch(`/api/official-students/${editModal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...ah },
        body: JSON.stringify({ name: editName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(ar ? 'تم التعديل' : 'Updated');
      setEditModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const ah = await authHeaders();
      const res = await fetch(`/api/official-students/${deleteModal.id}`, {
        method: 'DELETE',
        headers: { ...ah },
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(ar ? 'تم الحذف' : 'Deleted');
      setDeleteModal(null);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(deleteModal.id);
        return next;
      });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    setBulkDeleting(true);
    try {
      const ah = await authHeaders();
      const res = await fetch('/api/official-students/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...ah },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(ar ? `تم حذف ${selected.size} طالب` : `Deleted ${selected.size} students`);
      setSelected(new Set());
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const ah = await authHeaders();
      const res = await fetch('/api/official-students/sync', { headers: { ...ah } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const msg = ar
        ? `تم تحديث ${data.updated} طالب وتصحيح ${data.cleared} إدخال`
        : `Updated ${data.updated} student(s), cleared ${data.cleared} stale record(s)`;
      toast.success(msg);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = async () => {
    try {
      const headers = ar ? ['الاسم', 'الحالة', 'تاريخ التسجيل'] : ['Name', 'Status', 'Registered At'];
      const rows = students.map((s) => [
        s.name,
        s.is_registered ? (ar ? 'مسجّل' : 'Registered') : (ar ? 'غير مسجّل' : 'Not Registered'),
        s.registered_at ? format(new Date(s.registered_at), 'dd/MM/yyyy HH:mm') : '',
      ]);

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [{ wch: 36 }, { wch: 18 }, { wch: 22 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, ar ? 'بيانات الطلبة' : 'Student Data');
      XLSX.writeFile(wb, `official_students_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(ar ? 'تم التصدير بنجاح' : 'Exported successfully');
    } catch (err) {
      console.error('Excel export error:', err);
      toast.error(ar ? 'فشل التصدير' : 'Export failed');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      const names = parseFileNames(text);
      setImportPreview(names);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleImport = async () => {
    if (importPreview.length === 0) return;
    setImporting(true);
    try {
      const ah = await authHeaders();
      const res = await fetch('/api/official-students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...ah },
        body: JSON.stringify({ names: importPreview }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const skippedMsg = data.skipped > 0
        ? (ar ? ` (${data.skipped} مكرر تم تجاهله)` : ` (${data.skipped} duplicates skipped)`)
        : '';
      toast.success(ar ? `تم استيراد ${data.inserted} طالب${skippedMsg}` : `Imported ${data.inserted} students${skippedMsg}`);
      setImportModal(false);
      setImportFile(null);
      setImportPreview([]);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  };

  const addNamesPreview = addName.split('\n').map((n) => n.trim()).filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title={ar ? 'بيانات الطلبة' : 'Student Data'}
        description={ar ? 'القائمة الرسمية للطلبة ومقارنتها بالمسجلين على المنصة' : 'Official student roster compared against registered website users'}
        icon={Database}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={ar ? 'إجمالي الطلبة' : 'Total Students'}
          value={totalCount}
          active={filter === 'all'}
          onClick={() => setFilter('all')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="emerald"
          label={ar ? 'المسجّلون' : 'Registered'}
          value={registeredCount}
          active={filter === 'registered'}
          onClick={() => setFilter('registered')}
        />
        <StatCard
          icon={Clock}
          tone="slate"
          label={ar ? 'غير مسجّلين' : 'Not Registered'}
          value={remainingCount}
          active={filter === 'not'}
          onClick={() => setFilter('not')}
        />
        <StatCard
          icon={PieChart}
          tone={percentage >= 80 ? 'emerald' : percentage >= 50 ? 'amber' : 'rose'}
          label={ar ? 'نسبة التسجيل' : 'Registration %'}
          value={`${percentage}%`}
        />
      </div>

      {/* Registration Progress */}
      <div className="card !p-4 sm:!p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-[var(--text-secondary)]">
            {ar ? 'نسبة التسجيل' : 'Registration Progress'}
          </span>
          <span
            className={`font-bold tabular-nums ${percentage >= 80
              ? 'text-emerald-600 dark:text-emerald-400'
              : percentage >= 50
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-rose-600 dark:text-rose-400'
              }`}
          >
            {registeredCount} / {totalCount} — {percentage}%
          </span>
        </div>
        <ProgressBar value={percentage} />
      </div>

      {/* Toolbar */}
      <div className="card !p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={ar ? 'بحث بالاسم...' : 'Search by name...'}
            className="flex-1 min-w-[210px]"
          />

          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-1">
            {[
              { key: 'all', label: ar ? 'الكل' : 'All' },
              { key: 'registered', label: ar ? 'مسجّل' : 'Registered' },
              { key: 'not', label: ar ? 'غير مسجّل' : 'Not Registered' },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${filter === key
                  ? 'bg-[var(--accent)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select className="form-control w-44" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name_asc">{ar ? 'الاسم: أ — ي' : 'Name: A — Z'}</option>
            <option value="name_desc">{ar ? 'الاسم: ي — أ' : 'Name: Z — A'}</option>
            <option value="status_reg">{ar ? 'المسجّلون أولاً' : 'Registered First'}</option>
            <option value="status_not">{ar ? 'غير المسجّلين أولاً' : 'Not Registered First'}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border-light)]">
          {selected.size > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{ar ? `حذف ${selected.size} محدد` : `Delete ${selected.size} selected`}</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleSyncAll}
            disabled={syncing}
            title={ar ? 'مزامنة حالة التسجيل مع قاعدة البيانات' : 'Re-sync registration status from database'}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{ar ? 'مزامنة الكل' : 'Sync All'}</span>
          </button>
          <button type="button" className="btn btn-success btn-sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            <span>{ar ? 'تصدير Excel' : 'Export Excel'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setImportModal(true);
              setImportPreview([]);
              setImportFile(null);
            }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{ar ? 'استيراد' : 'Import'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setAddModal(true);
              setAddName('');
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{ar ? 'إضافة طالب' : 'Add Student'}</span>
          </button>
        </div>
      </div>

      {/* Roster List */}
      {loading ? (
        <PageLoader />
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border)] text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleSelectAll}
              title={ar ? 'تحديد الكل' : 'Select all'}
              className="h-4 w-4 rounded accent-indigo-600 cursor-pointer shrink-0"
            />
            <span className="flex-1">{ar ? 'الطالب' : 'Student'}</span>
            <span className="hidden sm:inline-block w-36 text-center">{ar ? 'الحالة' : 'Status'}</span>
            <span className="w-20 text-center">{ar ? 'إجراءات' : 'Actions'}</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title={ar ? 'لا توجد نتائج مطابقة للبحث أو الفلتر.' : 'No matching results.'}
            />
          ) : (
            <div className="divide-y divide-[var(--border-light)]">
              {filtered.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-3 px-4 py-3 transition-colors ${selected.has(s.id) ? 'bg-[var(--accent-dim)]/50' : 'hover:bg-[var(--bg-hover)]'
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={selected.has(s.id)}
                    onChange={() => toggleSelect(s.id)}
                    className="h-4 w-4 rounded accent-indigo-600 cursor-pointer shrink-0"
                  />

                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${s.is_registered
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                    >
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-[var(--text-primary)] truncate">{s.name}</p>
                      <div className="sm:hidden mt-0.5">
                        <StatusBadge variant={s.is_registered ? 'success' : 'neutral'} dot className="text-[10px]">
                          {s.is_registered ? (ar ? 'مسجّل' : 'Registered') : (ar ? 'غير مسجّل' : 'Not Registered')}
                        </StatusBadge>
                      </div>
                      {s.registered_at && (
                        <p className="hidden sm:block text-xs text-[var(--text-muted)] mt-0.5">
                          {ar ? 'تسجيل: ' : 'Registered: '}
                          {format(new Date(s.registered_at), 'dd/MM/yyyy')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="hidden sm:flex w-36 justify-center">
                    <StatusBadge variant={s.is_registered ? 'success' : 'neutral'} dot>
                      {s.is_registered ? (ar ? 'مسجّل' : 'Registered') : (ar ? 'غير مسجّل' : 'Not Registered')}
                    </StatusBadge>
                  </div>

                  <div className="w-20 flex items-center justify-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon btn-sm"
                      title={ar ? 'تعديل' : 'Edit'}
                      onClick={() => {
                        setEditModal(s);
                        setEditName(s.name);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-icon btn-sm"
                      title={ar ? 'حذف' : 'Delete'}
                      onClick={() => setDeleteModal(s)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-[var(--border-light)] bg-[var(--bg-subtle)]/40 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{ar ? `عرض ${filtered.length} من ${totalCount} طالب` : `Showing ${filtered.length} of ${totalCount} students`}</span>
              {selected.size > 0 && (
                <span className="font-bold text-[var(--accent)]">
                  {ar ? `${selected.size} محدد` : `${selected.size} selected`}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal: Add Student */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        title={ar ? 'إضافة طلبة' : 'Add Students'}
        icon={Plus}
        size="lg"
      >
        <form onSubmit={handleAdd} className="flex flex-col gap-4">
          <div className="alert alert-info text-xs leading-relaxed">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {ar ? (
                <>
                  <strong>يمكنك إضافة طالب واحد أو عدة طلاب دفعة واحدة.</strong>
                  <br />— اكتب كل اسم في سطر منفصل.
                  <br />— يجب أن يتطابق الاسم بالضبط مع ما سيكتبه الطالب لحظة التسجيل.
                  <br />— سيتم تجاهل الأسماء المكررة تلقائياً.
                </>
              ) : (
                <>
                  <strong>You can add one or many students at once.</strong>
                  <br />— Write each name on a separate line.
                  <br />— Names must match exactly what students type during registration.
                  <br />— Duplicate names are automatically skipped.
                </>
              )}
            </div>
          </div>

          <div className="form-group">
            <div className="flex items-center justify-between mb-1.5">
              <label className="form-label mb-0">{ar ? 'أسماء الطلبة' : 'Student Names'} *</label>
              <StatusBadge variant="neutral">
                {addNamesPreview.length} {ar ? 'اسم' : 'name(s)'}
              </StatusBadge>
            </div>
            <textarea
              className="form-control min-h-[200px]"
              placeholder={ar ? 'أحمد علي محمد\nسارة خالد حسن\nمحمد عمر يوسف' : 'Ahmed Ali Mohamed\nSara Khalid Hassan\nMohamed Omar Youssef'}
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              autoFocus
              rows={8}
              dir="rtl"
            />
          </div>

          {addNamesPreview.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--text-muted)]">{ar ? 'معاينة:' : 'Preview:'}</p>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {addNamesPreview.map((name, i) => (
                  <StatusBadge key={i} variant="indigo">{name}</StatusBadge>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border-light)]">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setAddModal(false);
                setAddName('');
              }}
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving || addNamesPreview.length === 0}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {saving
                  ? (ar ? 'جاري الإضافة...' : 'Adding...')
                  : ar
                    ? `إضافة ${addNamesPreview.length || ''} طالب`
                    : `Add ${addNamesPreview.length || ''} Student(s)`}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Student */}
      <Modal
        open={!!editModal}
        onClose={() => setEditModal(null)}
        title={ar ? 'تعديل بيانات الطالب' : 'Edit Student'}
        icon={Edit3}
        size="sm"
      >
        <form onSubmit={handleEdit} className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">{ar ? 'الاسم الكامل' : 'Full Name'} *</label>
            <input
              className="form-control"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border-light)]">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditModal(null)}>
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? (ar ? 'جاري الحفظ...' : 'Saving...') : (ar ? 'حفظ' : 'Save')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Delete Confirmation */}
      <Modal
        open={!!deleteModal}
        onClose={() => setDeleteModal(null)}
        title={ar ? 'تأكيد الحذف' : 'Confirm Delete'}
        icon={AlertTriangle}
        iconTone="rose"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDeleteModal(null)}>
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              className="btn btn-sm bg-rose-600 hover:bg-rose-700 text-white"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (ar ? 'جاري الحذف...' : 'Deleting...') : (ar ? 'حذف' : 'Delete')}
            </button>
          </>
        }
      >
        {deleteModal && (
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {ar
              ? <>هل أنت متأكد من حذف الطالب <strong>&quot;{deleteModal.name}&quot;</strong>؟ لا يمكن التراجع عن هذه العملية.</>
              : <>Are you sure you want to delete <strong>&quot;{deleteModal.name}&quot;</strong>? This action cannot be undone.</>}
          </p>
        )}
      </Modal>

      {/* Modal: Import CSV */}
      <Modal
        open={importModal}
        onClose={() => setImportModal(false)}
        title={ar ? 'استيراد قائمة الطلبة' : 'Import Student List'}
        icon={Upload}
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setImportModal(false)}>
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleImport}
              disabled={importing || importPreview.length === 0}
            >
              {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {importing
                  ? (ar ? 'جاري الاستيراد...' : 'Importing...')
                  : (ar ? `استيراد ${importPreview.length} اسم` : `Import ${importPreview.length} names`)}
              </span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="alert alert-info text-xs leading-relaxed">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {ar ? (
                <>
                  <strong>تعليمات الاستيراد:</strong>
                  <br />— ارفع ملف <strong>CSV</strong> يحتوي أعمدة الأسماء.
                  <br />— يجب أن تكون الأسماء مكتوبة بنفس الطريقة التي سيستخدمها الطلاب عند التسجيل.
                  <br />— سيتم تجاهل الأسماء المكررة تلقائياً.
                </>
              ) : (
                <>
                  <strong>Import Instructions:</strong>
                  <br />— Upload a <strong>CSV</strong> file with student names.
                  <br />— Names must match exactly how students will type them during registration.
                  <br />— Duplicates are automatically skipped.
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-subtle)]/50 p-6 text-center transition-colors"
          >
            <FileUp className="h-8 w-8 mx-auto text-[var(--accent)] mb-2" />
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              {importFile ? importFile.name : (ar ? 'انقر لاختيار ملف CSV' : 'Click to choose a CSV file')}
            </p>
            <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleFileChange} />
          </button>

          {importPreview.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {ar ? `معاينة — ${importPreview.length} اسم` : `Preview — ${importPreview.length} names`}
              </p>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--border)] divide-y divide-[var(--border-light)] px-3">
                {importPreview.map((name, i) => (
                  <div key={i} className="flex items-center gap-2 py-2 text-xs">
                    <span className="text-[var(--text-muted)] w-7 tabular-nums">{i + 1}.</span>
                    <span className="text-[var(--text-primary)] font-medium">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
