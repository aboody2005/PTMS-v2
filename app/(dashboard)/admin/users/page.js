'use client';
import { useEffect, useState, useMemo } from 'react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import { useTranslation } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import SearchInput from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/LoadingState';
import { normalizePhoneDigits } from '@/utils/trainingFormat';
import {
  Users,
  UserPlus,
  KeyRound,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Zap,
  Info,
  Loader2,
  GraduationCap,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'student', phone: '', gender: '' };

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);

  const [tokenModal, setTokenModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [activeToken, setActiveToken] = useState('');
  const [activeTokenExpiry, setActiveTokenExpiry] = useState('');
  const [generatingToken, setGeneratingToken] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  const openTokenModal = (u) => {
    setSelectedUser(u);
    setActiveToken('');
    setActiveTokenExpiry('');
    setTokenModal(true);
  };

  const handleGenerateToken = async () => {
    if (!selectedUser) return;
    setGeneratingToken(true);
    try {
      const data = await api.users.generateResetToken(selectedUser._id);
      setActiveToken(data.resetToken);
      setActiveTokenExpiry(data.resetTokenExpiry);
      toast.success(isRtl ? 'تم توليد رمز إعادة التعيين بنجاح!' : 'Reset token generated!');
      load();
    } catch (err) {
      toast.error(err.message || (isRtl ? 'فشل توليد الرمز' : 'Failed to generate token'));
    } finally {
      setGeneratingToken(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.users.list({ page: 1, limit: 10000 });
      setUsers(data.users || []);
    } catch {}
    finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, []);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        !search ||
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase());
      const matchRole = !roleFilter || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      return toast.error(isRtl ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل' : 'Password must be at least 8 characters');
    }
    setSaving(true);
    try {
      await api.users.create(form);
      toast.success(isRtl ? 'تم إنشاء المستخدم بنجاح!' : 'User created successfully!');
      setModal(false);
      setForm(EMPTY_FORM);
      setShowCreatePassword(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!confirmDeleteUser) return;
    const { _id } = confirmDeleteUser;
    setDeleting(_id);
    try {
      await api.users.delete(_id);
      toast.success(isRtl ? 'تم حذف المستخدم بنجاح' : 'User deleted successfully');
      setConfirmDeleteUser(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const roleBadge = (role) => (
    <StatusBadge variant={role === 'admin' ? 'error' : role === 'teacher' ? 'indigo' : 'success'} dot>
      {role === 'admin' ? t('roleAdmin') : role === 'teacher' ? t('roleTeacher') : t('roleStudent')}
    </StatusBadge>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('userMgmt')}
        description={
          isRtl
            ? `إجمالي المستخدمين: ${users.length}${filtered.length !== users.length ? ` (يظهر: ${filtered.length})` : ''}`
            : `${users.length} total users${filtered.length !== users.length ? ` (showing: ${filtered.length})` : ''}`
        }
        icon={Users}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>
            <UserPlus className="h-4 w-4" />
            <span>{t('addUser')}</span>
          </button>
        }
      />

      {/* Role Summary Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          tone="indigo"
          label={isRtl ? 'إجمالي المستخدمين' : 'Total Users'}
          value={users.length}
          active={!roleFilter}
          onClick={() => setRoleFilter('')}
        />
        <StatCard
          icon={GraduationCap}
          tone="emerald"
          label={t('totalStudents')}
          value={users.filter((u) => u.role === 'student').length}
          active={roleFilter === 'student'}
          onClick={() => setRoleFilter((p) => (p === 'student' ? '' : 'student'))}
        />
        <StatCard
          icon={UserCheck}
          tone="blue"
          label={t('totalTeachers')}
          value={users.filter((u) => u.role === 'teacher').length}
          active={roleFilter === 'teacher'}
          onClick={() => setRoleFilter((p) => (p === 'teacher' ? '' : 'teacher'))}
        />
        <StatCard
          icon={ShieldCheck}
          tone="rose"
          label={isRtl ? 'المسؤولون' : 'Admins'}
          value={users.filter((u) => u.role === 'admin').length}
          active={roleFilter === 'admin'}
          onClick={() => setRoleFilter((p) => (p === 'admin' ? '' : 'admin'))}
        />
      </div>

      {/* Search & Filter */}
      <div className="card !p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchInput
            className="flex-1"
            placeholder={isRtl ? 'البحث بالاسم أو البريد الإلكتروني...' : 'Search by name or email...'}
            value={search}
            onChange={setSearch}
          />
          <select
            className="form-control sm:w-48"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">{t('roleFilter')}</option>
            <option value="student">{isRtl ? 'طالب' : 'Student'}</option>
            <option value="teacher">{isRtl ? 'مشرف أكاديمي' : 'Teacher'}</option>
            <option value="admin">{isRtl ? 'مدير النظام' : 'Admin'}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title={isRtl ? 'لم يتم العثور على مستخدمين.' : 'No users found.'}
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block table-wrapper shadow-[var(--shadow-sm)]">
            <table>
              <thead>
                <tr>
                  <th>{isRtl ? 'الاسم' : 'Name'}</th>
                  <th>{t('emailLabel')}</th>
                  <th>{isRtl ? 'الدور' : 'Role'}</th>
                  <th>{isRtl ? 'الهاتف' : 'Phone'}</th>
                  <th>{isRtl ? 'الجنس' : 'Gender'}</th>
                  <th>{isRtl ? 'تاريخ الانضمام' : 'Joined'}</th>
                  <th className="text-end">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const isSelf = currentUser && (currentUser._id === u._id || currentUser.id === u._id);
                  return (
                  <tr key={u._id}>
                    <td>
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <div className="h-9 w-9 rounded-xl bg-[var(--accent-dim)] text-[var(--accent-text)] flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                          {u.profileImage ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={u.profileImage} alt={u.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                          ) : (
                            u.name?.charAt(0).toUpperCase() || '?'
                          )}
                        </div>
                        <span className="font-semibold text-[var(--text-primary)]">{u.name}</span>
                      </div>
                    </td>
                    <td className="text-sm text-[var(--text-secondary)]">{u.email}</td>
                    <td>{roleBadge(u.role)}</td>
                    <td className="text-sm text-[var(--text-muted)] tabular-nums">{u.phone || '—'}</td>
                    <td className="text-sm text-[var(--text-muted)]">
                      {u.gender === 'male' ? t('genderMale') : u.gender === 'female' ? t('genderFemale') : u.gender || '—'}
                    </td>
                    <td className="text-xs text-[var(--text-muted)] tabular-nums">
                      {new Date(u.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openTokenModal(u)}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'الرمز' : 'Token'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm btn-icon"
                          onClick={() => setConfirmDeleteUser(u)}
                          disabled={deleting === u._id || isSelf}
                          title={isSelf ? (isRtl ? 'لا يمكنك حذف حسابك الحالي' : 'Cannot delete your own account') : t('delete')}
                          aria-label={t('delete')}
                        >
                          {deleting === u._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );})}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((u) => {
              const isSelf = currentUser && (currentUser._id === u._id || currentUser.id === u._id);
              return (
              <div key={u._id} className="card !p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[var(--text-primary)] truncate">{u.name}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{u.email}</p>
                  </div>
                  {roleBadge(u.role)}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)] text-xs text-[var(--text-muted)]">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{u.phone || '—'}</span>
                    <span>•</span>
                    <span>{u.gender === 'male' ? t('genderMale') : u.gender === 'female' ? t('genderFemale') : u.gender || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openTokenModal(u)}>
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>{isRtl ? 'الرمز' : 'Token'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm btn-icon"
                      onClick={() => setConfirmDeleteUser(u)}
                      disabled={deleting === u._id || isSelf}
                      title={isSelf ? (isRtl ? 'لا يمكنك حذف حسابك الحالي' : 'Cannot delete your own account') : t('delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );})}
          </div>
        </>
      )}

      {/* Create User Modal */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={isRtl ? 'إنشاء مستخدم جديد' : 'Create New User'}
        icon={UserPlus}
        size="md"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
            <div className="form-group">
              <label className="form-label">{isRtl ? 'الاسم الكامل' : 'Full Name'}</label>
              <input
                className="form-control"
                type="text"
                value={form.name}
                onChange={set('name')}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
              <input
                className="form-control"
                type="email"
                value={form.email}
                onChange={set('email')}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'رقم الهاتف' : 'Phone'}</label>
              <input
                className="form-control"
                type="tel"
                value={form.phone}
                placeholder="07XXXXXXXXX"
                onChange={(e) => {
                  const val = normalizePhoneDigits(e.target.value);
                  setForm((p) => ({ ...p, phone: val }));
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'كلمة المرور' : 'Password'}</label>
              <div className="password-input-container">
                <input
                  className="form-control"
                  type={showCreatePassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={set('password')}
                  required
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowCreatePassword(!showCreatePassword)}
                  aria-label={showCreatePassword ? 'Hide password' : 'Show password'}
                >
                  {showCreatePassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'الدور' : 'Role'}</label>
              <select className="form-control" value={form.role} onChange={set('role')}>
                <option value="student">{isRtl ? 'طالب' : 'Student'}</option>
                <option value="teacher">{isRtl ? 'مشرف أكاديمي' : 'Teacher'}</option>
                <option value="admin">{isRtl ? 'مدير النظام' : 'Admin'}</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'الجنس' : 'Gender'}</label>
              <select className="form-control" value={form.gender} onChange={set('gender')}>
                <option value="">{isRtl ? 'اختر' : 'Select'}</option>
                <option value="male">{isRtl ? 'ذكر' : 'Male'}</option>
                <option value="female">{isRtl ? 'أنثى' : 'Female'}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border-light)]">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal(false)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>
                {saving
                  ? (isRtl ? 'جاري الإنشاء...' : 'Creating...')
                  : (isRtl ? 'إنشاء المستخدم' : 'Create User')}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Password Reset Token Modal */}
      <Modal
        open={tokenModal && !!selectedUser}
        onClose={() => setTokenModal(false)}
        title={t('generateToken')}
        icon={KeyRound}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTokenModal(false)}>
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerateToken}
              disabled={generatingToken}
            >
              {generatingToken ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
              <span>
                {generatingToken
                  ? (isRtl ? 'جاري التوليد...' : 'Generating...')
                  : (isRtl ? 'توليد الرمز' : 'Generate Token')}
              </span>
            </button>
          </>
        }
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {isRtl ? 'المستخدم' : 'User'}
              </p>
              <p className="font-bold text-[var(--text-primary)] mt-0.5">{selectedUser.name}</p>
              <p className="text-xs text-[var(--text-muted)]">{selectedUser.email}</p>
            </div>

            {activeToken ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('generatedTokenLabel')}
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg bg-slate-950/15 dark:bg-slate-950/60 px-3 py-2 font-mono text-xs text-[var(--accent-text)] break-all select-all">
                    {activeToken}
                  </code>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm shrink-0"
                    onClick={() => {
                      navigator.clipboard.writeText(activeToken);
                      toast.success(isRtl ? 'تم نسخ الرمز!' : 'Token copied!');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('copyToken')}</span>
                  </button>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {isRtl ? 'ينتهي في: ' : 'Expires: '}
                  {new Date(activeTokenExpiry).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                  {new Date(activeTokenExpiry) < new Date() ? (isRtl ? ' (منتهي الصلاحية)' : ' (EXPIRED)') : ''}
                </p>
              </div>
            ) : (
              <div className="alert alert-info">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {isRtl ? 'لا يوجد رمز إعادة تعيين نشط لهذا المستخدم حالياً.' : 'No active reset token found for this user.'}
                </span>
              </div>
            )}

            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {t('tokenHelp')}
            </p>
          </div>
        )}
      </Modal>

      {/* Delete User Confirm */}
      <ConfirmDialog
        open={!!confirmDeleteUser}
        onClose={() => setConfirmDeleteUser(null)}
        onConfirm={confirmDelete}
        loading={!!deleting}
        title={isRtl ? 'تأكيد حذف المستخدم' : 'Confirm User Deletion'}
        message={
          confirmDeleteUser
            ? isRtl
              ? `هل أنت متأكد من حذف المستخدم "${confirmDeleteUser.name}" وكل بياناته نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`
              : `Permanently delete "${confirmDeleteUser.name}" and all their data? This cannot be undone.`
            : ''
        }
        confirmText={t('delete')}
        cancelText={t('cancel')}
      />
    </div>
  );
}
