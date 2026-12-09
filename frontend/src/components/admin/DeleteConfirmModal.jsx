import React from 'react';

export default function DeleteConfirmModal({
  open,
  resourceTitle,
  deleting = false,
  onClose,
  onConfirm,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      aria-describedby="delete-modal-body"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-xl">
        <header className="pb-gutter-sm">
          <h2 id="delete-modal-title" className="font-title text-title-lg text-light-on-surface">
            Delete resource?
          </h2>
        </header>
        <div id="delete-modal-body" className="pb-gutter-lg">
          <p className="text-body-md text-light-on-surface-variant">
            Are you sure you want to delete{' '}
            <span className="font-medium text-light-on-surface">{resourceTitle}</span>? This will
            permanently remove both the database record and PDF file.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="px-gutter-lg py-2 rounded bg-light-error text-light-on-error font-label text-label-lg hover:opacity-90 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </footer>
      </div>
    </div>
  );
}
