'use client';
import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { FileText, CheckCircle2, Search, RefreshCw, Download, Building2 } from 'lucide-react';

export default function StudentNotesPage() {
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
      const withNotes = (data || []).filter((s) => s.pharmacy_notes && s.pharmacy_notes.trim().length > 0);
      setStudents(withNotes);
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
      return (
        p?.name?.toLowerCase().includes(q) ||
        p?.email?.toLowerCase().includes(q) ||
        p?.phone?.includes(q) ||
        s.pharmacy_name?.toLowerCase().includes(q) ||
        s.pharmacy_notes?.toLowerCase().includes(q)
      );
    });
  }, [students, search]);

  const handleExport = async () => {
    if (filtered.length === 0) return;
    setExporting(true);
    try {
      const headers = ar
        ? ['#', 'اسم الطالب', 'البريد الإلكتروني', 'الهاتف', 'اسم الصيدلية', 'الملاحظات']
        : ['#', 'Student Name', 'Email', 'Phone', 'Pharmacy Name', 'Notes'];

      const rows = filtered.map((s, i) => {
        const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
        return [i + 1, p?.name || '', p?.email || '', p?.phone || '', s.pharmacy_name || '', s.pharmacy_notes || ''];
      });

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [4, 25, 25, 14, 25, 50].map((w) => ({ wch: w }));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, ar ? 'الملاحظات' : 'Notes');
      XLSX.writeFile(wb, `student_pharmacy_notes_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
        title={ar ? 'ملاحظات الطلاب حول تغيير الصيدلية' : 'Student Pharmacy Notes'}
        description={
          ar
            ? 'الطلاب الذين أضافوا ملاحظات حول رغبتهم في تغيير صيدلية التدريب'
            : 'Students who added notes about changing their training pharmacy'
        }
        icon={FileText}
      />

      {!loading && (
        <div className={`alert ${students.length > 0 ? 'alert-info' : 'alert-success'}`}>
          {students.length > 0 ? <FileText className="h-5 w-5 shrink-0" /> : <CheckCircle2 className="h-5 w-5 shrink-0" />}
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <span>
              {students.length > 0
                ? (ar ? `${students.length} طالب قاموا بإضافة ملاحظات` : `${students.length} student(s) added pharmacy change notes`)
                : (ar ? 'لا توجد ملاحظات مضافة حتى الآن.' : 'No notes added yet.')}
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
            placeholder={ar ? 'بحث باسم الطالب أو الصيدلية أو الملاحظة...' : 'Search by name, pharmacy or notes...'}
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
            icon={search ? Search : FileText}
            title={
              search
                ? (ar ? 'لا توجد نتائج' : 'No results found')
                : (ar ? 'لا يوجد طلبة قاموا بكتابة ملاحظات حتى الآن.' : 'No students have written notes yet.')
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
                  <th className="w-12 text-center">#</th>
                  <th>{ar ? 'اسم الطالب' : 'Student Name'}</th>
                  <th>{ar ? 'البريد / الهاتف' : 'Email / Phone'}</th>
                  <th>{ar ? 'اسم الصيدلية' : 'Pharmacy Name'}</th>
                  <th className="w-[40%]">{ar ? 'الملاحظة' : 'Pharmacy Change Notes'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => {
                  const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
                  return (
                    <tr key={s.id} className="align-top">
                      <td className="text-center text-xs text-[var(--text-muted)] tabular-nums">{idx + 1}</td>
                      <td className="font-semibold text-sm">{p?.name || '—'}</td>
                      <td className="text-xs text-[var(--text-muted)] break-all">
                        <div>{p?.email || '—'}</div>
                        {p?.phone && <div className="mt-0.5">{p.phone}</div>}
                      </td>
                      <td className="text-sm">{s.pharmacy_name || '—'}</td>
                      <td>
                        <div className="rounded-xl border-s-4 border-s-[var(--accent)] bg-[var(--accent-dim)]/55 px-3.5 py-2.5 text-sm text-[var(--text-primary)] leading-relaxed break-words">
                          {s.pharmacy_notes}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((s, idx) => {
              const profile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
              return (
                <div key={s.id} className="card !p-4 space-y-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">#{idx + 1}</span>
                    <p className="font-bold text-sm text-[var(--text-primary)]">{profile?.name || '—'}</p>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {profile?.email && <p className="truncate">{profile.email}</p>}
                      {profile?.phone && <p>{profile.phone}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Building2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                    <span>{s.pharmacy_name || (ar ? 'غير محدد' : 'Not set')}</span>
                  </div>

                  <div className="rounded-xl border-s-4 border-s-[var(--accent)] bg-[var(--accent-dim)]/55 p-3 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      {ar ? 'ملاحظة الطالب حول تغيير الصيدلية:' : 'Student Pharmacy Note:'}
                    </p>
                    <p className="text-sm text-[var(--text-primary)] leading-relaxed break-words">
                      {s.pharmacy_notes}
                    </p>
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
