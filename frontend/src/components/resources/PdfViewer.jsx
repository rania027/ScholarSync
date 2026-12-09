import React from 'react';

export default function PdfViewer({
  filename,
  signedUrl,
  loading = false,
  error = '',
  onRetry,
  onDownload,
}) {
  return (
    <section
      aria-label="PDF Document Preview"
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-hidden flex flex-col"
    >
      {/* Viewer Toolbar */}
      <div className="px-gutter-md py-3 bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="material-symbols-outlined text-[20px] text-light-primary shrink-0" aria-hidden="true">
            description
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface truncate">
            {filename || 'document.pdf'}
          </span>
        </div>

        {signedUrl && !loading && !error && (
          <div className="flex items-center gap-gutter-sm">
            <a
              href={signedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:border-primary-lavender transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                open_in_new
              </span>
              <span>Open in New Tab</span>
            </a>
          </div>
        )}
      </div>

      {/* Loading View */}
      {loading && (
        <div className="py-24 px-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-md">
          <span
            className="material-symbols-outlined text-[36px] text-light-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <div>
            <p className="font-title text-title-md text-light-on-surface">Loading PDF preview...</p>
            <p className="text-body-sm text-light-on-surface-variant mt-1">
              Fetching document from ScholarSync private storage.
            </p>
          </div>
        </div>
      )}

      {/* Unavailable / Error View */}
      {!loading && (error || !signedUrl) && (
        <div className="py-24 px-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              broken_image
            </span>
          </div>
          <div>
            <p className="font-title text-title-md text-light-on-surface">
              PDF preview is currently unavailable
            </p>
            <p className="text-body-sm text-light-on-surface-variant mt-1">
              {error || 'You can still try downloading the file directly or refreshing the preview.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
              >
                Retry Preview
              </button>
            )}
            {onDownload && (
              <button
                type="button"
                onClick={onDownload}
                className="inline-flex items-center gap-1.5 px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  download
                </span>
                <span>Download PDF</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Ready PDF Frame */}
      {!loading && !error && signedUrl && (
        <div className="bg-light-surface-container-high/50 p-gutter-md lg:p-gutter-lg">
          <div className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded shadow-sm overflow-hidden">
            <iframe
              src={signedUrl}
              title={filename || 'PDF Preview'}
              className="w-full h-[760px] border-0"
            />
          </div>
        </div>
      )}
    </section>
  );
}
