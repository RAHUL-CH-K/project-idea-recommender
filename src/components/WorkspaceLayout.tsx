import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Compass,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AppRoute, ProjectIdea, StudentProfile } from '../types/index.ts';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';
import { Avatar } from './Avatar.tsx';
import { BrandMark } from './BrandMark.tsx';
import { CommandPalette } from './CommandPalette.tsx';
import { AnimatedMenu, GlassPopover } from './GlassPopover.tsx';
import { MagneticButton } from './MotionPrimitives.tsx';

interface WorkspaceLayoutProps {
  student: StudentProfile;
  activeRoute: AppRoute;
  breadcrumbLabel: string;
  savedCount: number;
  savedProjectIds?: string[];
  projects?: ProjectIdea[];
  onNavigate: (route: AppRoute) => void;
  onOpenProject?: (projectId: string) => void;
  onBrowseFilter?: (opts: { domain?: string; query?: string }) => void;
  onSignOut: () => void;
  children: ReactNode;
}

interface NavItemConfig {
  route: AppRoute;
  label: string;
  group: 'Workspace' | 'Tools' | 'Account';
  icon: typeof LayoutDashboard;
  hoverMotion: Record<string, number>;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    route: 'dashboard',
    label: 'Dashboard',
    group: 'Workspace',
    icon: LayoutDashboard,
    hoverMotion: { scale: 1.1 },
  },
  {
    route: 'recommendations',
    label: 'Discover Projects',
    group: 'Workspace',
    icon: Compass,
    hoverMotion: { rotate: 18, scale: 1.06 },
  },
  {
    route: 'uniqueness',
    label: 'Uniqueness & AI',
    group: 'Tools',
    icon: FileSearch,
    hoverMotion: { x: 2, scale: 1.06 },
  },
  {
    route: 'team',
    label: 'Team Collaboration',
    group: 'Tools',
    icon: Users,
    hoverMotion: { scale: 1.08, y: -1 },
  },
  {
    route: 'profile',
    label: 'Student Profile',
    group: 'Account',
    icon: User,
    hoverMotion: { y: -1, scale: 1.06 },
  },
];

const NAV_GROUPS: ('Workspace' | 'Tools' | 'Account')[] = [
  'Workspace',
  'Tools',
  'Account',
];

