import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Loader2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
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
  ProjectDomain,
  ProjectRecommendation,
} from '../types/index.ts';

interface RecommendationsPageProps {
  recommendations: ProjectRecommendation[];
  studentSkillsCount?: number;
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
type SortMode = 'match' | 'duration' | 'difficulty';

const DIFF_ORDER: Record<DifficultyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function RecommendationsPage({
  recommendations,
  studentSkillsCount = 0,
  pendingProjectId,
  isLoading = false,
  error = null,
  onRetry,
  onOpenProject,
  onToggleSave,
  onNavigate,
}: RecommendationsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('All');
  const [yearFilter, setYearFilter] = useState<YearFilter>('All');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('All');
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('match');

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
        if (domainFilter !== 'All' && project.domain !== domainFilter) {
          return false;
        }
        if (difficultyFilter !== 'All' && project.difficulty !== difficultyFilter) {
          return false;
        }
        if (
          yearFilter !== 'All' &&
          !isProjectSuitableForYear(project.difficulty, yearFilter)
        ) {
          return false;
        }
        if (durationFilter === 'short' && project.estimatedWeeks > 8) {
          return false;
        }
        if (
          durationFilter === 'medium' &&
          (project.estimatedWeeks < 9 || project.estimatedWeeks > 10)
        ) {
          return false;
        }
        if (durationFilter === 'long' && project.estimatedWeeks < 11) {
          return false;
        }
        if (
          skillFilter !== 'All' &&
          !project.requiredSkills.some((s) => s.trim().toLowerCase() === targetSkill)
        ) {
          return false;
        }
        if (savedOnly && !project.isSaved) {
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
    setSavedOnly(false);
    setSortMode('match');
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Transparent DEMO Scoring Note */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Project Recommendations
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Explore all {recommendations.length > 0 ? recommendations.length : 50}{' '}
            projects fetched from Supabase across AI/ML, Web Development, Cybersecurity,
            IoT, Data Science, Mobile Development, Research, and Education.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#243452] bg-[#11192B] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#344A75] hover:text-white whitespace-nowrap md:self-auto"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
          <span>Update Skills to Recalculate</span>
        </button>
      </div>

      {studentSkillsCount === 0 && (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/20 px-5 py-4 sm:flex-row sm:items-center"
        >
          <p className="text-xs leading-relaxed text-amber-100">
            Your profile currently has no technical skills listed. Add your skills in{' '}
            <strong className="text-white">Student Profile</strong> for accurate match
            percentages and skill-gap estimates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="shrink-0 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
          >
            Add Skills
          </button>
        </div>
      )}

      {/* Search, Domain Filter Tabs & Sort Bar */}
      <section
        aria-label="Filter and search projects"
        className="space-y-4 rounded-xl border border-[#1E2B45] bg-[#11192B] p-5"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, description, skill, or tech..."
              aria-label="Search project recommendations"
              className="w-full rounded-lg border border-[#243452] bg-[#0B1221] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:col-span-6">
            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as DifficultyFilter)}
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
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
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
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
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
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
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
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
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="match">Sort: Highest Match</option>
              <option value="duration">Sort: Shortest Timeline</option>
              <option value="difficulty">Sort: Difficulty Tier</option>
            </select>
          </div>

          <div className="flex items-center lg:col-span-2">
            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-pressed={savedOnly}
              className={`w-full rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                savedOnly
                  ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                  : 'border-[#243452] bg-[#0B1221] text-slate-300 hover:text-white'
              }`}
            >
              {savedOnly ? 'Showing Saved Only' : 'Saved Only'}
            </button>
          </div>
        </div>

