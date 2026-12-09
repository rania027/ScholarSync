import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../lib/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/explore', label: 'Explore Resources', icon: 'explore', matchPrefix: ['/explore', '/resources'] },
  { to: '/summarizer', label: 'AI Notes Summarizer', icon: 'auto_awesome' },
  { to: '/bookmarks', label: 'My Bookmarks', icon: 'bookmarks' },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onOpenSettings,
}) {
  const location = useLocation();
  const { profile, user, isAdmin } = useAuth();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Student';
  const roleLabel = isAdmin ? 'Authorized Admin' : 'Student Account';
  const initials = getInitials(profile?.full_name, user?.email);

  const isRouteActive = (item) => {
    if (item.matchPrefix) {
      return item.matchPrefix.some((prefix) => location.pathname.startsWith(prefix));
    }
    return location.pathname === item.to;
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed lg:static inset-y-0 left-0 z-40 min-h-screen bg-light-surface-container-lowest border-r border-light-outline-variant flex flex-col justify-between transform transition-all duration-surface-enter ease-surface-enter shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="h-16 px-gutter-md flex items-center justify-between border-b border-light-outline-variant">
            <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-8 h-8 rounded bg-light-primary flex items-center justify-center text-light-on-primary shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M4 6.5C4 5.11929 5.11929 4 6.5 4H11.5V19.5H6.5C5.11929 19.5 4 18.3807 4 17V6.5Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M20 6.5C20 5.11929 18.8807 4 17.5 4H12.5V19.5H17.5C18.8807 19.5 20 18.3807 20 17V6.5Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              {!collapsed && (
                <span className="font-headline text-title-lg text-light-on-surface tracking-tight truncate">
                  ScholarSync
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                dock_to_right
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="p-gutter-sm flex flex-col gap-gutter-xs mt-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-light-primary-container text-light-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${active ? 'icon-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}

            <div className="my-gutter-xs border-t border-light-outline-variant" />

            {isAdmin && (
              <Link
                to="/admin"
                onClick={onCloseMobile}
                aria-current={location.pathname === '/admin' ? 'page' : undefined}
                title={collapsed ? 'Admin Panel' : undefined}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${
                  location.pathname === '/admin'
                    ? 'bg-light-primary-container text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      location.pathname === '/admin' ? 'icon-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    admin_panel_settings
                  </span>
                  {!collapsed && <span className="truncate">Admin Panel</span>}
                </span>
                {!collapsed && (
                  <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-primary font-label text-label-md shrink-0">
                    Admin
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenSettings();
              }}
              title={collapsed ? 'Settings' : undefined}
              className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-lg transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                settings
              </span>
              {!collapsed && <span>Settings</span>}
            </button>
          </nav>
        </div>

        {/* User Profile Section */}
        <div className="p-gutter-md border-t border-light-outline-variant">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-light-primary-container text-light-primary font-label text-label-md flex items-center justify-center shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="font-label text-label-md text-light-on-surface truncate">
                  {displayName}
                </p>
                <p className="text-body-sm text-light-on-surface-variant truncate">{roleLabel}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
