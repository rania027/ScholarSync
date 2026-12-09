import React from 'react';

export default function ErrorMessage({
  title = 'Something went wrong',
  message,
  onRetry = null,
  retryLabel = 'Retry',
  compact = false,
}) {
  if (compact) {
    return (
      <div
        role="alert"
        className="p-3 rounded bg-light-error-container border border-light-error/20 flex items-start gap-gutter-sm"
      >
        <span className="material-symbols-outlined text-[18px] text-light-error mt-0.5 shrink-0" aria-hidden="true">
          error
        </span>
        <p className="text-body-sm text-light-on-error-container">{message}</p>
      </div>
    );
  }

  return (
    <section
      role="alert"
      className="bg-light-surface-container-lowest border border-light-error/30 rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md"
    >
      <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          cloud_off
        </span>
      </div>
      <div>
        <h2 className="font-headline text-title-lg text-light-on-surface">{title}</h2>
        {message && (
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">{message}</p>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
        >
          {retryLabel}
        </button>
      )}
    </section>
  );
}
