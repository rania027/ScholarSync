import React from 'react';

export default function LoadingIndicator({ title = 'Loading...', subtitle = '' }) {
  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center justify-center gap-gutter-md">
      <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
        <span className="material-symbols-outlined text-[26px] animate-spin" aria-hidden="true">
          progress_activity
        </span>
      </div>
      <div>
        <p className="font-title text-title-md text-light-on-surface">{title}</p>
        {subtitle && <p className="text-body-sm text-light-on-surface-variant mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
