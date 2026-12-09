import React from 'react';

export default function BookmarkButton({
  bookmarked,
  onToggle,
  disabled = false,
  variant = 'icon',
}) {
  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={bookmarked}
        className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded font-label text-label-lg transition-colors duration-state-change disabled:opacity-60 ${
          bookmarked
            ? 'bg-light-primary-container text-light-primary hover:opacity-90'
            : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
        }`}
      >
        <span
          className={`material-symbols-outlined text-[18px] ${bookmarked ? 'icon-filled' : ''}`}
          aria-hidden="true"
        >
          {bookmarked ? 'bookmark' : 'bookmark_border'}
        </span>
        <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark resource'}
      title={bookmarked ? 'Remove bookmark' : 'Bookmark resource'}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-sm transition-colors duration-state-change shrink-0 disabled:opacity-60 ${
        bookmarked
          ? 'text-light-primary bg-light-primary-container hover:bg-light-error-container hover:text-light-error'
          : 'text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low'
      }`}
    >
      <span
        className={`material-symbols-outlined text-[20px] ${bookmarked ? 'icon-filled' : ''}`}
        aria-hidden="true"
      >
        {bookmarked ? 'bookmark' : 'bookmark_border'}
      </span>
    </button>
  );
}
