import React, { useState } from 'react';
import Navbar from './Navbar';
import SettingsModal from './SettingsModal';
import Sidebar from './Sidebar';

export default function AppShell({
  title,
  backTo = null,
  backLabel = 'Back to Resources',
  showSearch = true,
  searchValue = '',
  onSearchChange = null,
  maxWidthClass = 'max-w-6xl',
  children,
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title={title}
          backTo={backTo}
          backLabel={backLabel}
          showSearch={showSearch}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main
          className={`flex-1 w-full ${maxWidthClass} mx-auto px-gutter-md lg:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-lg`}
        >
          {children}
        </main>
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
