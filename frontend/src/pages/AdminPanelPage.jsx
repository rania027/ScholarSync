import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminResourceFormModal from '../components/admin/AdminResourceFormModal';
import DeleteConfirmModal from '../components/admin/DeleteConfirmModal';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingIndicator from '../components/common/LoadingIndicator';
import AppShell from '../components/layout/AppShell';
import { formatIsoDate } from '../lib/formatters';
import {
  adminCreateResource,
  adminDeleteResource,
  adminUpdateResource,
  fetchResources,
} from '../services/resourcesService';

export default function AdminPanelPage() {
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ message: '', type: 'success' });

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { items } = await fetchResources({ page: 1, pageSize: 100 });
      setResources(items);
    } catch (err) {
      setError(err.message || 'Unable to load academic resources.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }, [resources, search]);

  const handleOpenUpload = () => {
    setEditingResource(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (resource) => {
    setEditingResource(resource);
    setFormModalOpen(true);
  };

  const handleSaveResource = async (payload, onProgress) => {
    if (editingResource) {
      await adminUpdateResource(editingResource.id, payload, onProgress);
      setFeedback({ message: 'Resource updated successfully.', type: 'success' });
    } else {
      await adminCreateResource(payload, onProgress);
      setFeedback({ message: 'New academic resource uploaded.', type: 'success' });
    }
    await loadResources();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminDeleteResource(deleteTarget.id);
      setDeleteTarget(null);
      setFeedback({ message: 'Resource deleted from ScholarSync.', type: 'success' });
      await loadResources();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({
        message: err.message || 'Failed to delete resource.',
        type: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell title="Admin Panel" showSearch={false}>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Manage Resources</h1>
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
            Upload, update, and organize academic PDFs for ScholarSync.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenUpload}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            upload_file
          </span>
          <span>Upload Resource</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          role="status"
          className={`p-3.5 rounded border flex items-center justify-between gap-gutter-sm ${
            feedback.type === 'error'
              ? 'bg-light-error-container border-light-error/20 text-light-on-error-container'
              : 'bg-success-container border-success/20 text-on-success-container'
          }`}
        >
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`material-symbols-outlined text-[18px] ${
                feedback.type === 'error' ? 'text-light-error' : 'text-success'
              }`}
              aria-hidden="true"
            >
              {feedback.type === 'error' ? 'error' : 'check_circle'}
            </span>
            <span className="text-body-sm">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ message: '', type: 'success' })}
            aria-label="Dismiss"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Summary Count & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Total Resources:
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-primary font-label text-label-md tabular-nums">
            {resources.length}
          </span>
        </div>

        <div className="relative flex items-center w-full sm:w-72">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources..."
            aria-label="Search resources in admin table"
            className="w-full pl-9 pr-3.5 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender"
          />
        </div>
      </div>

      {loading && (
        <LoadingIndicator
          title="Loading academic library..."
          subtitle="Fetching resources for management."
        />
      )}

      {!loading && error && (
        <ErrorMessage title="Unable to load resources" message={error} onRetry={loadResources} />
      )}

      {!loading && !error && resources.length === 0 && (
        <EmptyState
          icon="upload_file"
          title="No academic resources yet"
          description="Upload your first academic PDF resource to make it available to students."
          actionLabel="Upload Resource"
          onAction={handleOpenUpload}
        />
      )}

      {/* Resource Management Table */}
      {!loading && !error && resources.length > 0 && (
        <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Resource Title
                </th>
                <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Subject
                </th>
                <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Semester
                </th>
                <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Resource Type
                </th>
                <th scope="col" className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Upload Date
                </th>
                <th scope="col" className="px-gutter-md py-3 text-right font-label text-label-md text-light-on-surface-variant">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filteredResources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-gutter-md py-8 text-center text-body-md text-light-on-surface-variant">
                    No resources match your search query.
                  </td>
                </tr>
              ) : (
                filteredResources.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-3.5 text-body-md font-medium text-light-on-surface">
                      {r.title}
                    </td>
                    <td className="px-gutter-md py-3.5 text-body-md text-light-on-surface-variant">
                      {r.subject}
                    </td>
                    <td className="px-gutter-md py-3.5 text-body-md text-light-on-surface-variant">
                      {r.semester || '—'}
                    </td>
                    <td className="px-gutter-md py-3.5">
                      {r.category ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                          {r.category}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-gutter-md py-3.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {formatIsoDate(r.created_at)}
                    </td>
                    <td className="px-gutter-md py-3.5 text-right">
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(r)}
                          aria-label={`Edit ${r.title}`}
                          className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-container transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          aria-label={`Delete ${r.title}`}
                          className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <AdminResourceFormModal
        open={formModalOpen}
        editingResource={editingResource}
        onClose={() => setFormModalOpen(false)}
        onSave={handleSaveResource}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        resourceTitle={deleteTarget?.title || 'this resource'}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppShell>
  );
}