export function WorkspaceLayout({
  student,
  activeRoute,
  breadcrumbLabel,
  savedCount,
  savedProjectIds = [],
  projects = [],
  onNavigate,
  onOpenProject,
  onBrowseFilter,
  onSignOut,
  children,
}: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hoveredRoute, setHoveredRoute] = useState<AppRoute | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const profileMenuAnchorRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    mobileCloseButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const primaryHeaderAction =
    activeRoute === 'recommendations' || activeRoute === 'project-details'
      ? { label: 'Edit Profile', target: 'profile' as AppRoute }
      : { label: 'Discover Projects', target: 'recommendations' as AppRoute };

  const renderSidebar = (collapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-[#0E0E13]">
      <div>
        <div
          className={`flex h-16 items-center border-b border-white/[0.07] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            aria-label="Project Idea Recommender Dashboard"
            className="flex items-center gap-2.5 text-left font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-zinc-200 transition-colors"
          >
            <BrandMark className="h-7 w-7" />
            {!collapsed && <span>Project Recommender</span>}
          </button>

          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {isMobile && (
            <button
              ref={mobileCloseButtonRef}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                mobileMenuButtonRef.current?.focus();
              }}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {!isMobile && collapsed && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              aria-label="Expand sidebar"
              className="rounded-lg border border-white/[0.08] bg-[#13131A] p-2 text-zinc-400 transition-colors hover:border-white/[0.16] hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <nav aria-label="Workspace navigation" className="mt-4 space-y-5 px-2.5">
          {NAV_GROUPS.map((groupName) => {
            const groupItems = NAV_ITEMS.filter((i) => i.group === groupName);
            return (
              <div key={groupName}>
                {!collapsed && (
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {groupName}
                  </p>
                )}
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      activeRoute === item.route ||
                      (activeRoute === 'project-details' &&
                        item.route === 'recommendations');
                    const isHovered = hoveredRoute === item.route;

                    return (
                      <div key={item.route} className="relative">
                        <motion.button
                          type="button"
                          onClick={() => handleNavClick(item.route)}
                          onMouseEnter={() => setHoveredRoute(item.route)}
                          onMouseLeave={() => setHoveredRoute(null)}
                          whileTap={{ scale: 0.98 }}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={collapsed ? item.label : undefined}
                          className={`relative flex w-full items-center rounded-lg py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                            collapsed ? 'justify-center px-2' : 'justify-between px-3'
                          } ${
                            isActive
                              ? 'text-white'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId={
                                isMobile
                                  ? 'workspace-nav-pill-mobile'
                                  : 'workspace-nav-pill'
                              }
                              transition={APPLE_SPRING}
                              className="absolute inset-0 rounded-lg border border-violet-500/35 bg-violet-500/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                              aria-hidden="true"
                            />
                          )}
                          {!isActive && isHovered && (
                            <motion.span
                              layoutId={isMobile ? undefined : 'workspace-nav-hover'}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.14, ease: SAAS_EASE }}
                              className="absolute inset-0 rounded-lg bg-white/[0.04]"
                              aria-hidden="true"
                            />
                          )}

                          <span className="relative z-10 flex items-center gap-2.5">
                            <motion.span
                              animate={
                                isHovered && !isActive
                                  ? item.hoverMotion
                                  : { scale: 1, rotate: 0, x: 0, y: 0 }
                              }
                              transition={APPLE_SPRING}
                              className="inline-flex items-center justify-center"
                            >
                              <Icon
                                className={`h-4 w-4 shrink-0 transition-colors ${
                                  isActive
                                    ? 'text-violet-400'
                                    : isHovered
                                      ? 'text-white'
                                      : 'text-zinc-500'
                                }`}
                                aria-hidden="true"
                              />
                            </motion.span>
                            {!collapsed && <span>{item.label}</span>}
                          </span>

                          {!collapsed &&
                            item.route === 'recommendations' &&
                            savedCount > 0 && (
                              <span className="relative z-10 rounded-full border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-300">
                                {savedCount}
                              </span>
                            )}
                        </motion.button>

                        <AnimatePresence>
                          {collapsed && isHovered && (
                            <motion.div
                              initial={{ opacity: 0, x: -4, scale: 0.96 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0, x: -4, scale: 0.96 }}
                              transition={{ duration: 0.14, ease: SAAS_EASE }}
                              className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 rounded-lg border border-white/[0.12] bg-[#13131A]/95 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl backdrop-blur-xl whitespace-nowrap"
                            >
                              {item.label}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/[0.07] p-3">
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'gap-2.5 px-1'
          }`}
        >
          <Avatar name={student.name} size="sm" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {student.name}
              </p>
              <p className="truncate text-[11px] text-zinc-400">
                {[student.academicYear, student.department].filter(Boolean).join(' · ') ||
                  'Complete profile'}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          aria-label={collapsed ? 'Sign Out' : undefined}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#13131A] py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:bg-[#191922] hover:text-white whitespace-nowrap ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#08080B] text-slate-50 lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:border-r lg:border-white/[0.07] transition-[width] duration-200 ease-out ${
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-[248px]'
        }`}
      >
        {renderSidebar(isCollapsed, false)}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-white/[0.07] transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderSidebar(false, true)}
      </aside>

      {/* Main Workspace Area */}
      <div
        className={`flex min-h-screen flex-1 flex-col transition-[padding] duration-200 ease-out ${
          isCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
        }`}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#08080B]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={mobileMenuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#13131A] text-zinc-300 hover:bg-[#191922] hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="text-zinc-400 transition-colors hover:text-white whitespace-nowrap shrink-0"
              >
                Workspace
              </button>
              <span className="text-zinc-600" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium text-white">
                {breadcrumbLabel}
              </span>
            </nav>
          </div>

          <div className="hidden md:flex items-center">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open quick command palette"
              className="inline-flex items-center gap-3 rounded-full border border-white/[0.1] bg-[#13131A]/90 px-4 py-1.5 text-xs text-zinc-400 backdrop-blur-xl transition-colors hover:border-white/[0.2] hover:text-white"
            >
              <Search className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              <span>Search projects or jump...</span>
              <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <MagneticButton
              type="button"
              onClick={() => onNavigate(primaryHeaderAction.target)}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap shrink-0"
            >
              {primaryHeaderAction.label}
            </MagneticButton>

            <div className="relative">
              <button
                ref={profileMenuAnchorRef}
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label="Account quick menu"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-[#13131A] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.18] hover:text-white"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="hidden sm:inline max-w-[96px] truncate">
                  {student.name.split(' ')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <GlassPopover
                open={profileMenuOpen}
                onClose={() => setProfileMenuOpen(false)}
                anchorRef={profileMenuAnchorRef}
                ariaLabel="Account quick menu"
              >
                <AnimatedMenu
                  onAfterSelect={() => setProfileMenuOpen(false)}
                  items={[
                    {
                      id: 'menu-profile',
                      label: 'Student Profile',
                      icon: <User className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />,
                      onSelect: () => onNavigate('profile'),
                    },
                    {
                      id: 'menu-recs',
                      label: 'Discover Projects',
                      hint: `${savedCount} saved`,
                      icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
                      onSelect: () => onNavigate('recommendations'),
                    },
                    {
                      id: 'menu-uniq',
                      label: 'Uniqueness & AI',
                      icon: <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />,
                      onSelect: () => onNavigate('uniqueness'),
                    },
                    {
                      id: 'menu-signout',
                      label: 'Sign Out',
                      danger: true,
                      icon: <LogOut className="h-3.5 w-3.5" aria-hidden="true" />,
                      onSelect: onSignOut,
                    },
                  ]}
                />
              </GlassPopover>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 focus:outline-none"
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        projects={projects}
        savedProjectIds={savedProjectIds}
        onClose={() => setCommandOpen(false)}
        onNavigate={onNavigate}
        onBrowseFilter={onBrowseFilter}
        onOpenProject={(projectId) => {
          if (onOpenProject) {
            onOpenProject(projectId);
          } else {
            onNavigate('recommendations');
          }
        }}
      />
    </div>
  );
}
