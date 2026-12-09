import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../lib/formatters';

export default function Navbar({
  title,
  backTo = null,
  backLabel = 'Back to Resources',
  showSearch = true,
  searchValue = '',
  onSearchChange = null,
  onOpenMobileSidebar,
  onOpenSettings,
}) {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchValue);
  const menuRef = useRef(null);

  useEffect(() => {
    setLocalQuery(searchValue);
  }, [searchValue]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Student';
  const email = profile?.email || user?.email || '';
  const initials = getInitials(profile?.full_name, email);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = localQuery.trim();
    if (onSearchChange) {
      onSearchChange(localQuery);
    } else {
      navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            menu
          </span>
        </button>

        {backTo ? (
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-primary-lavender transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>{backLabel}</span>
          </Link>
        ) : (
          <span className="font-title text-title-md text-light-on-surface truncate">{title}</span>
        )}
      </div>

      {showSearch && (
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md relative items-center">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={localQuery}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              if (onSearchChange) onSearchChange(e.target.value);
            }}
            placeholder="Search resources..."
            aria-label="Global resource search"
            className="w-full pl-9 pr-3.5 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender focus:bg-light-surface-container-lowest transition-colors duration-state-change"
          />
        </form>
      )}

      {/* Profile Dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="true"
          className="flex items-center gap-gutter-sm p-1.5 pr-2.5 rounded-full border border-light-outline-variant hover:border-primary-lavender bg-light-surface-container-lowest transition-colors duration-state-change"
        >
          <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary font-label text-label-md flex items-center justify-center">
            {initials}
          </span>
          <span className="hidden sm:inline font-label text-label-md text-light-on-surface max-w-[140px] truncate">
            {displayName}
          </span>
          <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">
            expand_more
          </span>
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-lg py-1.5 z-30">
            <div className="px-3.5 py-2 border-b border-light-outline-variant">
              <p className="font-label text-label-md text-light-on-surface truncate">{displayName}</p>
              <p className="text-body-sm text-light-on-surface-variant truncate">{email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSettings();
              }}
              className="w-full text-left px-3.5 py-2 text-body-sm text-light-on-surface hover:bg-light-surface-container-low flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">
                settings
              </span>
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-3.5 py-2 text-body-sm text-light-error hover:bg-light-error-container/40 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
