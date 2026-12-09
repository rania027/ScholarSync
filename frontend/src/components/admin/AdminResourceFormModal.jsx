import React, { useEffect, useState } from 'react';
import { RESOURCE_CATEGORIES, RESOURCE_SEMESTERS } from '../../services/resourcesService';
import { validateLocalPdfFile } from '../../services/summarizerService';

export default function AdminResourceFormModal({
  open,
  editingResource = null,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(editingResource);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('Semester 5');
  const [category, setCategory] = useState('Lecture Notes');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (open) {
      if (editingResource) {
        setTitle(editingResource.title || '');
        setSubject(editingResource.subject || '');
        setSemester(editingResource.semester || 'Semester 5');
        setCategory(editingResource.category || 'Lecture Notes');
        setDescription(editingResource.description || '');
      } else {
        setTitle('');
        setSubject('');
        setSemester('Semester 5');
        setCategory('Lecture Notes');
        setDescription('');
      }
      setFile(null);
      setFormError('');
      setUploadProgress(0);
      setSubmitting(false);
    }
  }, [open, editingResource]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !subject.trim()) {
      setFormError('Please provide both a resource title and subject.');
      return;
    }

    if (!isEditing && !file) {
      setFormError('Please select a PDF file to upload.');
      return;
    }

    if (file) {
      const fileErr = validateLocalPdfFile(file);
      if (fileErr) {
        setFormError(fileErr);
        return;
      }
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      await onSave(
        {
          title: title.trim(),
          subject: subject.trim(),
          semester,
          category,
          description: description.trim(),
          file,
        },
        (pct) => setUploadProgress(pct)
      );
      onClose();
    } catch (err) {
      setFormError(err.message || 'Failed to save resource. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
          <div>
            <h2 id="resource-modal-title" className="font-title text-title-lg text-light-on-surface">
              {isEditing ? 'Edit Resource' : 'Upload Resource'}
            </h2>
            <p className="text-body-sm text-light-on-surface-variant mt-gutter-xs">
              Provide academic metadata and attach the PDF document.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="py-gutter-md flex flex-col gap-gutter-md" noValidate>
          {formError && (
            <div role="alert" className="p-2.5 rounded bg-light-error-container text-light-on-error-container text-body-sm">
              {formError}
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Resource title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Compiler Design: Lexical Analysis"
              className="w-full px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., CS 405"
                className="w-full px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Semester</span>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
              >
                {RESOURCE_SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Resource category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
            >
              {RESOURCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of what this resource covers..."
              className="w-full px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">
              {isEditing ? 'Replace PDF file (optional)' : 'PDF file upload'}
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-body-sm text-light-on-surface-variant file:mr-3 file:py-2 file:px-3.5 file:rounded file:border-0 file:bg-light-primary-container file:text-light-primary file:font-label file:text-label-md hover:file:bg-light-surface-container"
            />
          </label>

          {submitting && (file || uploadProgress > 0) && (
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-body-sm text-light-on-surface-variant">
                <span>Uploading to ScholarSync storage...</span>
                <span className="font-mono text-mono-sm tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                <div
                  className="h-full bg-light-primary transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-gutter-md py-2 rounded text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender disabled:opacity-60"
            >
              {submitting && (
                <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
                  progress_activity
                </span>
              )}
              <span>{submitting ? 'Saving...' : 'Save Resource'}</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
