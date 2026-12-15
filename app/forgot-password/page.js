'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/utils/api';
import { useTranslation } from '@/context/LanguageContext';
import AuthShell from '@/components/ui/AuthShell';
import { normalizePhoneDigits } from '@/utils/trainingFormat';
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Info,
  ArrowRight,
  ArrowLeft,
  Loader2,
  KeyRound,
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const { locale, t } = useTranslation();
  const isRtl = locale === 'ar';
  const [step, setStep] = useState(1); // 1=email, 2=reset token notice, 3=new password, 4=done
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.auth.forgotPassword({ email });
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(token)) {
      return setError(isRtl ? 'رمز إعادة التعيين يجب أن يتكون من 6 أرقام' : 'Reset code must be exactly 6 digits');
    }
    if (newPassword.length < 8) {
      return setError(isRtl ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل' : 'Password must be at least 8 characters');
    }
    if (newPassword !== confirm) {
      return setError(isRtl ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
    }
    setLoading(true);
    try {
      await api.auth.resetPassword({ token, password: newPassword });
      setSuccess(isRtl ? 'تم إعادة تعيين كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول.' : 'Password reset successfully! You can now sign in.');
      setStep(4);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <AuthShell
      title={isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}
      subtitle={isRtl ? 'سنقوم بتوليد رمز إعادة تعيين لك' : "We'll generate a reset token for you"}
    >
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 mb-6">
        {[1, 2, 3].map((s) => {
          const completed = step > s;
          const active = step === s || (step === 4 && s === 3);
          return (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  completed || step === 4
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border)]'
                }`}
              >
                {s}
              </div>
              {s < 3 && (
                <div className={`h-0.5 w-8 rounded-full ${step > s ? 'bg-emerald-500' : 'bg-[var(--border)]'}`} />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="alert alert-error mb-5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="alert alert-success mb-5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={requestReset} className="flex flex-col gap-5">
          <div className="form-group">
            <label className="form-label">{t('emailLabel')}</label>
            <input
              className="form-control"
              type="email"
              placeholder="name@hu.edu.iq"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg w-full mt-1" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                <span>{isRtl ? 'جاري التوليد...' : 'Generating...'}</span>
              </>
            ) : (
              <>
                <span>{isRtl ? 'توليد رمز إعادة التعيين' : 'Generate Reset Token'}</span>
                <ArrowIcon className="h-4.5 w-4.5" />
              </>
            )}
          </button>
        </form>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-5">
          <div className="alert alert-info">
            <Info className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>
              {isRtl
                ? 'إذا كان البريد الإلكتروني مسجلاً، فقد تم توليد الرمز بنجاح. يرجى مراجعة المسؤول عن التدريب (الأدمن) للحصول على الرمز لتتمكن من إعادة تعيين كلمة المرور.'
                : 'If the email is registered, a reset token has been generated. Please contact your training administrator (Admin) to retrieve the token and reset your password.'}
            </span>
          </div>
          <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => setStep(3)}>
            <KeyRound className="h-4.5 w-4.5" />
            <span>{isRtl ? 'لدي الرمز — إعادة تعيين كلمة المرور' : 'I have the token — Reset Password'}</span>
            <ArrowIcon className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={doReset} className="flex flex-col gap-5">
          <div className="form-group">
            <label className="form-label">{isRtl ? 'رمز إعادة التعيين' : 'Reset Token'}</label>
            <input
              className="form-control font-mono text-lg tracking-[0.35em] [text-indent:0.35em] text-center"
              dir="ltr"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={token}
              onChange={(e) => setToken(normalizePhoneDigits(e.target.value, 6))}
              placeholder="000000"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">{t('newPasswordLabel')}</label>
            <div className="password-input-container">
              <input
                className="form-control"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowNewPassword(!showNewPassword)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{t('confirmPasswordLabel')}</label>
            <div className="password-input-container">
              <input
                className="form-control"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                required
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

          <button type="submit" className="btn btn-primary btn-lg w-full mt-1" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                <span>{isRtl ? 'جاري إعادة التعيين...' : 'Resetting...'}</span>
              </>
            ) : (
              <>
                <span>{isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}</span>
                <ArrowIcon className="h-4.5 w-4.5" />
              </>
            )}
          </button>
        </form>
      )}

      {step === 4 && (
        <Link href="/login" className="btn btn-primary btn-lg w-full">
          <span>{isRtl ? 'الذهاب إلى صفحة تسجيل الدخول' : 'Go to Login'}</span>
          <ArrowIcon className="h-4.5 w-4.5" />
        </Link>
      )}

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        {isRtl ? 'هل تتذكر كلمة المرور؟' : 'Remember your password?'}{' '}
        <Link href="/login" className="font-bold text-[var(--accent)] hover:underline">
          {t('signInNow')}
        </Link>
      </p>
    </AuthShell>
  );
}
