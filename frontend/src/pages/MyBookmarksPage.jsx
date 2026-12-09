import React, { useCallback, useEffect, useMemo, useState } from 'react';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingIndicator from '../components/common/LoadingIndicator';
import Toast from '../components/common/Toast';
import AppShell from '../components/layout/AppShell';
import ResourceCard from '../components/resources/ResourceCard';
import { useAuth } from '../context/AuthContext';
import { fetchUserBookmarkedResources, removeBookmark } from '../services/bookmarksService';
import { downloadResourcePdf } from '../services/resourcesService';

export default function MyBookmarksPage() {
  const { user } = useAuth();

  const [bookmarks, setBookmarks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 2600);
  };

  const loadBookmarks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserBookmarkedResources(user.id);
      setBookmarks(data);
    } catch (err) {
      setError(err.message || 'Unable to load your saved resources.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const filteredBookmarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bookmarks;
    return bookmarks.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }, [bookmarks, search]);

  const handleRemoveBookmark = async (resource) => {
    if (!user) return;
    setBusyId(resource.id);
    try {
      await removeBookmark(user.id, resource.id);
      setBookmarks((prev) => prev.filter((item) => item.id !== resource.id));
      showToast('Bookmark removed.');
    } catch (err) {
      showToast(err.message || 'Unable to remove bookmark.', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDownload = async (resource) => {
    setDownloadingId(resource.id);
    try {
      showToast(`Preparing download for ${resource.title}...`);
      await downloadResourcePdf(resource);
    } catch (err) {
      showToast(err.message || 'Unable to download PDF.', 'error');
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <AppShell title="My Bookmarks">
      {/* Header & Search within Saved */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">My Bookmarks</h1>
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
            Quick access to your saved study materials.
          </p>
        </div>

        <div className="relative flex items-center w-full sm:w-64">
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
            placeholder="Search saved resources..."
            aria-label="Search within saved resources"
            className="w-full pl-9 pr-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender"
          />
        </div>
      </div>

      {loading && (
        <LoadingIndicator
          title="Loading your bookmarks..."
          subtitle="Retrieving saved academic resources from your account."
        />
      )}

      {!loading && error && (
        <ErrorMessage title="Unable to load bookmarks" message={error} onRetry={loadBookmarks} />
      )}

      {!loading && !error && bookmarks.length === 0 && (
        <EmptyState
          icon="bookmark_border"
          title="You haven't saved any resources yet."
          description="Bookmark lecture notes, question papers, and guides to find them here anytime."
          actionLabel="Explore Resources"
          actionTo="/explore"
        />
      )}

      {!loading && !error && bookmarks.length > 0 && filteredBookmarks.length === 0 && (
        <EmptyState
          icon="search_off"
          title="No matching saved resources"
          description="Try clearing your search filter to view all your bookmarked materials."
          actionLabel="Clear Search"
          onAction={() => setSearch('')}
        />
      )}

      {!loading && !error && filteredBookmarks.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
          {filteredBookmarks.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              bookmarked={true}
              bookmarkBusy={busyId === resource.id}
              downloading={downloadingId === resource.id}
              onToggleBookmark={handleRemoveBookmark}
              onDownload={handleDownload}
              showSizeBadge={false}
            />
          ))}
        </section>
      )}

      <Toast message={toast.message} type={toast.type} />
    </AppShell>
  );
}
