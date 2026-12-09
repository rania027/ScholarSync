import React from 'react';
import { Link } from 'react-router-dom';
import { formatFileSize } from '../../lib/formatters';
import BookmarkButton from './BookmarkButton';

export default function ResourceCard({
  resource,
  bookmarked = false,
  bookmarkBusy = false,
  downloading = false,
  onToggleBookmark,
  onDownload,
  showSizeBadge = true,
}) {
  const metaParts = [resource.subject, resource.semester].filter(Boolean).join(' · ');

  return (
    <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm hover:border-primary-lavender transition-colors duration-state-change flex flex-col justify-between gap-gutter-md">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {resource.category && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                {resource.category}
              </span>
            )}
            {showSizeBadge && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm">
                PDF · {formatFileSize(resource.file_size)}
              </span>
            )}
          </div>
          <h3 className="font-title text-title-md text-light-on-surface mt-gutter-xs break-words">
            {resource.title}
          </h3>
          {metaParts && (
            <p className="text-body-sm text-light-on-surface-variant">{metaParts}</p>
          )}
        </div>

        <BookmarkButton
          bookmarked={bookmarked}
          disabled={bookmarkBusy}
          onToggle={() => onToggleBookmark(resource)}
        />
      </header>

      <footer className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
        <Link
          to={`/resources/${resource.id}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-primary-lavender transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            visibility
          </span>
          <span>View</span>
        </Link>
        <button
          type="button"
          disabled={downloading}
          onClick={() => onDownload(resource)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {downloading ? 'progress_activity' : 'download'}
          </span>
          <span>{downloading ? 'Preparing...' : 'Download'}</span>
        </button>
      </footer>
    </article>
  );
}
