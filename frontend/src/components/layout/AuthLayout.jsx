import React from 'react';
import { useAuth } from '../../context/AuthContext';

export default function AuthLayout({ children }) {
  const { isConfigured } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-gutter-md py-gutter-xl bg-light-surface text-light-on-surface">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center mb-gutter-lg">
        <div className="flex items-center gap-gutter-sm mb-gutter-xs">
          <div className="w-10 h-10 rounded-md bg-light-primary flex items-center justify-center text-light-on-primary shadow-sm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 6.5C4 5.11929 5.11929 4 6.5 4H11.5V19.5H6.5C5.11929 19.5 4 18.3807 4 17V6.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M20 6.5C20 5.11929 18.8807 4 17.5 4H12.5V19.5H17.5C18.8807 19.5 20 18.3807 20 17V6.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M7.5 8.5H9.5M7.5 11.5H9.5M14.5 8.5H16.5M14.5 11.5H16.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
            ScholarSync
          </span>
        </div>
        <p className="text-body-sm text-light-on-surface-variant">Discover. Learn. Stay Ahead.</p>
      </div>

      {/* Main Card */}
      <main className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm">
        {!isConfigured && (
          <div
            role="status"
            className="mb-gutter-md p-3 rounded bg-warning-container border border-warning/20 flex items-start gap-gutter-sm"
          >
            <span
              className="material-symbols-outlined text-[18px] text-warning mt-0.5 shrink-0"
              aria-hidden="true"
            >
              info
            </span>
            <p className="text-body-sm text-on-warning-container">
              Supabase environment variables are not configured yet. Add{' '}
              <code className="font-mono text-mono-sm">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-mono-sm">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono text-mono-sm">frontend/.env</code> to enable authentication.
            </p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
