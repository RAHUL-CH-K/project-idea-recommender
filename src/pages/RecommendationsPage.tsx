import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Columns3,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AnimatedCounter,
  SkeletonCard,
} from '../components/MotionPrimitives.tsx';
import { ProjectCompareDrawer } from '../components/ProjectCompareDrawer.tsx';
import {
  SegmentedTabs,
  SelectableChip,
  SpringToggle,
} from '../components/SelectionControls.tsx';
import {
  ACADEMIC_YEARS,
  DIFFICULTY_LEVELS,
  PROJECT_DOMAINS,
} from '../data/seedData.ts';
import { isProjectSuitableForYear } from '../services/matchingEngine.ts';
import type {
  AcademicYear,
  AppRoute,
  DifficultyLevel,
  DiscoveryTag,
  ProjectDomain,
  ProjectRecommendation,
} from '../types/index.ts';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';

interface RecommendationsPageProps {
  recommendations: ProjectRecommendation[];
  studentSkillsCount?: number;
  initialDomainFilter?: DomainFilter;
  initialSearchQuery?: string;
  pendingProjectId: string | null;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenProject: (projectId: string) => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

type DomainFilter = 'All' | ProjectDomain;
type DifficultyFilter = 'All' | DifficultyLevel;
type YearFilter = 'All' | AcademicYear;
type DurationFilter = 'All' | 'short' | 'medium' | 'long';
type SortMode = 'match' | 'duration' | 'difficulty' | 'portfolio';

const PAGE_SIZE = 12;

type DiscoveryLens = 'all' | DiscoveryTag;

const DISCOVERY_LENS_LABELS: Record<DiscoveryTag, string> = {
  ready_now: 'Ready Now',
  growth_stretch: 'Growth Stretch',
  beginner_friendly: 'Beginner Friendly',
  portfolio_worthy: 'Portfolio Worthy',
  skill_unlock: 'Unlocks Skills',
};

const DIFF_ORDER: Record<DifficultyLevel, number> = {
  Beginner: 1,
  'Beginner to Intermediate': 2,
  Intermediate: 3,
  Advanced: 4,
  Expert: 5,
};

export function RecommendationsPage({
  recommendations,
  studentSkillsCount = 0,
  initialDomainFilter = 'All',
  initialSearchQuery = '',
  pendingProjectId,
  isLoading = false,
  error = null,
  onRetry,
  onOpenProject,
  onToggleSave,
  onNavigate,
}: RecommendationsPageProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [domainFilter, setDomainFilter] = useState<DomainFilter>(initialDomainFilter);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('All');
  const [yearFilter, setYearFilter] = useState<YearFilter>('All');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('All');
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [discoveryLens, setDiscoveryLens] = useState<DiscoveryLens>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('match');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (projectId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(projectId)) {
        return prev.filter((id) => id !== projectId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), projectId];
      }
      return [...prev, projectId];
    });
  };

  const compareProjects = useMemo(
    () =>
      compareIds
        .map((id) => recommendations.find((p) => p.id === id))
        .filter((p): p is ProjectRecommendation => Boolean(p)),
    [compareIds, recommendations],
  );

  const availableSkills = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const project of recommendations) {
      const seenInProject = new Set<string>();
      for (const skill of project.requiredSkills) {
        const key = skill.trim().toLowerCase();
        if (!key || seenInProject.has(key)) continue;
        seenInProject.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: skill.trim(), count: 1 });
        }
      }
    }
    return Array.from(counts.values()).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [recommendations]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const targetSkill = skillFilter.trim().toLowerCase();

    return recommendations
      .filter((project) => {
        if (domainFilter !== 'All' && project.domain !== domainFilter) return false;
        if (difficultyFilter !== 'All' && project.difficulty !== difficultyFilter) {
          return false;
        }
        if (
          yearFilter !== 'All' &&
          !isProjectSuitableForYear(project.difficulty, yearFilter)
        ) {
          return false;
        }
        if (durationFilter === 'short' && project.estimatedWeeks > 8) return false;
        if (
          durationFilter === 'medium' &&
          (project.estimatedWeeks < 9 || project.estimatedWeeks > 10)
        ) {
          return false;
        }
        if (durationFilter === 'long' && project.estimatedWeeks < 11) return false;
        if (
          skillFilter !== 'All' &&
          !project.requiredSkills.some((s) => s.trim().toLowerCase() === targetSkill)
        ) {
          return false;
        }
        if (savedOnly && !project.isSaved) return false;
        if (
          discoveryLens !== 'all' &&
          !project.discoveryTags.includes(discoveryLens)
        ) {
          return false;
        }
        if (!query) return true;

        const searchable = [
          project.title,
          project.summary,
          project.domain,
          project.problemStatement,
          project.proposedSolution,
          ...project.requiredSkills,
          ...project.technologies,
        ]
          .join(' ')
          .toLowerCase();
        return searchable.includes(query);
      })
      .sort((a, b) => {
        if (sortMode === 'duration') return a.estimatedWeeks - b.estimatedWeeks;
        if (sortMode === 'difficulty') {
          return DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty];
        }
        if (sortMode === 'portfolio') {
          return (b.portfolioValue ?? b.matchScore) - (a.portfolioValue ?? a.matchScore);
        }
        if (a.isSuitableLevel !== b.isSuitableLevel) {
          return a.isSuitableLevel ? -1 : 1;
        }
        return b.matchScore - a.matchScore;
      });
  }, [
    recommendations,
    searchQuery,
    domainFilter,
    difficultyFilter,
    yearFilter,
    durationFilter,
    skillFilter,
    discoveryLens,
    savedOnly,
    sortMode,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setDomainFilter('All');
    setDifficultyFilter('All');
    setYearFilter('All');
    setDurationFilter('All');
    setSkillFilter('All');
    setDiscoveryLens('all');
    setSavedOnly(false);
    setSortMode('match');
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Discover Projects
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            {recommendations.length > 0
              ? `Browse ${recommendations.length} curated blueprints across ${PROJECT_DOMAINS.length} domains, ranked for your skills.`
              : 'Browse personalized project blueprints across all supported domains.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="inline-flex items-center gap-2 self-start rounded-full border border-white/[0.1] bg-[#13131A] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.2] hover:bg-[#191922] hover:text-white whitespace-nowrap md:self-auto"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
          <span>Update Skills</span>
        </button>
      </div>

      {studentSkillsCount === 0 && (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/20 px-5 py-4 sm:flex-row sm:items-center"
        >
          <p className="text-xs leading-relaxed text-amber-100">
            Add your skills in <strong className="text-white">Student Profile</strong> to
            unlock personalized match scores and skill-gap analysis.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="shrink-0 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-black hover:bg-amber-300 whitespace-nowrap"
          >
            Add Skills
          </button>
        </div>
      )}

      {/* Search & Essential Filter Bar */}
      <section aria-label="Filter and search projects" className="saas-card space-y-4 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, description, skill, or tech..."
              aria-label="Search project recommendations"
              className="saas-input w-full py-2.5 pl-10 pr-4 text-sm placeholder:text-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-white/[0.09] bg-[#0B0B10] px-3 py-1.5">
              <SpringToggle
                id="saved-only-toggle"
                checked={savedOnly}
                onChange={setSavedOnly}
                label="Saved Only"
              />
            </div>

            <button
              type="button"
              aria-expanded={showAdvancedFilters}
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                showAdvancedFilters
                  ? 'border-violet-500/40 bg-violet-500/12 text-white'
                  : 'border-white/[0.09] bg-[#0B0B10] text-zinc-300 hover:border-white/[0.18] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              <span>{showAdvancedFilters ? 'Hide Filters' : 'More Filters'}</span>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showAdvancedFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: SAAS_EASE }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-3 lg:grid-cols-5">
                <select
                  aria-label="Filter by difficulty"
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as DifficultyFilter)}
                  className="saas-input px-3 py-2 text-xs font-medium"
                >
                  <option value="All">All Difficulties</option>
                  {DIFFICULTY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by academic year suitability"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value as YearFilter)}
                  className="saas-input px-3 py-2 text-xs font-medium"
                >
                  <option value="All">All Years</option>
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by project duration"
                  value={durationFilter}
                  onChange={(e) => setDurationFilter(e.target.value as DurationFilter)}
                  className="saas-input px-3 py-2 text-xs font-medium"
                >
                  <option value="All">All Durations</option>
                  <option value="short">Short (≤ 8 wks)</option>
                  <option value="medium">Medium (9–10 wks)</option>
                  <option value="long">Long (11+ wks)</option>
                </select>

                <select
                  aria-label="Filter by required skill"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  className="saas-input px-3 py-2 text-xs font-medium"
                >
                  <option value="All">All Required Skills</option>
                  {availableSkills.map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label} ({item.count})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Sort projects"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="saas-input px-3 py-2 text-xs font-medium"
                >
                  <option value="match">Sort: Highest Match</option>
                  <option value="duration">Sort: Shortest Timeline</option>
                  <option value="difficulty">Sort: Difficulty Tier</option>
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-3 border-t border-white/[0.07] pt-4">
          <SegmentedTabs<DiscoveryLens>
            layoutId="rec-lens-pill"
            ariaLabel="Filter by discovery goal"
            value={discoveryLens}
            onChange={(val) => setDiscoveryLens(val)}
            options={[
              { value: 'all', label: 'All Picks', badge: recommendations.length },
              {
                value: 'ready_now',
                label: 'Ready Now',
                badge: recommendations.filter((p) =>
                  p.discoveryTags.includes('ready_now'),
                ).length,
              },
              {
                value: 'growth_stretch',
                label: 'Growth Stretch',
                badge: recommendations.filter((p) =>
                  p.discoveryTags.includes('growth_stretch'),
                ).length,
              },
              {
                value: 'beginner_friendly',
                label: 'Beginner',
                badge: recommendations.filter((p) =>
                  p.discoveryTags.includes('beginner_friendly'),
                ).length,
              },
              {
                value: 'portfolio_worthy',
                label: 'Portfolio',
                badge: recommendations.filter((p) =>
                  p.discoveryTags.includes('portfolio_worthy'),
                ).length,
              },
              {
                value: 'skill_unlock',
                label: 'Unlocks Skills',
                badge: recommendations.filter((p) =>
                  p.discoveryTags.includes('skill_unlock'),
                ).length,
              },
            ]}
          />

          <SegmentedTabs<DomainFilter>
            layoutId="rec-domain-pill"
            ariaLabel="Filter by project domain"
            value={domainFilter}
            onChange={(val) => setDomainFilter(val)}
            options={[
              {
                value: 'All' as DomainFilter,
                label: 'All Domains',
                badge: recommendations.length,
              },
              ...PROJECT_DOMAINS.filter((d) =>
                recommendations.some((p) => p.domain === d),
              ).map((domain) => ({
                value: domain as DomainFilter,
                label: domain,
                badge: recommendations.filter((p) => p.domain === domain).length,
              })),
            ]}
          />
        </div>

        <AnimatePresence>
          {(domainFilter !== 'All' ||
            difficultyFilter !== 'All' ||
            yearFilter !== 'All' ||
            durationFilter !== 'All' ||
            skillFilter !== 'All' ||
            savedOnly) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: SAAS_EASE }}
              className="flex flex-wrap items-center gap-2 overflow-hidden pt-1"
            >
              <span className="text-[11px] text-zinc-500">Active filters:</span>
              <AnimatePresence>
                {domainFilter !== 'All' && (
                  <SelectableChip
                    key="chip-domain"
                    label={`Domain: ${domainFilter}`}
                    selected
                    removable
                    onRemove={() => setDomainFilter('All')}
                  />
                )}
                {difficultyFilter !== 'All' && (
                  <SelectableChip
                    key="chip-diff"
                    label={`Difficulty: ${difficultyFilter}`}
                    selected
                    removable
                    onRemove={() => setDifficultyFilter('All')}
                  />
                )}
                {yearFilter !== 'All' && (
                  <SelectableChip
                    key="chip-year"
                    label={`Year: ${yearFilter}`}
                    selected
                    removable
                    onRemove={() => setYearFilter('All')}
                  />
                )}
                {durationFilter !== 'All' && (
                  <SelectableChip
                    key="chip-dur"
                    label={`Duration: ${durationFilter}`}
                    selected
                    removable
                    onRemove={() => setDurationFilter('All')}
                  />
                )}
                {skillFilter !== 'All' && (
                  <SelectableChip
                    key="chip-skill"
                    label={`Skill: ${skillFilter}`}
                    selected
                    removable
                    onRemove={() => setSkillFilter('All')}
                  />
                )}
                {savedOnly && (
                  <SelectableChip
                    key="chip-saved"
                    label="Saved Only"
                    selected
                    removable
                    onRemove={() => setSavedOnly(false)}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <div className="flex items-center justify-between text-xs text-zinc-400">
        <p>
          Showing{' '}
          <span className="font-mono font-semibold text-white">
            {filteredProjects.length}
          </span>{' '}
          of {recommendations.length} projects
        </p>
        {(searchQuery ||
          domainFilter !== 'All' ||
          difficultyFilter !== 'All' ||
          yearFilter !== 'All' ||
          durationFilter !== 'All' ||
          skillFilter !== 'All' ||
          savedOnly) && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-violet-400 hover:text-violet-300"
          >
            Reset all filters
          </button>
        )}
      </div>

      {isLoading && recommendations.length === 0 ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <span className="sr-only">Loading Projects...</span>
          <SkeletonCard className="h-44" />
          <SkeletonCard className="h-44" />
          <SkeletonCard className="h-44" />
        </div>
      ) : error && recommendations.length === 0 ? (
        <div role="alert" className="saas-card border-red-500/40 p-10 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-red-400" aria-hidden="true" />
          <p className="mt-4 font-display text-lg font-semibold text-white">
            Unable to Load Projects
          </p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-400">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              Retry
            </button>
          )}
        </div>
      ) : filteredProjects.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, ease: SAAS_EASE }}
          className="saas-card p-10 text-center"
        >
          <p className="font-display text-lg font-semibold text-white">
            No projects match your current filters
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Try clearing your search keyword, selecting another domain, or turning off Saved
            Only.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
          >
            Reset All Filters
          </button>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredProjects
              .slice(
                (Math.min(currentPage, Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE))) - 1) *
                  PAGE_SIZE,
                Math.min(currentPage, Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE))) *
                  PAGE_SIZE,
              )
              .map((project, index) => {
              const isBusy = pendingProjectId === project.id;
              const isCompared = compareIds.includes(project.id);
              return (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(index * 0.02, 0.12),
                    ease: SAAS_EASE,
                  }}
                >
                  <article className="saas-card-interactive p-6">
                    <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                          <span className="font-semibold text-violet-300">
                            {project.domain}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{project.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {project.estimatedWeeks} weeks
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{project.teamSize}</span>
                          {project.discoveryTags[0] && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-200">
                                {DISCOVERY_LENS_LABELS[project.discoveryTags[0]]}
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="mt-2 font-display text-xl font-semibold text-white">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="text-left transition-colors hover:text-violet-300"
                          >
                            {project.title}
                          </button>
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                          {project.summary}
                        </p>

                        <p className="mt-2 text-xs leading-relaxed text-violet-200/90">
                          <strong className="font-semibold text-violet-300">
                            Why it fits:{' '}
                          </strong>
                          {project.matchReason}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-medium text-zinc-400">
                            Match
                          </span>
                          <span className="font-mono text-2xl font-bold tabular-nums text-violet-300">
                            <AnimatedCounter value={project.matchScore} suffix="%" />
                          </span>
                        </div>
                        <div className="hidden sm:block text-right">
                          <p className="font-mono text-[10px] tabular-nums text-zinc-400">
                            {project.matchedSkills.length}/{project.requiredSkills.length} skills · ~{project.totalPrepHours}h prep
                          </p>
                          <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-violet-500"
                              style={{
                                width: `${
                                  project.requiredSkills.length > 0
                                    ? Math.round(
                                        (project.matchedSkills.length /
                                          project.requiredSkills.length) *
                                          100,
                                      )
                                    : 100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {project.requiredSkills.slice(0, 5).map((skill) => {
                          const matched = project.matchedSkills.includes(skill);
                          return (
                            <span
                              key={skill}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 ${
                                matched
                                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/[0.08] bg-[#0B0B10] text-zinc-400'
                              }`}
                            >
                              {matched && (
                                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                              )}
                              <span>{skill}</span>
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCompare(project.id)}
                          aria-pressed={isCompared}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            isCompared
                              ? 'border-violet-500/45 bg-violet-500/15 text-violet-200'
                              : 'border-white/[0.09] bg-[#0B0B10] text-zinc-400 hover:border-white/[0.2] hover:text-white'
                          }`}
                        >
                          <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                        </button>

                        <motion.button
                          type="button"
                          disabled={isBusy}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onToggleSave(project.id, project.isSaved)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            project.isSaved
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                              : 'border-white/[0.09] bg-[#0B0B10] text-zinc-200 hover:border-white/[0.2] hover:text-white'
                          }`}
                        >
                          <motion.span
                            key={project.isSaved ? 'saved' : 'unsaved'}
                            initial={{ scale: 0.7 }}
                            animate={{ scale: 1 }}
                            transition={APPLE_SPRING}
                            className="inline-flex"
                          >
                            {project.isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </motion.span>
                          <span>{project.isSaved ? 'Saved' : 'Save'}</span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onOpenProject(project.id)}
                          className="group inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
                        >
                          <span>View Project</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </motion.button>
                      </div>
                    </div>
                  </article>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {filteredProjects.length > PAGE_SIZE && (
        <nav
          aria-label="Project catalog pagination"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111114] px-4 py-3 text-xs text-zinc-400"
        >
          <span>
            Showing{' '}
            <strong className="font-mono text-white">
              {(Math.min(currentPage, Math.ceil(filteredProjects.length / PAGE_SIZE)) - 1) *
                PAGE_SIZE +
                1}
              –
              {Math.min(
                Math.min(currentPage, Math.ceil(filteredProjects.length / PAGE_SIZE)) * PAGE_SIZE,
                filteredProjects.length,
              )}
            </strong>{' '}
            of <strong className="font-mono text-white">{filteredProjects.length}</strong> projects
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 font-mono text-zinc-300">
              Page {Math.min(currentPage, Math.ceil(filteredProjects.length / PAGE_SIZE))} /{' '}
              {Math.ceil(filteredProjects.length / PAGE_SIZE)}
            </span>
            <button
              type="button"
              disabled={currentPage >= Math.ceil(filteredProjects.length / PAGE_SIZE)}
              onClick={() => {
                setCurrentPage((p) =>
                  Math.min(Math.ceil(filteredProjects.length / PAGE_SIZE), p + 1),
                );
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </nav>
      )}

      {/* Floating Comparison Bar */}
      <AnimatePresence>
        {compareProjects.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.2, ease: SAAS_EASE }}
            className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/[0.15] bg-[#13131A]/95 px-5 py-2.5 shadow-2xl backdrop-blur-xl"
          >
            <span className="text-xs font-medium text-white">
              {compareProjects.length} selected for comparison
            </span>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="rounded-full bg-white px-4 py-1 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              Compare Now
            </button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ProjectCompareDrawer
        projects={compareProjects}
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        onRemoveProject={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onOpenProject={onOpenProject}
      />
    </div>
  );
}
