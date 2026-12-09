import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingIndicator from '../components/common/LoadingIndicator';
import Toast from '../components/common/Toast';
import AppShell from '../components/layout/AppShell';
import BookmarkButton from '../components/resources/BookmarkButton';
import PdfViewer from '../components/resources/PdfViewer';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatFileSize, getFileNameFromPath } from '../lib/formatters';
import {
  addBookmark,
  fetchUserBookmarkIds,
  removeBookmark,
} from '../services/bookmarksService';
import {
  downloadResourcePdf,
  fetchResourceById,
  getSignedPdfUrl,
} from '../services/resourcesService';

export default function ResourceDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [resource, setResource] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [signedUrl, setSignedUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 2600);
  };

  const loadSignedPreview = useCallback(async (resObj) => {
    if (!resObj) return;
    setPdfLoading(true);
    setPdfError('');
    try {
      const { signedUrl: url } = await getSignedPdfUrl(resObj, { download: false });
      setSignedUrl(url);
    } catch (err) {
      setPdfError(err.message || 'Unable to load PDF preview from private storage.');
      setSignedUrl('');
    } finally {
      setPdfLoading(false);
    }
  }, []);

  const loadResource = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    setError('');
    try {
      const [resData, bmIds] = await Promise.all([
        fetchResourceById(id),
        fetchUserBookmarkIds(user.id),
      ]);
      setResource(resData);
      setBookmarked(bmIds.has(resData.id));
      await loadSignedPreview(resData);
    } catch (err) {
      setError(err.message || 'Unable to load this academic resource.');
    } finally {
      setLoading(false);
    }
  }, [id, user, loadSignedPreview]);

  useEffect(() => {
    loadResource();
  }, [loadResource]);

  const handleToggleBookmark = async () => {
    if (!user || !resource) return;
    setBookmarkBusy(true);
    try {
      if (bookmarked) {
        await removeBookmark(user.id, resource.id);
        setBookmarked(false);
        showToast('Removed from your bookmarks.');
      } else {
        await addBookmark(user.id, resource.id);
        setBookmarked(true);
        showToast('Resource bookmarked.');
      }
    } catch (err) {
      showToast(err.message || 'Unable to update bookmark.', 'error');
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleDownload = async () => {
    if (!resource) return;
    setDownloading(true);
    try {
      showToast('Starting PDF download...');
      await downloadResourcePdf(resource);
    } catch (err) {
      showToast(err.message || 'Failed to download PDF.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AppShell
      title="Resource Details"
      backTo="/explore"
      backLabel="Back to Resources"
      showSearch={false}
    >
      {loading && (
        <LoadingIndicator
          title="Loading resource details..."
          subtitle="Retrieving metadata and secure PDF preview."
        />
      )}

      {!loading && error && (
        <div className="flex flex-col gap-gutter-md">
          <ErrorMessage title="Resource not available" message={error} onRetry={loadResource} />
          <div className="text-center">
            <Link
              to="/explore"
              className="font-label text-label-md text-light-primary hover:text-primary-lavender"
            >
              Return to Explore Resources
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && resource && (
        <>
          {/* Resource Metadata Header Card */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm max-w-2xl">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {resource.category && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                    {resource.category}
                  </span>
                )}
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md">
                  {resource.subject}
                </span>
                {resource.semester && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md">
                    {resource.semester}
                  </span>
                )}
              </div>

              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                {resource.title}
              </h1>

              {resource.description && (
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  {resource.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs text-body-sm text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    calendar_today
                  </span>
                  <span>Uploaded {formatDate(resource.created_at)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    picture_as_pdf
                  </span>
                  <span>PDF · {formatFileSize(resource.file_size)}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <BookmarkButton
                variant="button"
                bookmarked={bookmarked}
                disabled={bookmarkBusy}
                onToggle={handleToggleBookmark}
              />
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {downloading ? 'progress_activity' : 'download'}
                </span>
                <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
              </button>
            </div>
          </section>

          {/* PDF Preview Viewer */}
          <PdfViewer
            filename={getFileNameFromPath(resource.file_path, resource.title)}
            signedUrl={signedUrl}
            loading={pdfLoading}
            error={pdfError}
            onRetry={() => loadSignedPreview(resource)}
            onDownload={handleDownload}
          />
        </>
      )}

      <Toast message={toast.message} type={toast.type} />
    </AppShell>
  );
}
