'use client';
import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/ui/PageHeader';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { formatTrainingDays } from '@/utils/trainingFormat';
import { AlertTriangle, CheckCircle2, Search, RefreshCw, Download, MapPin, X } from 'lucide-react';

function fmtDate(val, ar) {
  if (!val) return null;
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString(ar ? 'ar-IQ' : 'en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return val;
  }
}

function fmtTime(val) {
  if (!val) return null;
  if (/^\d{1,2}:\d{2}/.test(val)) return val.slice(0, 5);
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return val;
  }
}

function fmtDays(days, ar) {
  if (!Array.isArray(days) || days.length === 0) return null;
  return formatTrainingDays(days, ar ? 'ar' : 'en');
}

function getMissingFields(s, ar) {
  const m = [];
  if (!s.pharmacy_name) m.push(ar ? 'اسم الصيدلية' : 'Pharmacy Name');
  if (!s.start_date && !s.end_date) m.push(ar ? 'شهر التدريب' : 'Training Month');
  if (!s.training_days || s.training_days.length === 0) m.push(ar ? 'أيام التدريب' : 'Training Days');
  if (!s.attendance_start && !s.attendance_end) m.push(ar ? 'وقت التدريب' : 'Training Time');
  if (!s.latitude && !s.longitude) m.push(ar ? 'موقع GPS' : 'GPS Location');
  return m;
}

function MissingBadge({ label }) {
  return (
    <StatusBadge variant="error" icon={X} className="text-[11px]">
      {label}
    </StatusBadge>
  );
}

function Val({ children, ar }) {
  const empty = children === null || children === undefined || children === '';
  if (empty) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">
        <AlertTriangle className="h-3 w-3 shrink-0" />
        <span>{ar ? 'غير محدد' : 'Not set'}</span>
      </span>
    );
  }
  return <span className="text-xs sm:text-sm text-[var(--text-primary)]">{children}</span>;
}

