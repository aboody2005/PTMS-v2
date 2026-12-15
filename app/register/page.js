'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import AuthShell from '@/components/ui/AuthShell';
import Modal from '@/components/ui/Modal';
import { normalizePhoneDigits } from '@/utils/trainingFormat';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  X,
  Search,
  Lock,
  AlertCircle,
  AlertTriangle,
  Check,
  Plus,
  MapPin,
  Loader2,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    phone: '',
    gender: '',
    locationId: '',
  });
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [newLocationModal, setNewLocationModal] = useState(false);
  const [newLocForm, setNewLocForm] = useState({ city: '', name: '' });
  const [addingLoc, setAddingLoc] = useState(false);

  // ── Name autocomplete ──────────────────────────────────────
  const [nameQuery, setNameQuery] = useState('');
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const nameRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchTimer = useRef(null);

  // Load locations via server-side API (works without auth)
  useEffect(() => {
    async function loadLocations() {
      setLocationsLoading(true);
      try {
        const res = await fetch('/api/locations');
        if (!res.ok) throw new Error('Failed to load locations');
        const data = await res.json();
        const sorted = (data.locations || []).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' })
        );
        setLocations(sorted);
      } catch (err) {
        console.error('Failed to fetch locations', err);
        toast.error(locale === 'ar' ? 'فشل تحميل المواقع' : 'Failed to load pharmacy locations');
      } finally {
        setLocationsLoading(false);
      }
    }
    loadLocations();
  }, [locale]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (
        nameRef.current && !nameRef.current.contains(e.target) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced search
  const searchNames = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/official-students/search?q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      setSuggestions(data.suggestions || []);
      setShowDropdown(true);
      setActiveIdx(-1);
    } catch {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleNameTyping = (e) => {
    const val = e.target.value.replace(/[^\u0600-\u06FF\s]/g, '');
    setNameQuery(val);
    setNameConfirmed(false);
    setForm((p) => ({ ...p, name: '' }));
    clearTimeout(searchTimer.current);
    const trimmed = val.trim();
    if (trimmed.length >= 3) {
      searchTimer.current = setTimeout(() => searchNames(trimmed), 300);
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const selectSuggestion = (student) => {
    if (student.is_registered) {
      toast.error(
        locale === 'ar'
          ? 'هذا الاسم مسجّل مسبقاً. تواصل مع إدارة الجامعة.'
          : 'This name is already registered. Contact the university administration.',
        { duration: 4000 }
      );
      return;
    }
    setNameQuery(student.name);
    setForm((p) => ({ ...p, name: student.name }));
    setNameConfirmed(true);
    setSuggestions([]);
    setShowDropdown(false);
    setActiveIdx(-1);
  };

  const clearName = () => {
    setNameQuery('');
    setForm((p) => ({ ...p, name: '' }));
    setNameConfirmed(false);
    setSuggestions([]);
    setShowDropdown(false);
    setTimeout(() => nameRef.current?.focus(), 50);
  };

  const handleNameKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0 && suggestions[activeIdx]) {
        selectSuggestion(suggestions[activeIdx]);
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleCreateLocation = async (e) => {
    e.preventDefault();
    if (!newLocForm.city.trim() || !newLocForm.name.trim()) return;

    setAddingLoc(true);
    try {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: newLocForm.city.trim(),
          name: newLocForm.name.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add location');

      const loc = data.location;
      if (loc) {
        const locId = loc.id || loc._id;
        setLocations((prev) => {
          if (prev.some((l) => (l.id || l._id) === locId)) return prev;
          const next = [...prev, loc];
          return next.sort((a, b) =>
            (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' })
          );
        });

        setForm((p) => ({ ...p, locationId: locId }));
        toast.success(
          locale === 'ar'
            ? `تمت إضافة موقع "${loc.name}" وتحديده بنجاح!`
            : `Added and selected "${loc.name}" successfully!`
        );
      }

      setNewLocationModal(false);
      setNewLocForm({ city: '', name: '' });
    } catch (err) {
      toast.error(err.message || (locale === 'ar' ? 'فشل إضافة الموقع' : 'Failed to add location'));
    } finally {
      setAddingLoc(false);
    }
  };

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.locationId) {
      return setError(locale === 'ar' ? 'يرجى تحديد موقع الصيدلية للتدريب' : 'Please select your Pharmacy Location');
    }
    if (!form.phone) {
      return setError(locale === 'ar' ? 'رقم الهاتف مطلوب' : 'Phone number is required');
    }
    if (!/^07\d{9}$/.test(form.phone)) {
      return setError(locale === 'ar' ? 'رقم الهاتف يجب أن يبدأ بـ 07 ويتكون من 11 رقماً' : 'Phone must start with 07 and be 11 digits');
    }
    if (!nameConfirmed || !form.name) {
      return setError(locale === 'ar' ? 'يرجى اختيار اسمك من قائمة الطلبة الرسمية' : 'Please select your name from the official student list');
    }
    if (!form.email.toLowerCase().endsWith('@hu.edu.iq')) {
      return setError(locale === 'ar' ? 'البريد الإلكتروني يجب أن ينتهي بـ @hu.edu.iq' : 'Email must end with @hu.edu.iq');
    }
    if (form.password !== form.confirmPassword) {
      return setError(locale === 'ar' ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
    }
    if (form.password.length < 8) {
      return setError(locale === 'ar' ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل' : 'Password must be at least 8 characters');
    }

    setLoading(true);
    try {
      const user = await register(form);
      toast.success(locale === 'ar' ? 'تم إنشاء الحساب بنجاح!' : 'Account created successfully!');
      router.push(`/${user.role}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const emailInvalid = form.email && !form.email.toLowerCase().endsWith('@hu.edu.iq');
  const emailValid = form.email && form.email.toLowerCase().endsWith('@hu.edu.iq');

  return (
    <AuthShell title={t('registerTitle')} subtitle={t('registerSubtitle')} wide>
      {error && (
        <div className="alert alert-error mb-5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} autoComplete="off">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
          {/* Official Student Name Autocomplete */}
          <div className="form-group relative">
            <label className="form-label">{t('fullNameLabel')} *</label>

            {nameConfirmed ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="flex-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                  {form.name}
                </span>
                <button
                  type="button"
                  onClick={clearName}
                  title={isRtl ? 'تغيير الاسم' : 'Change name'}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <input
                    ref={nameRef}
                    className="form-control pe-9"
                    placeholder={isRtl ? 'اكتب اسمك الأول للبحث...' : 'Type your first name to search...'}
                    value={nameQuery}
                    autoComplete="new-password"
                    onChange={handleNameTyping}
                    onKeyDown={handleNameKeyDown}
                    onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                    dir="rtl"
                  />
                  {searching && (
                    <span className="absolute inset-y-0 end-3 flex items-center text-[var(--accent)]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </span>
                  )}
                </div>

                {showDropdown && (
                  <div
                    ref={dropdownRef}
                    className="absolute top-full mt-1.5 inset-x-0 z-50 rounded-xl border border-[var(--accent)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden max-h-64 overflow-y-auto"
                  >
                    {suggestions.length === 0 ? (
                      <div className="py-5 px-4 text-center text-xs text-[var(--text-muted)] space-y-1.5">
                        <Search className="h-5 w-5 mx-auto opacity-60" />
                        <p>
                          {isRtl
                            ? 'لا يوجد اسم مطابق في قائمة الطلبة الرسمية.'
                            : 'No matching name found in the official student list.'}
                        </p>
                      </div>
                    ) : (
                      suggestions.map((s, idx) => (
                        <div
                          key={s.id}
                          onMouseDown={() => selectSuggestion(s)}
                          onMouseEnter={() => !s.is_registered && setActiveIdx(idx)}
                          onMouseLeave={() => setActiveIdx(-1)}
                          dir="rtl"
                          className={`flex items-center gap-2.5 px-4 py-2.5 border-b last:border-b-0 border-[var(--border-light)] transition-colors ${
                            s.is_registered
                              ? 'cursor-not-allowed bg-rose-500/[0.04] opacity-70'
                              : idx === activeIdx
                                ? 'cursor-pointer bg-[var(--accent-dim)]'
                                : 'cursor-pointer hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              s.is_registered ? 'bg-rose-400' : 'bg-emerald-500'
                            }`}
                          />
                          <span
                            className={`flex-1 text-sm font-medium ${
                              s.is_registered ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {s.name}
                          </span>
                          {s.is_registered && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-500 whitespace-nowrap">
                              <Lock className="h-3 w-3" />
                              {isRtl ? 'مسجّل مسبقاً' : 'Already registered'}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {nameQuery.trim().length > 0 && nameQuery.trim().length < 3 && (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {isRtl ? 'اكتب 3 أحرف على الأقل للبحث' : 'Type at least 3 characters to search'}
                  </p>
                )}
                {nameQuery.trim().length === 0 && (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {isRtl
                      ? 'ابدأ بكتابة اسمك واختره من القائمة الرسمية'
                      : 'Start typing your name and select it from the official list'}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label">{t('emailLabel')} *</label>
            <input
              className={`form-control ${emailInvalid ? '!border-rose-500 focus:!ring-rose-500/20' : ''}`}
              type="email"
              placeholder="email@hu.edu.iq"
              value={form.email}
              autoComplete="new-password"
              onChange={(e) => {
                const clean = e.target.value.replace(/[^a-zA-Z0-9@._%+\-]/g, '');
                setForm((p) => ({ ...p, email: clean }));
              }}
              required
            />
            {emailInvalid && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-rose-500">
                <AlertTriangle className="h-3.5 w-3.5" />
                {isRtl ? 'البريد يجب أن ينتهي بـ @hu.edu.iq' : 'Email must end with @hu.edu.iq'}
              </p>
            )}
            {emailValid && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                {isRtl ? 'بريد جامعي صالح' : 'Valid university email'}
              </p>
            )}
          </div>

          {/* Phone */}
          <div className="form-group">
            <label className="form-label">{t('phoneLabel')} *</label>
            <input
              className={`form-control ${form.phone && !form.phone.startsWith('07') ? '!border-rose-500' : ''}`}
              type="tel"
              placeholder="07XXXXXXXXX"
              value={form.phone}
              maxLength={11}
              required
              autoComplete="new-password"
              onChange={(e) => {
                const val = normalizePhoneDigits(e.target.value, 11);
                setForm((p) => ({ ...p, phone: val }));
              }}
            />
            {form.phone && !form.phone.startsWith('07') && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-rose-500">
                <AlertTriangle className="h-3.5 w-3.5" />
                {isRtl ? 'رقم الهاتف يجب أن يبدأ بـ 07' : 'Phone number must start with 07'}
              </p>
            )}
            {form.phone && form.phone.startsWith('07') && form.phone.length < 11 && (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {isRtl ? `${11 - form.phone.length} رقم متبقٍ` : `${11 - form.phone.length} digit(s) remaining`}
              </p>
            )}
          </div>

          {/* Gender */}
          <div className="form-group">
            <label className="form-label">{t('genderLabel')}</label>
            <select className="form-control" value={form.gender} onChange={set('gender')}>
              <option value="">{t('genderSelect')}</option>
              <option value="male">{t('genderMale')}</option>
              <option value="female">{t('genderFemale')}</option>
            </select>
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label">{t('passwordLabel')} *</label>
            <div className="password-input-container">
              <input
                className="form-control"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.password}
                onChange={set('password')}
                minLength={8}
                maxLength={128}
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
            {form.password.length > 0 && form.password.length < 8 && (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {isRtl ? `${8 - form.password.length} أحرف متبقية` : `${8 - form.password.length} character(s) remaining`}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label className="form-label">{t('confirmPasswordLabel')} *</label>
            <div className="password-input-container">
              <input
                className="form-control"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                minLength={8}
                maxLength={128}
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
            {form.confirmPassword && form.password && form.confirmPassword !== form.password && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-rose-500">
                <AlertTriangle className="h-3.5 w-3.5" />
                {isRtl ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match'}
              </p>
            )}
            {form.confirmPassword && form.password.length >= 8 && form.confirmPassword === form.password && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                {isRtl ? 'كلمتا المرور متطابقتان' : 'Passwords match'}
              </p>
            )}
          </div>

          {/* Pharmacy Location */}
          <div className="form-group sm:col-span-2">
            <label className="form-label">{t('pharmacyLocationLabel')} *</label>
            <select
              className="form-control"
              value={form.locationId}
              onChange={set('locationId')}
              required
              disabled={locationsLoading}
            >
              <option value="">
                {locationsLoading
                  ? (isRtl ? 'جاري تحميل المواقع...' : 'Loading locations...')
                  : t('pharmacyLocationSelect')}
              </option>
              {locations.map((l) => (
                <option key={l.id || l._id} value={l.id || l._id}>
                  {l.city} — {l.name}
                </option>
              ))}
            </select>
            <div className="flex justify-end mt-2">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                onClick={() => setNewLocationModal(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('cantFindLocationBtn')}</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg w-full mt-6"
          disabled={loading || locationsLoading}
        >
          {loading ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              <span>{isRtl ? 'جاري إنشاء الحساب...' : 'Creating account...'}</span>
            </>
          ) : (
            <>
              <span>{isRtl ? 'إنشاء الحساب' : 'Create Account'}</span>
              {isRtl ? <ArrowLeft className="h-4.5 w-4.5" /> : <ArrowRight className="h-4.5 w-4.5" />}
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        {t('alreadyHaveAccount')}{' '}
        <Link href="/login" className="font-bold text-[var(--accent)] hover:underline">
          {t('signInNow')}
        </Link>
      </p>

      {/* Request New Location Modal */}
      <Modal
        open={newLocationModal}
        onClose={() => setNewLocationModal(false)}
        title={t('addPharmacyLocation')}
        icon={MapPin}
        size="sm"
        zIndex={1100}
      >
        <form onSubmit={handleCreateLocation} className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">{t('cityLabel')} *</label>
            <input
              className="form-control"
              placeholder={isRtl ? 'مثال: الموصل' : 'e.g. Mosul'}
              value={newLocForm.city}
              onChange={(e) => setNewLocForm((p) => ({ ...p, city: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">{isRtl ? 'موقع الصيدلية (المنطقة / الحي)' : 'Pharmacy Location (Region / Area)'} *</label>
            <input
              className="form-control"
              placeholder={isRtl ? 'مثال: حي المصارف' : 'e.g. Hai Al-Masaref'}
              value={newLocForm.name}
              onChange={(e) => setNewLocForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--border-light)]">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNewLocationModal(false)}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={addingLoc}>
              {addingLoc ? (isRtl ? 'جاري الإضافة...' : 'Adding...') : t('addAndSelectBtn')}
            </button>
          </div>
        </form>
      </Modal>
    </AuthShell>
  );
}
