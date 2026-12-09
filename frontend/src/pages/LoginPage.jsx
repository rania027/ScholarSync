import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { getRememberMePreference } from '../lib/supabaseClient';
import { signInWithPassword } from '../services/authService';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin, isRecoveryMode } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => getRememberMePreference());
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isRecoveryMode) {
      navigate('/reset-password', { replace: true });
      return;
    }
    if (isAuthenticated) {
      const fromPath = location.state?.from?.pathname;
      const target = fromPath || (isAdmin ? '/admin' : '/dashboard');
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, isAdmin, isRecoveryMode, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    const nextErrors = {
      email:
        !trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
          ? 'Please enter a valid university email address.'
          : '',
      password: !password ? 'Password is required to sign in.' : '',
    };
    setFieldErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setSubmitting(true);
    try {
      await signInWithPassword({ email: trimmedEmail, password, rememberMe });
      setSuccessMessage('Signed in successfully. Redirecting to your dashboard...');
    } catch (err) {
      setAuthError(
        err.message || 'Invalid university email or password. Please check your credentials and try again.'
      );
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <header className="mb-gutter-lg">
        <h1 className="font-headline text-headline-lg text-light-on-surface mb-gutter-xs text-balance">
          Welcome Back!
        </h1>
        <p className="text-body-md text-light-on-surface-variant text-pretty">
          Sign in to continue your learning journey.
        </p>
      </header>

      {authError && (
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
          <p className="text-body-sm text-light-on-error-container">{authError}</p>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-gutter-md p-3 rounded bg-success-container border border-success/20 flex items-start gap-gutter-sm"
        >
          <span
            className="material-symbols-outlined text-[18px] text-success mt-0.5 shrink-0"
            aria-hidden="true"
          >
            check_circle
          </span>
          <p className="text-body-sm text-on-success-container">{successMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
        {/* Email Field */}
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">Email address</span>
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
            >
              mail
            </span>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="maya.lin@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              className={`w-full pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                fieldErrors.email ? 'border-light-error' : 'border-light-outline-variant'
              }`}
            />
          </div>
          {fieldErrors.email && (
            <span role="alert" className="text-body-sm text-light-error">
              {fieldErrors.email}
            </span>
          )}
        </label>

        {/* Password Field */}
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="font-label text-label-md text-light-on-surface">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="font-label text-label-md text-light-primary hover:text-primary-lavender transition-colors duration-state-change"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
            >
              lock
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`w-full pl-10 pr-10 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                fieldErrors.password ? 'border-light-error' : 'border-light-outline-variant'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          {fieldErrors.password && (
            <span role="alert" className="text-body-sm text-light-error">
              {fieldErrors.password}
            </span>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center justify-between pt-gutter-xs">
          <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded-sm border-light-outline text-light-primary focus:ring-primary-lavender"
            />
            <span className="text-body-sm text-light-on-surface-variant">Remember me</span>
          </label>
        </div>

        {/* Sign In Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-lavender focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change disabled:opacity-60 disabled:pointer-events-none"
        >
          {submitting && (
            <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
              progress_activity
            </span>
          )}
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      <footer className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant text-center">
        <p className="text-body-sm text-light-on-surface-variant">
          Don&apos;t have an account?
          <Link
            to="/signup"
            className="font-label text-label-md text-light-primary hover:text-primary-lavender ml-1 transition-colors duration-state-change"
          >
            Create an account.
          </Link>
        </p>
      </footer>
    </AuthLayout>
  );
}
