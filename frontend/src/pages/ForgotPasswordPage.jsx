import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { sendPasswordResetEmail } from '../services/authService';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { isRecoveryMode } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentToEmail, setSentToEmail] = useState('');

  useEffect(() => {
    if (isRecoveryMode) {
      navigate('/reset-password', { replace: true });
    }
  }, [isRecoveryMode, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailError('');
    setSubmitError('');

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordResetEmail(trimmed);
      setSentToEmail(trimmed);
    } catch (err) {
      setSubmitError(err.message || 'Unable to send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      {!sentToEmail ? (
        <div>
          <header className="mb-gutter-lg">
            <h1 className="font-headline text-headline-lg text-light-on-surface mb-gutter-xs text-balance">
              Forgot Password?
            </h1>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Enter the university email linked to your account and we will send you a password reset link.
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
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="maya.lin@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border text-light-on-surface placeholder:text-light-on-surface-variant text-body-md focus:outline-none focus:border-primary-lavender focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change ${
                    emailError ? 'border-light-error' : 'border-light-outline-variant'
                  }`}
                />
              </div>
              {emailError && (
                <span role="alert" className="text-body-sm text-light-error">
                  {emailError}
                </span>
              )}
            </label>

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
              <span>{submitting ? 'Sending...' : 'Send Reset Link'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="text-center py-gutter-sm flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-success-container text-success flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              forward_to_inbox
            </span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface mb-gutter-xs">
              Check Your Email
            </h2>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              If an account exists for{' '}
              <span className="font-medium text-light-on-surface">{sentToEmail}</span>, you will
              receive a password reset link shortly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSentToEmail('')}
            className="font-label text-label-md text-light-primary hover:text-primary-lavender transition-colors duration-state-change"
          >
            Try a different email address
          </button>
        </div>
      )}

      <footer className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-primary-lavender transition-colors duration-state-change"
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
