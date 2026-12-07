import { useState, type ReactNode } from 'react';
import {
  Compass,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AppRoute, StudentProfile } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

interface WorkspaceLayoutProps {
  student: StudentProfile;
  activeRoute: AppRoute;
  breadcrumbLabel: string;
  savedCount: number;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'recommendations', label: 'Recommendations', icon: Compass },
  { route: 'uniqueness', label: 'Uniqueness Checker', icon: FileSearch },
  { route: 'team', label: 'Team Collaboration', icon: Users },
  { route: 'profile', label: 'Student Profile', icon: User },
];

export function WorkspaceLayout({
  student,
  activeRoute,
  breadcrumbLabel,
  savedCount,
  onNavigate,
  onSignOut,
  children,
}: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const primaryHeaderAction =
    activeRoute === 'recommendations' || activeRoute === 'project-details'
      ? { label: 'Edit Profile', target: 'profile' as AppRoute }
      : { label: 'Browse Projects', target: 'recommendations' as AppRoute };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B1221]">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#1E2B45] px-5">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="text-left font-display text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-white transition-colors"
          >
            Project Idea Recommender
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-400 hover:bg-[#162038] hover:text-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="mt-5 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.route ||
              (activeRoute === 'project-details' && item.route === 'recommendations');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/25'
                    : 'text-slate-300 border border-transparent hover:bg-[#11192B] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-400' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.route === 'recommendations' && savedCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {savedCount} saved
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mx-3 mt-6 border-t border-[#1E2B45] pt-5 px-2">
          <p className="text-xs font-medium text-slate-400">Workspace Mode</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Authenticated via Supabase Auth · Live 50-project catalog connected.
          </p>
        </div>
      </div>

      <div className="border-t border-[#1E2B45] p-4">
        <div className="flex items-center gap-3">
          <Avatar name={student.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-100">{student.name}</p>
            <p className="truncate text-xs text-slate-400">
              {[student.academicYear, student.department].filter(Boolean).join(' · ') ||
                'Complete your profile'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E2B45] bg-[#11192B] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-[#2C3E61] hover:bg-[#162038] hover:text-white whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080D18] text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-[#1E2B45]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-[#1E2B45] transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#1E2B45] bg-[#080D18]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1E2B45] bg-[#11192B] text-slate-300 hover:bg-[#162038] hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="text-slate-400 transition-colors hover:text-slate-200 whitespace-nowrap shrink-0"
              >
                Workspace
              </button>
              <span className="text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium text-slate-100">
                {breadcrumbLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(primaryHeaderAction.target)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {primaryHeaderAction.label}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
