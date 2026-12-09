import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { updatePassword } from '../services/authService';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isRecoveryMode, clearRecoveryMode, loading } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      clearRecoveryMode();
      setUpdated(true);
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || 'Unable to update password. Please request a fresh reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout>
        <div className="py-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[28px] text-light-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-body-md text-light-on-surface-variant">Verifying recovery link...</p>
        </div>
      </AuthLayout>
    );
  }

  if (!isAuthenticated && !isRecoveryMode && !updated) {
    return (
      <AuthLayout>
        <div className="text-center flex flex-col items-center gap-gutter-md py-gutter-sm">
          <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              link_off
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface mb-gutter-xs">
              Recovery Link Required
            </h1>
            <p className="text-body-md text-light-on-surface-variant">
              Open the password reset link sent to your university email, or request a new one.
            </p>
          </div>
          <Link
            to="/forgot-password"
            className="w-full inline-flex items-center justify-center px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
          >
            Request Reset Link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {updated ? (
        <div className="text-center py-gutter-sm flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-success-container text-success flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface mb-gutter-xs">
              Password Updated
            </h1>
            <p className="text-body-md text-light-on-surface-variant">
              Your password has been changed. Redirecting to your dashboard...
            </p>
          </div>
        </div>
      ) : (
        <div>
          <header className="mb-gutter-lg">
            <h1 className="font-headline text-headline-lg text-light-on-surface mb-gutter-xs text-balance">
              Set New Password
            </h1>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Choose a strong new password for your ScholarSync account.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="mb-gutter-md p-3 rounded bg-light-error-container border border-light-error/20 flex items-start gap-gutter-sm"
            >
              <span
                className="material-symbols-outlined text-[18px] text-light-error mt-0.5 shrink-0"
                aria-hidden="true"
              >
                error
              </span>
              <p className="text-body-sm text-light-on-error-container">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="new-password" className="font-label text-label-md text-light-on-surface">
                New password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  lock
                </span>
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="confirm-new-password" className="font-label text-label-md text-light-on-surface">
                Confirm new password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  lock_reset
                </span>
                <input
                  id="confirm-new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender disabled:opacity-60 transition-colors duration-state-change"
            >
              {submitting && (
                <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
                  progress_activity
                </span>
              )}
              <span>{submitting ? 'Updating password...' : 'Update Password'}</span>
            </button>
          </form>
        </div>
      )}

      <footer className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-primary-lavender"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Login</span>
        </Link>
      </footer>
    </AuthLayout>
  );
}