        {/* Interactive Domain Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1E2B45] pt-4">
          <button
            type="button"
            onClick={() => setDomainFilter('All')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              domainFilter === 'All'
                ? 'bg-blue-600 text-white'
                : 'bg-[#0B1221] text-slate-300 hover:bg-[#162038] hover:text-white'
            }`}
          >
            All Domains ({recommendations.length})
          </button>
          {PROJECT_DOMAINS.filter((d) =>
            recommendations.some((p) => p.domain === d),
          ).map((domain) => {
            const count = recommendations.filter((p) => p.domain === domain).length;
            return (
              <button
                key={domain}
                type="button"
                onClick={() => setDomainFilter(domain)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  domainFilter === domain
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#0B1221] text-slate-300 hover:bg-[#162038] hover:text-white'
                }`}
              >
                {domain} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <p className="font-mono tabular-nums">
          Showing {filteredProjects.length} of {recommendations.length} projects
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
            className="font-medium text-blue-400 hover:text-blue-300"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Loading, Error, Empty State, or Project Blueprint List */}
      {isLoading && recommendations.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-12 text-center"
        >
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-blue-400"
            aria-hidden="true"
          />
          <p className="mt-4 font-display text-lg font-semibold text-white">
            Loading Projects from Supabase...
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
            Retrieving project blueprints, required skills, and calculating match scores.
          </p>
        </div>
      ) : error && recommendations.length === 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-[#11192B] p-10 text-center"
        >
          <AlertCircle
            className="mx-auto h-7 w-7 text-red-400"
            aria-hidden="true"
          />
          <p className="mt-4 font-display text-lg font-semibold text-white">
            Unable to Load Projects from Supabase
          </p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-300">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              Retry Supabase Connection
            </button>
          )}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-10 text-center">
          <p className="font-display text-lg font-semibold text-white">
            No projects match your current filters
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Try clearing your search keyword, selecting another academic domain, or
            switching off the Saved Only filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredProjects.map((project) => {
            const isBusy = pendingProjectId === project.id;
            return (
              <article
                key={project.id}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return;
                  onOpenProject(project.id);
                }}
                className="cursor-pointer rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 transition-colors hover:border-[#2C3E61]"
              >
                {/* Top Header Row */}
                <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-5 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-semibold text-blue-300">{project.domain}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {project.estimatedWeeks} weeks
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.teamSize}</span>
                    </div>

                    <h2 className="mt-2 font-display text-xl font-semibold text-white">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="text-left transition-colors hover:text-blue-300"
                      >
                        {project.title}
                      </button>
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {project.summary}
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-blue-200/90">
                      <strong className="font-semibold text-blue-300">Why it matches: </strong>
                      {project.matchReason}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-slate-400">Match Score</span>
                      <span className="font-mono text-2xl font-bold tabular-nums text-blue-300">
                        {project.matchScore}%
                      </span>
                    </div>
                    <p className="font-mono text-[11px] tabular-nums text-slate-400">
                      Skills {project.scoreBreakdown.skillOverlapScore}/40 · Interests{' '}
                      {project.scoreBreakdown.interestAlignmentScore}/20 · Domain{' '}
                      {project.scoreBreakdown.domainAlignmentScore}/15 · Prep ~
                      {project.totalPrepHours}h
                    </p>
                  </div>
                </div>

                {/* Problem Statement & Proposed Solution */}
                <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400">
                      Problem Statement
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {project.problemStatement}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400">
                      Proposed Solution
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                      {project.proposedSolution}
                    </p>
                  </div>
                </div>

                {/* Required Skills & Technologies Metadata */}
                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#1E2B45] pt-5 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400">
                      Required Skills ({project.matchedSkills.length}/
                      {project.requiredSkills.length} matched)
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                      {project.requiredSkills.map((skill) => {
                        const matched = project.matchedSkills.includes(skill);
                        return (
                          <span
                            key={skill}
                            className={`inline-flex items-center gap-1 ${
                              matched ? 'text-emerald-300 font-medium' : 'text-amber-200/90'
                            }`}
                          >
                            {matched ? (
                              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                            ) : (
                              <span className="text-amber-400" aria-hidden="true">
                                +
                              </span>
                            )}
                            <span>{skill}</span>
                            <span className="sr-only">
                              {matched ? '(matched in profile)' : '(skill to learn)'}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-400">Technologies</h3>
                    <p className="mt-2 font-mono text-xs text-slate-300">
                      {project.technologies.join(' · ')}
                    </p>
                    {project.recommendedTechnologies.length > 0 && (
                      <p className="mt-1.5 text-xs text-indigo-300">
                        Recommended to learn: {project.recommendedTechnologies.join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2B45] pt-4">
                  <p className="text-xs text-slate-400">{project.academicFit}</p>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onToggleSave(project.id, project.isSaved)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        project.isSaved
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                          : 'border-[#243452] bg-[#0B1221] text-slate-200 hover:border-[#344A75] hover:text-white'
                      }`}
                    >
                      {project.isSaved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{project.isSaved ? 'Saved Project' : 'Save Project'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                    >
                      <span>Project Details &amp; Roadmap</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
