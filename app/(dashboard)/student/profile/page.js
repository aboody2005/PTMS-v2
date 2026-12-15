'use client';
import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/utils/api';
import LocationPicker from '@/components/LocationPicker';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import ImageCropperModal from '@/components/ImageCropperModal';
import PageHeader from '@/components/ui/PageHeader';
import Modal from '@/components/ui/Modal';
import { PageLoader } from '@/components/ui/LoadingState';
import { TIME_SLOTS, TRAINING_DAYS, getTrainingMonthKey, normalizePhoneDigits } from '@/utils/trainingFormat';
import {
  User,
  GraduationCap,
  MapPin,
  Lock,
  Camera,
  Eye,
  EyeOff,
  Clock,
  FileText,
  Plus,
  Save,
  Loader2,
} from 'lucide-react';

export default function StudentProfile() {
  const { user, updateUser } = useAuth();
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [student, setStudent] = useState(null);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(true);
  const [cropperSrc, setCropperSrc] = useState(null);
  const fileRef = useRef();

  const [userForm, setUserForm] = useState({ name: '', email: '', phone: '', gender: '', profileImage: '', password: '', confirmPassword: '' });
  const [studentForm, setStudentForm] = useState({ university: '', pharmacyName: '', pharmacyNotes: '', startDate: '', endDate: '', locationId: '', latitude: null, longitude: null, attendanceStart: '', attendanceEnd: '', trainingDays: [] });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [newLocationModal, setNewLocationModal] = useState(false);
  const [newLocForm, setNewLocForm] = useState({ name: '', city: '', region: '' });
  const [addingLoc, setAddingLoc] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [sRes, lRes, lockRes] = await Promise.all([
          api.students.my(),
          api.locations.list(),
          api.students.getLockStudentEdits().catch(() => ({ lockStudentEdits: false })),
        ]);
        const s = sRes.student;
        setStudent(s);

        const sorted = (lRes.locations || []).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', locale === 'ar' ? 'ar' : 'en', { sensitivity: 'accent' })
        );
        setLocations(sorted);
        setIsLocked(lockRes?.lockStudentEdits || false);
        setUserForm({
          name: user?.name || '',
          email: user?.email || '',
          phone: user?.phone || '',
          gender: user?.gender || '',
          profileImage: user?.profileImage || '',
          password: '',
          confirmPassword: '',
        });
        setStudentForm({
          university: 'جامعة الحدباء',
          pharmacyName: s.pharmacyName || '',
          pharmacyNotes: s.pharmacyNotes || '',
          startDate: s.startDate ? s.startDate.split('T')[0] : '',
          endDate: s.endDate ? s.endDate.split('T')[0] : '',
          locationId: s.locationId?._id || '',
          latitude: s.latitude,
          longitude: s.longitude,
          attendanceStart: s.attendanceStart || '',
          attendanceEnd: s.attendanceEnd || '',
          trainingDays: Array.isArray(s.trainingDays) ? s.trainingDays : [],
        });
      } catch {
        toast.error(locale === 'ar' ? 'فشل تحميل الملف الشخصي' : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateLocation = async (e) => {
    e.preventDefault();
    if (!newLocForm.city || !newLocForm.region) {
      return toast.error(locale === 'ar' ? 'المدينة والمنطقة مطلوبة' : 'City and Region are required');
    }
    setAddingLoc(true);
    try {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLocForm.region,
          city: newLocForm.city,
          region: newLocForm.region,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Failed to create location');

      const newLoc = data.location;
      const newLocId = newLoc.id || newLoc._id;
      setLocations((prev) => (prev.some((l) => (l.id || l._id) === newLocId) ? prev : [...prev, newLoc]));
      setStudentForm((prev) => ({ ...prev, locationId: newLocId }));
      setNewLocationModal(false);
      setNewLocForm({ name: '', city: '', region: '' });
      toast.success(locale === 'ar' ? 'تم إنشاء موقع الصيدلية وتحديده بنجاح!' : 'Location created and selected!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingLoc(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      return toast.error(locale === 'ar' ? 'يجب أن يكون حجم الصورة أقل من 10 ميغابايت' : 'Image must be under 10MB');
    }
    const reader = new FileReader();
    reader.onload = (ev) => setCropperSrc(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleMapChange = ({ lat, lng }) => {
    setStudentForm((p) => ({ ...p, latitude: lat, longitude: lng }));
  };

  const getTrainingMonthValue = () => {
    const key = getTrainingMonthKey(studentForm.startDate);
    return key === 'july' || key === 'august' ? key : '';
  };

  const handleTrainingMonthChange = (e) => {
    const val = e.target.value;
    const year = studentForm.startDate ? new Date(studentForm.startDate).getFullYear() : 2026;
    if (val === 'july') {
      setStudentForm((p) => ({ ...p, startDate: `${year}-07-01`, endDate: `${year}-07-31` }));
    } else if (val === 'august') {
      setStudentForm((p) => ({ ...p, startDate: `${year}-08-01`, endDate: `${year}-08-31` }));
    } else {
      setStudentForm((p) => ({ ...p, startDate: '', endDate: '' }));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (userForm.password) {
      if (userForm.password !== userForm.confirmPassword) {
        return toast.error(locale === 'ar' ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      }
      if (userForm.password.length < 6) {
        return toast.error(locale === 'ar' ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      }
    }
    setSaving(true);
    try {
      const finalStudentForm = { ...studentForm, university: 'جامعة الحدباء' };
      const userUpdatePayload = { ...userForm };
      if (!userForm.password) {
        delete userUpdatePayload.password;
      }
      delete userUpdatePayload.confirmPassword;

      await api.users.update(user._id, userUpdatePayload);
      await api.students.update(student._id, finalStudentForm);
      updateUser(userUpdatePayload);
      setUserForm((p) => ({ ...p, password: '', confirmPassword: '' }));
      toast.success(locale === 'ar' ? 'تم تحديث الملف الشخصي بنجاح!' : 'Profile updated successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  const getTimeIndex = (val) => TIME_SLOTS.findIndex((ts) => ts.value === val);

  return (
    <div>
      <PageHeader
        title={t('myProfile')}
        description={isRtl ? 'تحديث معلوماتك الشخصية والتدريبية وموقع الصيدلية' : 'Update your personal, training, and pharmacy GPS details'}
        icon={User}
      />

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Info */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2.5">
                <User className="h-4.5 w-4.5 text-[var(--accent)]" />
                <h4 className="card-title">{t('personalInfo')}</h4>
              </div>
            </div>

            {/* Avatar Upload */}
            <div className="flex flex-wrap items-center gap-4 pb-5 mb-5 border-b border-[var(--border-light)]">
              <button
                type="button"
                onClick={() => fileRef.current.click()}
                className="group relative h-20 w-20 rounded-full overflow-hidden bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center text-2xl font-extrabold border-2 border-[var(--border)] hover:border-[var(--accent)] transition-colors shrink-0"
              >
                {userForm.profileImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={userForm.profileImage} alt={userForm.name} className="h-full w-full object-cover" />
                ) : (
                  user?.name?.charAt(0).toUpperCase()
                )}
                <span className="absolute inset-0 bg-slate-950/45 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Camera className="h-5 w-5" />
                </span>
              </button>
              <div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current.click()}>
                  <Camera className="h-3.5 w-3.5" />
                  <span>{t('changePhoto')}</span>
                </button>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">{t('photoHint')}</p>
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </div>

            <div className="flex flex-col gap-5">
              <div className="form-group">
                <label className="form-label">{t('fullNameLabel')}</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder={isRtl ? 'الاسم الكامل' : 'Your full name'}
                  value={userForm.name || ''}
                  onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">{t('emailLabel')}</label>
                  <input
                    className="form-control"
                    type="email"
                    placeholder="your.email@example.com"
                    value={userForm.email || ''}
                    onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('phoneLabel')}</label>
                  <input
                    className="form-control"
                    type="tel"
                    placeholder="07XXXXXXXXX"
                    value={userForm.phone || ''}
                    onChange={(e) => {
                      const val = normalizePhoneDigits(e.target.value);
                      setUserForm((p) => ({ ...p, phone: val }));
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('genderLabel')}</label>
                <select
                  className="form-control"
                  value={userForm.gender}
                  onChange={(e) => setUserForm((p) => ({ ...p, gender: e.target.value }))}
                >
                  <option value="">{isRtl ? 'اختر الجنس' : 'Select'}</option>
                  <option value="male">{t('genderMale')}</option>
                  <option value="female">{t('genderFemale')}</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">
                    {isRtl ? 'كلمة المرور الجديدة (اتركها فارغة للاحتفاظ بالحالية)' : 'New Password (optional)'}
                  </label>
                  <div className="password-input-container">
                    <input
                      className="form-control"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={userForm.password || ''}
                      onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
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
                </div>

                <div className="form-group">
                  <label className="form-label">{t('confirmPasswordLabel')}</label>
                  <div className="password-input-container">
                    <input
                      className="form-control"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={userForm.confirmPassword || ''}
                      onChange={(e) => setUserForm((p) => ({ ...p, confirmPassword: e.target.value }))}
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
                </div>
              </div>
            </div>
          </div>

          {/* Training Info */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-4.5 w-4.5 text-[var(--accent)]" />
                <h4 className="card-title">{t('trainingInfo')}</h4>
              </div>
            </div>

            {isLocked && (
              <div className="alert alert-error mb-5">
                <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="font-semibold text-xs sm:text-sm">
                  {isRtl
                    ? 'تم إيقاف تعديل بيانات التدريب من قبل الإدارة.'
                    : 'Editing training details is locked by the admin.'}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">{t('pharmacyNameLabel')}</label>
                  <input
                    className="form-control"
                    placeholder={isRtl ? 'مثال: صيدلية النور' : 'e.g. Al-Nour Pharmacy'}
                    value={studentForm.pharmacyName}
                    onChange={(e) => setStudentForm((p) => ({ ...p, pharmacyName: e.target.value }))}
                    disabled={isLocked}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{isRtl ? 'شهر التدريب' : 'Month of Training'}</label>
                  <select
                    className="form-control"
                    value={getTrainingMonthValue()}
                    onChange={handleTrainingMonthChange}
                    disabled={isLocked}
                  >
                    <option value="">{isRtl ? 'اختر شهر التدريب...' : 'Select training month...'}</option>
                    <option value="july">{isRtl ? 'شهر السابع' : 'July'}</option>
                    <option value="august">{isRtl ? 'شهر الثامن' : 'August'}</option>
                  </select>
                </div>
              </div>

              {/* Training Days */}
              <div className="form-group">
                <label className="form-label block text-center">{isRtl ? 'أيام التدريب' : 'Training Days'}</label>
                <div className="flex flex-wrap justify-center gap-2">
                  {TRAINING_DAYS.map(({ key, ar, en }) => {
                    const selected = studentForm.trainingDays.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isLocked}
                        onClick={() =>
                          setStudentForm((p) => ({
                            ...p,
                            trainingDays: p.trainingDays.includes(key)
                              ? p.trainingDays.filter((d) => d !== key)
                              : [...p.trainingDays, key],
                          }))
                        }
                        className={`rounded-full border px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all disabled:opacity-55 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)] shadow-xs'
                            : 'border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'
                        }`}
                      >
                        {isRtl ? ar : en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Attendance Hours */}
              <div className="form-group">
                <label className="form-label inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isRtl ? 'وقت التواجد في الصيدلية' : 'Pharmacy Attendance Hours'}</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      {isRtl ? 'وقت بداية التواجد' : 'Start Time'}
                    </label>
                    <select
                      className="form-control"
                      value={studentForm.attendanceStart}
                      disabled={isLocked}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        setStudentForm((p) => ({
                          ...p,
                          attendanceStart: newStart,
                          attendanceEnd:
                            p.attendanceEnd && newStart && getTimeIndex(p.attendanceEnd) <= getTimeIndex(newStart)
                              ? ''
                              : p.attendanceEnd,
                        }));
                      }}
                    >
                      <option value="">{isRtl ? 'اختر وقت البداية' : 'Select start time'}</option>
                      {TIME_SLOTS
                        .filter((ts) => !studentForm.attendanceEnd || ts.value !== studentForm.attendanceEnd)
                        .map((ts) => (
                          <option key={ts.value} value={ts.value}>{isRtl ? ts.ar : ts.en}</option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      {isRtl ? 'وقت انتهاء التواجد' : 'End Time'}
                    </label>
                    <select
                      className="form-control"
                      value={studentForm.attendanceEnd}
                      disabled={isLocked}
                      onChange={(e) => setStudentForm((p) => ({ ...p, attendanceEnd: e.target.value }))}
                    >
                      <option value="">{isRtl ? 'اختر وقت الانتهاء' : 'Select end time'}</option>
                      {TIME_SLOTS
                        .filter((ts) => {
                          if (studentForm.attendanceStart && getTimeIndex(ts.value) <= getTimeIndex(studentForm.attendanceStart)) {
                            return false;
                          }
                          return true;
                        })
                        .map((ts) => (
                          <option key={ts.value} value={ts.value}>{isRtl ? ts.ar : ts.en}</option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Pharmacy Location */}
              <div className="form-group">
                <label className="form-label">{t('pharmacyLocationLabel')}</label>
                <select
                  className="form-control"
                  value={studentForm.locationId}
                  onChange={(e) => setStudentForm((p) => ({ ...p, locationId: e.target.value }))}
                  disabled={isLocked}
                >
                  <option value="">{isRtl ? 'اختر الموقع...' : 'Select location...'}</option>
                  {locations.map((l) => (
                    <option key={l.id || l._id} value={l.id || l._id}>
                      {l.city} — {l.name}
                    </option>
                  ))}
                </select>
                {!isLocked && (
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
                )}
              </div>

              {/* Pharmacy Change Notes */}
              <div className="form-group">
                <label className="form-label inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isRtl ? 'ملاحظات' : 'Notes'}</span>
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder={
                    isRtl
                      ? 'في حال غيرت الصيدلية اكتب بالحقل اسم الصيدلية القديمة والجديدة وسبب التغير'
                      : 'If you changed the pharmacy, write the old pharmacy name, new name, and reason for the change'
                  }
                  value={studentForm.pharmacyNotes}
                  onChange={(e) => setStudentForm((p) => ({ ...p, pharmacyNotes: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Full-width GPS Map */}
          <div className="card lg:col-span-2">
            <div className="card-header">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-[var(--accent)]" />
                <h4 className="card-title">{t('gpsLocation')}</h4>
              </div>
            </div>
            <p className="text-sm text-[var(--text-muted)] mb-4">{t('gpsHint')}</p>
            <LocationPicker
              lat={studentForm.latitude}
              lng={studentForm.longitude}
              onChange={handleMapChange}
              disabled={isLocked}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                <span>{t('saving')}</span>
              </>
            ) : (
              <>
                <Save className="h-4.5 w-4.5" />
                <span>{t('saveProfile')}</span>
              </>
            )}
          </button>
        </div>
      </form>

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
            <label className="form-label">{t('regionLabel')} *</label>
            <input
              className="form-control"
              placeholder={isRtl ? 'مثال: الزهور' : 'e.g. Al-Zuhour'}
              value={newLocForm.region}
              onChange={(e) => setNewLocForm((p) => ({ ...p, region: e.target.value }))}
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

      {cropperSrc && (
        <ImageCropperModal
          imageSrc={cropperSrc}
          locale={locale}
          onClose={() => setCropperSrc(null)}
          onCrop={(croppedDataUrl) => {
            setUserForm((p) => ({ ...p, profileImage: croppedDataUrl }));
            setCropperSrc(null);
          }}
        />
      )}
    </div>
  );
}
