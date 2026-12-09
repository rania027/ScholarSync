import React from 'react';
import { Link } from 'react-router-dom';

export default function EmptyState({
  icon = 'search_off',
  title,
  description,
  actionLabel = '',
  actionTo = '',
  onAction = null,
}) {
  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
      <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <div>
        <h2 className="font-headline text-title-lg text-light-on-surface">{title}</h2>
        {description && (
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">{description}</p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
        >
          {actionLabel}
        </button>
      )}
    </section>
  );
}
