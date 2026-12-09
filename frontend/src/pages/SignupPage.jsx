import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { signUpStudent } from '../services/authService';

function evaluatePasswordStrength(val) {
  if (!val) return { level: 0, label: '', colorClass: 'bg-light-surface-container-high', textClass: '' };
  let score = 0;
  if (val.length >= 8) score += 1;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
  if (/\d/.test(val) && /[^A-Za-z0-9]/.test(val)) score += 1;

  if (val.length < 8 || score <= 1) {
    return { level: 1, label: 'Weak', colorClass: 'bg-light-error', textClass: 'text-light-error' };
  }
  if (score === 2) {
    return { level: 2, label: 'Fair', colorClass: 'bg-warning', textClass: 'text-warning' };
  }
  return { level: 3, label: 'Strong', colorClass: 'bg-success', textClass: 'text-success' };
}

export default function SignupPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationPendingEmail, setVerificationPendingEmail] = useState('');

  useEffect(() => {
    if (isAuthenticated && !verificationPendingEmail) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, verificationPendingEmail, navigate]);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const nextErrors = {};

    if (!trimmedName) nextErrors.fullName = 'Please enter your full name.';
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid university email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      nextErrors.terms = 'You must accept the terms and conditions to continue.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await signUpStudent({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (result?.session) {
        navigate('/dashboard', { replace: true });
      } else {
        setVerificationPendingEmail(trimmedEmail);
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      {!verificationPendingEmail ? (
        <div>
          <header className="mb-gutter-lg">
            <h1 className="font-headline text-headline-lg text-light-on-surface mb-gutter-xs text-balance">
              Create Your Account
            </h1>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Join ScholarSync and organize your academic journey.
            </p>
          </header>

          {submitError && (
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
              <p className="text-body-sm text-light-on-error-container">{submitError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            {/* Full Name */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Full name</span>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="Maya Lin"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                  errors.fullName ? 'border-light-error' : 'border-light-outline-variant'
                }`}
              />
              {errors.fullName && (
                <span role="alert" className="text-body-sm text-light-error">
                  {errors.fullName}
                </span>
              )}
            </label>

            {/* University Email */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">University email</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  school
                </span>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="maya.lin@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                    errors.email ? 'border-light-error' : 'border-light-outline-variant'
                  }`}
                />
              </div>
              {errors.email && (
                <span role="alert" className="text-body-sm text-light-error">
                  {errors.email}
                </span>
              )}
            </label>

            {/* Password */}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="signup-password" className="font-label text-label-md text-light-on-surface">
                Password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  lock
                </span>
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                    errors.password ? 'border-light-error' : 'border-light-outline-variant'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

              {password && (
                <div className="flex items-center gap-gutter-xs mt-1">
                  <div
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.level >= 1 ? strength.colorClass : 'bg-light-surface-container-high'
                    }`}
                  />
                  <div
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.level >= 2 ? strength.colorClass : 'bg-light-surface-container-high'
                    }`}
                  />
                  <div
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.level >= 3 ? strength.colorClass : 'bg-light-surface-container-high'
                    }`}
                  />
                  <span className={`font-label text-label-md ml-1 ${strength.textClass}`}>
                    {strength.label}
                  </span>
                </div>
              )}

              <span className="text-body-sm text-light-on-surface-variant">
                Use at least 8 characters with a mix of letters, numbers, and symbols.
              </span>
              {errors.password && (
                <span role="alert" className="text-body-sm text-light-error">
                  {errors.password}
                </span>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="signup-confirm" className="font-label text-label-md text-light-on-surface">
                Confirm password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  lock_reset
                </span>
                <input
                  id="signup-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                    errors.confirmPassword ? 'border-light-error' : 'border-light-outline-variant'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showConfirm ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {errors.confirmPassword && (
                <span role="alert" className="text-body-sm text-light-error">
                  {errors.confirmPassword}
                </span>
              )}
            </div>

            {/* Terms */}
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <label className="inline-flex items-start gap-gutter-sm cursor-pointer select-none">
                <input
                  id="signup-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-sm border-light-outline text-light-primary focus:ring-primary-lavender"
                />
                <span className="text-body-sm text-light-on-surface-variant">
                  I agree to the ScholarSync Terms of Service and Academic Integrity Policy.
                </span>
              </label>
              {errors.terms && (
                <span role="alert" className="text-body-sm text-light-error">
                  {errors.terms}
                </span>
              )}
            </div>

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-lavender focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change disabled:opacity-60"
            >
              {submitting && (
                <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
                  progress_activity
                </span>
              )}
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="text-center py-gutter-md flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-success-container text-success flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              mark_email_read
            </span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface mb-gutter-xs">
              Verify Your University Email
            </h2>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              We sent a verification link to{' '}
              <span className="font-medium text-light-on-surface">{verificationPendingEmail}</span>.
              Please check your inbox to activate your account.
            </p>
          </div>
          <div className="w-full p-3 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface-variant">
            Email verification pending — once confirmed, you can sign in to access your dashboard.
          </div>
          <Link
            to="/login"
            className="w-full inline-flex items-center justify-center px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
          >
            Return to Sign In
          </Link>
        </div>
      )}

      <footer className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant text-center">
        <p className="text-body-sm text-light-on-surface-variant">
          Already have an account?
          <Link
            to="/login"
            className="font-label text-label-md text-light-primary hover:text-primary-lavender ml-1 transition-colors duration-state-change"
          >
            Sign in.
          </Link>
        </p>
      </footer>
    </AuthLayout>
  );
}
