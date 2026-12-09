import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingIndicator from '../components/common/LoadingIndicator';
import Toast from '../components/common/Toast';
import AppShell from '../components/layout/AppShell';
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

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [recentResources, setRecentResources] = useState([]);
  const [bookmarkIds, setBookmarkIds] = useState(new Set());
  const [stats, setStats] = useState({
    totalResources: 0,
    availableSubjects: 0,
    myBookmarks: 0,
    recentlyAdded: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyBookmarkId, setBusyBookmarkId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 2600);
  };

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [recentResp, facets, userBookmarks] = await Promise.all([
        fetchResources({ page: 1, pageSize: 4 }),
        fetchAllResourceFacets(),
        fetchUserBookmarkIds(user.id),
      ]);

      setRecentResources(recentResp.items);
      setBookmarkIds(userBookmarks);
      setStats({
        totalResources: facets.totalCount,
        availableSubjects: facets.subjects.length,
        myBookmarks: userBookmarks.size,
        recentlyAdded: facets.recentCount,
      });
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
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
        setStats((s) => ({ ...s, myBookmarks: Math.max(0, s.myBookmarks - 1) }));
        showToast('Removed from your bookmarks.');
      } else {
        await addBookmark(user.id, resource.id);
        setBookmarkIds((prev) => new Set(prev).add(resource.id));
        setStats((s) => ({ ...s, myBookmarks: s.myBookmarks + 1 }));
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

  const firstName = (profile?.full_name || '').trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'Student';

  return (
    <AppShell title="Dashboard">
      {/* Welcome Section + Prominent Global Search */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Welcome back, {firstName}!
          </h1>
          <p className="text-body-lg text-light-on-surface-variant mt-gutter-xs text-pretty">
            Your academic resources, all in one place.
          </p>
        </div>
        <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-gutter-sm">
          <div className="relative flex-1 flex items-center">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
            >
              search
            </span>
            <input
              type="search"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search notes, question papers, subjects..."
              aria-label="Search notes, question papers, subjects"
              className="w-full pl-11 pr-4 py-3 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender focus:bg-light-surface-container-lowest focus:ring-2 focus:ring-light-primary-container transition-colors duration-state-change"
            />
          </div>
          <button
            type="submit"
            className="px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change shrink-0"
          >
            Search
          </button>
        </form>
      </section>

      {/* Four Compact Statistics Cards (Real Supabase counts) */}
      <section aria-label="Resource statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total Resources</h2>
            <span className="material-symbols-outlined text-[20px] text-primary-lavender" aria-hidden="true">
              library_books
            </span>
          </header>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : stats.totalResources}
          </p>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Available Subjects</h2>
            <span className="material-symbols-outlined text-[20px] text-primary-lavender" aria-hidden="true">
              menu_book
            </span>
          </header>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : stats.availableSubjects}
          </p>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">My Bookmarks</h2>
            <span className="material-symbols-outlined text-[20px] text-primary-lavender" aria-hidden="true">
              bookmark
            </span>
          </header>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : stats.myBookmarks}
          </p>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Added This Week</h2>
            <span className="material-symbols-outlined text-[20px] text-primary-lavender" aria-hidden="true">
              new_releases
            </span>
          </header>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : stats.recentlyAdded}
          </p>
        </article>
      </section>

      {/* Three Prominent Quick-Access Cards */}
      <section aria-label="Quick access" className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-title-lg text-light-on-surface">Quick Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
          <Link
            to="/explore"
            className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm hover:border-primary-lavender hover:bg-light-surface-container-low transition-colors duration-state-change flex flex-col gap-gutter-sm"
          >
            <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                explore
              </span>
            </div>
            <header>
              <h3 className="font-title text-title-md text-light-on-surface">Explore Resources</h3>
              <p className="text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Browse lecture notes, question papers, and reference PDFs.
              </p>
            </header>
          </Link>

          <Link
            to="/summarizer"
            className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm hover:border-primary-lavender hover:bg-light-surface-container-low transition-colors duration-state-change flex flex-col gap-gutter-sm"
          >
            <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                auto_awesome
              </span>
            </div>
            <header>
              <h3 className="font-title text-title-md text-light-on-surface">AI Notes Summarizer</h3>
              <p className="text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Turn lengthy academic notes into clear, structured summaries.
              </p>
            </header>
          </Link>

          <Link
            to="/bookmarks"
            className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm hover:border-primary-lavender hover:bg-light-surface-container-low transition-colors duration-state-change flex flex-col gap-gutter-sm"
          >
            <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                bookmarks
              </span>
            </div>
            <header>
              <h3 className="font-title text-title-md text-light-on-surface">My Bookmarks</h3>
              <p className="text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Revisit the study materials you saved for exam prep.
              </p>
            </header>
          </Link>
        </div>
      </section>

      {/* Recently Added Resources */}
      <section aria-label="Recently Added Resources" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface">Recently Added Resources</h2>
          <Link
            to="/explore"
            className="font-label text-label-md text-light-primary hover:text-primary-lavender inline-flex items-center gap-1 transition-colors duration-state-change"
          >
            <span>View all</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>

        {loading && (
          <LoadingIndicator
            title="Loading academic resources..."
            subtitle="Fetching the latest study materials from your library."
          />
        )}

        {!loading && error && (
          <ErrorMessage
            title="Unable to load dashboard resources"
            message={error}
            onRetry={loadDashboard}
          />
        )}

        {!loading && !error && recentResources.length === 0 && (
          <EmptyState
            icon="library_books"
            title="No academic resources uploaded yet"
            description="Once administrators upload lecture notes or question papers, they will appear here."
            actionLabel="Open AI Summarizer"
            actionTo="/summarizer"
          />
        )}

        {!loading && !error && recentResources.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            {recentResources.map((resource) => (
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
          </div>
        )}
      </section>

      <Toast message={toast.message} type={toast.type} />
    </AppShell>
  );
}
