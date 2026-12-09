import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import Toast from '../components/common/Toast';
import AppShell from '../components/layout/AppShell';
import FilterControls from '../components/resources/FilterControls';
import ResourceCard from '../components/resources/ResourceCard';
import { useAuth } from '../context/AuthContext';
import {
  addBookmark,
  fetchUserBookmarkIds,
  removeBookmark,
} from '../services/bookmarksService';
import {
  downloadResourcePdf,
  fetchAllResourceFacets,
  fetchResources,
} from '../services/resourcesService';

const PAGE_SIZE = 12;

export default function ExploreResourcesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [subject, setSubject] = useState('all');
  const [semester, setSemester] = useState('all');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  const [resources, setResources] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [facets, setFacets] = useState({ subjects: [], semesters: [] });
  const [bookmarkIds, setBookmarkIds] = useState(new Set());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyBookmarkId, setBusyBookmarkId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 2600);
  };

  // Load dynamic subject/semester facets + bookmarks once
  useEffect(() => {
    let active = true;
    async function loadInitialMeta() {
      if (!user) return;
      try {
        const [facetData, bmIds] = await Promise.all([
          fetchAllResourceFacets(),
          fetchUserBookmarkIds(user.id),
        ]);
        if (!active) return;
        setFacets({ subjects: facetData.subjects, semesters: facetData.semesters });
        setBookmarkIds(bmIds);
      } catch {
        // Non-fatal: main query will surface any connection errors
      }
    }
    loadInitialMeta();
    return () => {
      active = false;
    };
  }, [user]);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { items, total } = await fetchResources({
        search,
        subject,
        semester,
        category,
        page,
        pageSize: PAGE_SIZE,
      });
      setResources(items);
      setTotalCount(total);
    } catch (err) {
      setError(err.message || 'There was a temporary connection issue fetching the resource library.');
    } finally {
      setLoading(false);
    }
  }, [search, subject, semester, category, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLibrary();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadLibrary]);

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
    if (value.trim()) {
      setSearchParams({ q: value.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setSubject('all');
    setSemester('all');
    setCategory('all');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const handleToggleBookmark = async (resource) => {
    if (!user) return;
    setBusyBookmarkId(resource.id);
    const currentlyBookmarked = bookmarkIds.has(resource.id);
    try {
      if (currentlyBookmarked) {
        await removeBookmark(user.id, resource.id);
        setBookmarkIds((prev) => {
          const next = new Set(prev);
          next.delete(resource.id);
          return next;
        });
        showToast('Removed from your bookmarks.');
      } else {
        await addBookmark(user.id, resource.id);
        setBookmarkIds((prev) => new Set(prev).add(resource.id));
        showToast('Saved to your bookmarks.');
      }
    } catch (err) {
      showToast(err.message || 'Could not update bookmark.', 'error');
    } finally {
      setBusyBookmarkId('');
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

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <AppShell
      title="Explore Resources"
      searchValue={search}
      onSearchChange={handleSearchChange}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Explore Resources</h1>
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
            Find the study materials you need.
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <FilterControls
        search={search}
        subject={subject}
        semester={semester}
        category={category}
        subjects={facets.subjects}
        semesters={facets.semesters}
        totalCount={totalCount}
        onSearchChange={handleSearchChange}
        onSubjectChange={(val) => {
          setSubject(val);
          setPage(1);
        }}
        onSemesterChange={(val) => {
          setSemester(val);
          setPage(1);
        }}
        onCategoryChange={(val) => {
          setCategory(val);
          setPage(1);
        }}
        onClearFilters={handleResetFilters}
      />

      {/* Loading Skeleton State */}
      {loading && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md" aria-label="Loading resources">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg animate-pulse flex flex-col gap-gutter-md"
            >
              <div className="flex gap-2">
                <div className="h-5 w-24 rounded-full bg-light-surface-container" />
                <div className="h-5 w-20 rounded-full bg-light-surface-container-low" />
              </div>
              <div className="h-5 w-4/5 rounded bg-light-surface-container" />
              <div className="h-4 w-1/2 rounded bg-light-surface-container-low" />
              <div className="h-9 w-full rounded bg-light-surface-container-low mt-2" />
            </div>
          ))}
        </section>
      )}

      {/* Error State */}
      {!loading && error && (
        <ErrorMessage
          title="Unable to load academic resources"
          message={error}
          onRetry={loadLibrary}
        />
      )}

      {/* Empty State */}
      {!loading && !error && resources.length === 0 && (
        <EmptyState
          icon="search_off"
          title="No matching resources found"
          description="Try clearing your filters or searching with a different subject keyword."
          actionLabel="Reset Filters"
          onAction={handleResetFilters}
        />
      )}

      {/* Results Grid */}
      {!loading && !error && resources.length > 0 && (
        <>
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
            {resources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                bookmarked={bookmarkIds.has(resource.id)}
                bookmarkBusy={busyBookmarkId === resource.id}
                downloading={downloadingId === resource.id}
                onToggleBookmark={handleToggleBookmark}
                onDownload={handleDownload}
              />
            ))}
          </section>

          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant"
            >
              <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      <Toast message={toast.message} type={toast.type} />
    </AppShell>
  );
}
