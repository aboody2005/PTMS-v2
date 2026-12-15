'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import AuthShell from '@/components/ui/AuthShell';
import { Eye, EyeOff, ArrowRight, ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const { locale, t } = useTranslation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const isRtl = locale === 'ar';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(isRtl ? `مرحباً بك مجدداً، ${user.name}!` : `Welcome back, ${user.name}!`);
      router.push(`/${user.role}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('loginTitle')} subtitle={t('loginSubtitle')}>
      {error && (
        <div className="alert alert-error mb-5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-5">
        <div className="form-group">
          <label className="form-label">{t('emailLabel')}</label>
          <input
            className="form-control"
            type="email"
            placeholder={isRtl ? 'البريد الالكتروني' : 'name@hu.edu.iq'}
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
            autoComplete="off"
          />
        </div>

        <div className="form-group">
          <div className="flex items-center justify-between mb-2">
            <label className="form-label mb-0">{t('passwordLabel')}</label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              {t('forgotPasswordLink')}
            </Link>
          </div>
          <div className="password-input-container">
            <input
              className="form-control"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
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
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg w-full mt-1"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              <span>{isRtl ? 'جاري تسجيل الدخول...' : 'Signing in...'}</span>
            </>
          ) : (
            <>
              <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
              {isRtl ? <ArrowLeft className="h-4.5 w-4.5" /> : <ArrowRight className="h-4.5 w-4.5" />}
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        {t('dontHaveAccount')}{' '}
        <Link href="/register" className="font-bold text-[var(--accent)] hover:underline">
          {t('signUpNow')}
        </Link>
      </p>
    </AuthShell>
  );
}
