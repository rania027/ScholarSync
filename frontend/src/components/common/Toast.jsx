import React from 'react';

export default function Toast({ message, type = 'success' }) {
  if (!message) return null;

  const isError = type === 'error';
  return (
    <div
      role="status"
      className="fixed bottom-6 right-6 z-50 bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-3 shadow-lg flex items-center gap-gutter-sm"
    >
      <span
        className={`material-symbols-outlined text-[20px] ${isError ? 'text-light-error' : 'text-success'}`}
        aria-hidden="true"
      >
        {isError ? 'error' : 'check_circle'}
      </span>
      <span className="text-body-sm text-light-on-surface">{message}</span>
    </div>
  );
}
