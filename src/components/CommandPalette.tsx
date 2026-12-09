import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  Compass,
  Cpu,
  FileSearch,
  Layers,
  LayoutDashboard,
  Search,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { PROJECT_DOMAINS } from '../data/seedData.ts';
import type { AppRoute, ProjectIdea } from '../types/index.ts';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';

interface CommandPaletteProps {
  open: boolean;
  projects: ProjectIdea[];
  savedProjectIds?: string[];
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenProject: (projectId: string) => void;
  onBrowseFilter?: (opts: { domain?: string; query?: string }) => void;
}

const ROUTE_COMMANDS: {
  id: string;
  route: AppRoute;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'nav-dashboard',
    route: 'dashboard',
    label: 'Go to Dashboard',
    subtitle: 'Personal workspace, featured pick, and recent projects',
    icon: LayoutDashboard,
  },
  {
    id: 'nav-recommendations',
    route: 'recommendations',
    label: 'Discover Projects',
    subtitle: 'Search, filter, and compare curated project blueprints',
    icon: Compass,
  },
  {
    id: 'nav-uniqueness',
    route: 'uniqueness',
    label: 'Uniqueness & AI Checker',
    subtitle: 'Check project originality & get Gemini insights',
    icon: FileSearch,
  },
  {
    id: 'nav-enma',
    route: 'enma',
    label: 'ENMA Intelligence Hub',
    subtitle: 'Multi-step planner, advisor, debugger, career & fusion',
    icon: Cpu,
  },
  {
    id: 'nav-team',
    route: 'team',
    label: 'Team Collaboration',
    subtitle: 'Teams, invitations, and complementary peers',
    icon: Users,
  },
  {
    id: 'nav-profile',
    route: 'profile',
    label: 'Student Profile',
    subtitle: 'Update skills, interests, and difficulty preferences',
    icon: User,
  },
];

export function CommandPalette({
  open,
  projects,
  savedProjectIds = [],
  onClose,
  onNavigate,
  onOpenProject,
  onBrowseFilter,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const indexedSkillsAndTech = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const p of projects) {
      const seen = new Set<string>();
      for (const token of [...p.requiredSkills, ...p.technologies]) {
        const clean = token.trim();
        const key = clean.toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const curr = counts.get(key);
        if (curr) {
          curr.count += 1;
        } else {
          counts.set(key, { label: clean, count: 1 });
        }
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [projects]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedRoutes = ROUTE_COMMANDS.filter(
      (r) =>
        !q ||
        r.label.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q),
    ).map((r) => ({
      id: r.id,
      badge: 'Page',
      title: r.label,
      subtitle: r.subtitle,
      icon: r.icon,
      action: () => onNavigate(r.route),
    }));

    const savedSet = new Set(savedProjectIds);
    const savedMatches = projects
      .filter(
        (p) =>
          savedSet.has(p.id) &&
          (!q ||
            p.title.toLowerCase().includes(q) ||
            p.domain.toLowerCase().includes(q)),
      )
      .slice(0, 3)
      .map((p) => ({
        id: `saved-${p.id}`,
        badge: 'Saved',
        title: p.title,
        subtitle: `${p.domain} · ${p.difficulty} · ${p.estimatedWeeks}w`,
        icon: Bookmark,
        action: () => onOpenProject(p.id),
      }));

    const matchedProjects = projects
      .filter(
        (p) =>
          !savedSet.has(p.id) &&
          (!q ||
            p.title.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q) ||
            p.domain.toLowerCase().includes(q) ||
            p.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
            p.technologies.some((t) => t.toLowerCase().includes(q))),
      )
      .slice(0, q ? 5 : 2)
      .map((p) => ({
        id: `proj-${p.id}`,
        badge: 'Project',
        title: p.title,
        subtitle: `${p.domain} · ${p.difficulty} · ${p.estimatedWeeks}w`,
        icon: Compass,
        action: () => onOpenProject(p.id),
      }));

    const matchedDomains = q
      ? PROJECT_DOMAINS.filter((d) => {
          const count = projects.filter((p) => p.domain === d).length;
          return count > 0 && d.toLowerCase().includes(q);
        })
          .slice(0, 3)
          .map((d) => {
            const count = projects.filter((p) => p.domain === d).length;
            return {
              id: `domain-${d}`,
              badge: 'Category',
              title: `Browse ${d} projects`,
              subtitle: `${count} indexed ${count === 1 ? 'blueprint' : 'blueprints'}`,
              icon: Layers,
              action: () =>
                onBrowseFilter
                  ? onBrowseFilter({ domain: d })
                  : onNavigate('recommendations'),
            };
          })
      : [];

    const matchedTech = q
      ? indexedSkillsAndTech
          .filter((item) => item.label.toLowerCase().includes(q))
          .slice(0, 4)
          .map((item) => ({
            id: `skill-${item.label}`,
            badge: 'Skill / Tech',
            title: `Projects using ${item.label}`,
            subtitle: `${item.count} indexed ${item.count === 1 ? 'project' : 'projects'}`,
            icon: Sparkles,
            action: () =>
              onBrowseFilter
                ? onBrowseFilter({ query: item.label })
                : onNavigate('recommendations'),
          }))
      : [];

    return [
      ...matchedRoutes,
      ...savedMatches,
      ...matchedDomains,
      ...matchedTech,
      ...matchedProjects,
    ];
  }, [
    query,
    projects,
    savedProjectIds,
    indexedSkillsAndTech,
    onNavigate,
    onOpenProject,
    onBrowseFilter,
  ]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(timer);
      previousFocusRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          items.length > 0 ? (prev - 1 + items.length) % items.length : 0,
        );
      } else if (event.key === 'Enter' && items[activeIndex]) {
        event.preventDefault();
        items[activeIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, items, activeIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: SAAS_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[14vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.12] bg-[#13131A]/95 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search projects, domains, skills, tech, or pages..."
                aria-label="Search commands and projects"
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <kbd className="rounded border border-white/[0.1] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>

            <div
              role="listbox"
              aria-label="Command results"
              className="max-h-80 overflow-y-auto p-2"
            >
              {items.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-xs font-medium text-zinc-300">
                    No matching projects, categories, skills, or pages found.
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Try searching a domain (e.g. AI/ML, IoT) or technology (e.g. Python, React).
                  </p>
                </div>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      className={`relative flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                        isActive ? 'text-white' : 'text-zinc-400'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="cmd-active-pill"
                          transition={APPLE_SPRING}
                          className="absolute inset-0 rounded-xl border border-violet-500/30 bg-violet-500/12"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 flex min-w-0 items-center gap-3">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-violet-400' : 'text-zinc-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-xs font-semibold">
                              {item.title}
                            </span>
                            <span className="shrink-0 rounded border border-white/[0.08] bg-[#0B0B10] px-1.5 py-0.5 text-[9px] font-medium text-zinc-400">
                              {item.badge}
                            </span>
                          </span>
                          <span className="block truncate text-[11px] text-zinc-500">
                            {item.subtitle}
                          </span>
                        </span>
                      </span>
                      <ArrowRight
                        className={`relative z-10 h-3.5 w-3.5 shrink-0 transition-transform ${
                          isActive ? 'translate-x-0.5 text-violet-400' : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