export default function IncompleteDataPage() {
  const { locale } = useTranslation();
  const ar = locale === 'ar';

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`*, profiles!user_id(id, name, email, phone, gender)`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      const incomplete = (data || []).filter((s) => getMissingFields(s, ar).length > 0);
      setStudents(incomplete);
    } catch {
      toast.error(ar ? 'فشل تحميل البيانات' : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase();
    return students.filter((s) => {
      const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
      return p?.name?.toLowerCase().includes(q) || p?.email?.toLowerCase().includes(q) || p?.phone?.includes(q);
    });
  }, [students, search]);

  const handleExport = async () => {
    if (filtered.length === 0) return;
    setExporting(true);
    try {
      const headers = ar
        ? ['#', 'اسم الطالب', 'البريد الإلكتروني', 'الهاتف', 'اسم الصيدلية', 'تاريخ البداية', 'تاريخ النهاية', 'أيام التدريب', 'وقت البداية', 'وقت النهاية', 'خط العرض', 'خط الطول', 'الحقول الناقصة']
        : ['#', 'Student Name', 'Email', 'Phone', 'Pharmacy Name', 'Start Date', 'End Date', 'Training Days', 'Start Time', 'End Time', 'Latitude', 'Longitude', 'Missing Fields'];

      const rows = filtered.map((s, i) => {
        const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
        return [
          i + 1,
          p?.name || '',
          p?.email || '',
          p?.phone || '',
          s.pharmacy_name || '',
          s.start_date ? fmtDate(s.start_date, ar) : '',
          s.end_date ? fmtDate(s.end_date, ar) : '',
          fmtDays(s.training_days, ar) || '',
          s.attendance_start ? fmtTime(s.attendance_start) : '',
          s.attendance_end ? fmtTime(s.attendance_end) : '',
          s.latitude ? String(s.latitude) : '',
          s.longitude ? String(s.longitude) : '',
          getMissingFields(s, ar).join(' | '),
        ];
      });

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [4, 26, 28, 14, 24, 16, 16, 30, 12, 12, 14, 14, 40].map((w) => ({ wch: w }));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, ar ? 'البيانات الناقصة' : 'Incomplete');
      XLSX.writeFile(wb, `incomplete_students_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(ar ? 'تم التصدير بنجاح' : 'Exported successfully');
    } catch (err) {
      console.error('Excel export error:', err);
      toast.error(ar ? `فشل التصدير: ${err?.message || ''}` : `Export failed: ${err?.message || ''}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={ar ? 'البيانات الغير مكتملة' : 'Incomplete Data'}
        description={ar ? 'الطلبة الذين لم يُكملوا بيانات التدريب الأساسية' : 'Students missing essential training information'}
        icon={AlertTriangle}
        iconTone="rose"
      />

      {!loading && (
        <div className={`alert ${students.length > 0 ? 'alert-error' : 'alert-success'}`}>
          {students.length > 0 ? <AlertTriangle className="h-5 w-5 shrink-0" /> : <CheckCircle2 className="h-5 w-5 shrink-0" />}
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <span>
              {students.length > 0
                ? (ar ? `${students.length} طالب لديهم بيانات ناقصة` : `${students.length} student(s) with incomplete data`)
                : (ar ? 'جميع الطلبة أكملوا بياناتهم!' : 'All students have complete data!')}
            </span>
            {filtered.length !== students.length && (
              <span className="text-xs opacity-80">
                ({ar ? `يظهر: ${filtered.length}` : `Showing: ${filtered.length}`})
              </span>
            )}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="card !p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={ar ? 'بحث باسم الطالب أو البريد...' : 'Search by name or email...'}
            className="flex-1 min-w-[200px]"
          />

          <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={handleExport}
            disabled={exporting || filtered.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? (ar ? 'جاري التصدير...' : 'Exporting...') : (ar ? 'تصدير Excel' : 'Export Excel')}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={search ? Search : CheckCircle2}
            title={
              search
                ? (ar ? 'لا توجد نتائج' : 'No results found')
                : (ar ? 'لا يوجد طلبة ببيانات ناقصة' : 'No students with incomplete data')
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block table-wrapper shadow-[var(--shadow-sm)]">
            <table className="min-w-[1050px]">
              <thead>
                <tr>
                  <th className="w-12 text-center">#</th>
                  <th>{ar ? 'اسم الطالب' : 'Student Name'}</th>
                  <th>{ar ? 'البريد / الهاتف' : 'Email / Phone'}</th>
                  <th>{ar ? 'اسم الصيدلية' : 'Pharmacy Name'}</th>
                  <th>{ar ? 'شهر التدريب' : 'Training Month'}</th>
                  <th>{ar ? 'أيام التدريب' : 'Training Days'}</th>
                  <th>{ar ? 'وقت التدريب' : 'Training Time'}</th>
                  <th>GPS</th>
                  <th>{ar ? 'الحقول الناقصة' : 'Missing Fields'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => {
                  const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
                  const missing = getMissingFields(s, ar);
                  const days = fmtDays(s.training_days, ar);

                  return (
                    <tr key={s.id} className="align-top">
                      <td className="text-center text-[var(--text-muted)] text-xs tabular-nums">{idx + 1}</td>
                      <td className="font-semibold text-sm">{p?.name || '—'}</td>
                      <td className="text-xs text-[var(--text-muted)] break-all">
                        <div>{p?.email || '—'}</div>
                        {p?.phone && <div className="mt-0.5">{p.phone}</div>}
                      </td>
                      <td><Val ar={ar}>{s.pharmacy_name || ''}</Val></td>
                      <td className="text-xs">
                        {s.start_date || s.end_date ? (
                          <div className="space-y-0.5 text-[var(--text-muted)]">
                            {s.start_date && <div>{ar ? 'من: ' : 'From: '}<b>{fmtDate(s.start_date, ar)}</b></div>}
                            {s.end_date && <div>{ar ? 'إلى: ' : 'To: '}<b>{fmtDate(s.end_date, ar)}</b></div>}
                          </div>
                        ) : <Val ar={ar}>{''}</Val>}
                      </td>
                      <td className="max-w-[170px] break-words"><Val ar={ar}>{days}</Val></td>
                      <td className="text-xs">
                        {s.attendance_start || s.attendance_end ? (
                          <div className="space-y-0.5 text-[var(--text-muted)]">
                            {s.attendance_start && <div>{ar ? 'من: ' : 'From: '}<b>{fmtTime(s.attendance_start)}</b></div>}
                            {s.attendance_end && <div>{ar ? 'إلى: ' : 'To: '}<b>{fmtTime(s.attendance_end)}</b></div>}
                          </div>
                        ) : <Val ar={ar}>{''}</Val>}
                      </td>
                      <td className="text-xs">
                        {s.latitude && s.longitude ? (
                          <a
                            href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[var(--accent)] hover:underline"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{Number(s.latitude).toFixed(4)}, {Number(s.longitude).toFixed(4)}</span>
                          </a>
                        ) : <Val ar={ar}>{''}</Val>}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          {missing.map((f) => <MissingBadge key={f} label={f} />)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="lg:hidden space-y-3">
            {filtered.map((s, idx) => {
              const profile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
              const missing = getMissingFields(s, ar);
              const days = fmtDays(s.training_days, ar);

              return (
                <div key={s.id} className="card !p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">#{idx + 1}</span>
                      <p className="font-bold text-sm text-[var(--text-primary)]">{profile?.name || '—'}</p>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5 space-y-0.5">
                        {profile?.email && <p className="truncate">{profile.email}</p>}
                        {profile?.phone && <p>{profile.phone}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 justify-end max-w-[55%]">
                      {missing.map((f) => <MissingBadge key={f} label={f} />)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-0.5">{ar ? 'اسم الصيدلية' : 'Pharmacy'}</p>
                      <Val ar={ar}>{s.pharmacy_name || ''}</Val>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-0.5">{ar ? 'شهر التدريب' : 'Training Month'}</p>
                      {s.start_date || s.end_date ? (
                        <div className="space-y-0.5">
                          {s.start_date && <div>{ar ? 'من: ' : 'From: '}<b>{fmtDate(s.start_date, ar)}</b></div>}
                          {s.end_date && <div>{ar ? 'إلى: ' : 'To: '}<b>{fmtDate(s.end_date, ar)}</b></div>}
                        </div>
                      ) : <Val ar={ar}>{''}</Val>}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-0.5">{ar ? 'أيام التدريب' : 'Training Days'}</p>
                      <Val ar={ar}>{days}</Val>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-0.5">{ar ? 'وقت التدريب' : 'Training Time'}</p>
                      {s.attendance_start || s.attendance_end ? (
                        <div className="space-y-0.5">
                          {s.attendance_start && <div>{ar ? 'من: ' : 'From: '}<b>{fmtTime(s.attendance_start)}</b></div>}
                          {s.attendance_end && <div>{ar ? 'إلى: ' : 'To: '}<b>{fmtTime(s.attendance_end)}</b></div>}
                        </div>
                      ) : <Val ar={ar}>{''}</Val>}
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-0.5">GPS</p>
                      {s.latitude && s.longitude ? (
                        <a
                          href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[var(--accent)] hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>{Number(s.latitude).toFixed(5)}, {Number(s.longitude).toFixed(5)}</span>
                        </a>
                      ) : <Val ar={ar}>{''}</Val>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-xs text-[var(--text-muted)]">
            {ar ? `إجمالي: ${filtered.length} طالب` : `Total: ${filtered.length} student(s)`}
          </p>
        </>
      )}
    </div>
  );
}
