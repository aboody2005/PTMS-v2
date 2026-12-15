'use client';
import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/utils/api';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import ImageCropperModal from '@/components/ImageCropperModal';
import { PageLoader } from '@/components/ui/LoadingState';
import PageHeader from '@/components/ui/PageHeader';
import { normalizePhoneDigits } from '@/utils/trainingFormat';
import { Camera, Eye, EyeOff, Loader2, Save, User } from 'lucide-react';

export default function AccountProfileCard({ descriptionAr, descriptionEn }) {
  const { user, updateUser } = useAuth();
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cropperSrc, setCropperSrc] = useState(null);
  const fileRef = useRef();

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: '',
    profileImage: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (user) {
      Promise.resolve().then(() => {
        setUserForm({
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          gender: user.gender || '',
          profileImage: user.profileImage || '',
          password: '',
          confirmPassword: '',
        });
        setLoading(false);
      });
    }
  }, [user]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      return toast.error(isRtl ? 'يجب أن يكون حجم الصورة أقل من 10 ميغابايت' : 'Image must be under 10MB');
    }
    const reader = new FileReader();
    reader.onload = (ev) => setCropperSrc(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (userForm.password) {
      if (userForm.password !== userForm.confirmPassword) {
        return toast.error(isRtl ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      }
      if (userForm.password.length < 6) {
        return toast.error(isRtl ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      }
    }
    setSaving(true);
    try {
      const userUpdatePayload = { ...userForm };
      if (!userForm.password) {
        delete userUpdatePayload.password;
      }
      delete userUpdatePayload.confirmPassword;

      await api.users.update(user._id, userUpdatePayload);
      updateUser(userUpdatePayload);
      setUserForm((p) => ({ ...p, password: '', confirmPassword: '' }));
      toast.success(isRtl ? 'تم تحديث الملف الشخصي بنجاح!' : 'Profile updated successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader
        title={t('myProfile')}
        description={isRtl ? descriptionAr : descriptionEn}
        icon={User}
      />

      <form onSubmit={handleSave} className="max-w-2xl mx-auto">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2.5">
              <User className="h-4.5 w-4.5 text-[var(--accent)]" />
              <h4 className="card-title">{isRtl ? 'إعدادات الحساب' : 'Account Settings'}</h4>
            </div>
          </div>

          {/* Avatar Upload */}
          <div className="flex flex-wrap items-center gap-4 pb-6 mb-6 border-b border-[var(--border-light)]">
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
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current.click()}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{t('changePhoto')}</span>
              </button>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">{t('photoHint')}</p>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
            <div className="form-group sm:col-span-2">
              <label className="form-label">{t('fullNameLabel')}</label>
              <input
                className="form-control"
                type="text"
                placeholder={isRtl ? 'الاسم الكامل' : 'Your full name'}
                value={userForm.name || ''}
                onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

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

            <div className="form-group sm:col-span-2">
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

          <div className="mt-6 pt-5 border-t border-[var(--border-light)] flex justify-end">
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  <span>{t('saving')}</span>
                </>
              ) : (
                <>
                  <Save className="h-4.5 w-4.5" />
                  <span>{isRtl ? 'حفظ التغييرات' : 'Save Settings'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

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
