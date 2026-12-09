import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Compass,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { GuidedOnboarding } from '../components/GuidedOnboarding.tsx';
import {
  AnimatedArcGauge,
  SkeletonCard,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives.tsx';
import { SegmentedTabs } from '../components/SelectionControls.tsx';
import { runEnmaProgressReadiness } from '../services/enma/enmaOrchestrator.ts';
import type {
  ActivityItem,
  AppRoute,
  ComplementaryTeammate,
  ProjectRecommendation,
  StudentProfile,
} from '../types/index.ts';

interface DashboardPageProps {
  student: StudentProfile;
  recommendations: ProjectRecommendation[];
  teammates: ComplementaryTeammate[];
  pendingInvitationsCount?: number;
  recentProjectIds?: string[];
  activity: ActivityItem[];
  pendingProjectId: string | null;
  isLoadingProjects?: boolean;
  projectsError?: string | null;
  onRetryProjects?: () => void;
  onOpenProject: (projectId: string) => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
  onSaveProfile?: (
    updated: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
  ) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMinutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function DashboardPage({
  student,
  recommendations,
  recentProjectIds = [],
  activity,
  pendingProjectId,
  isLoadingProjects = false,
  projectsError = null,
  onRetryProjects,
  onOpenProject,
  onToggleSave,
  onSaveProfile,
  onNavigate,
}: DashboardPageProps) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const readinessInsight = useMemo(
    () =>
      recommendations.length > 0
        ? runEnmaProgressReadiness(student, recommendations)
        : null,
    [student, recommendations],
  );

  const featuredProject = recommendations[0] ?? null;
  const pickedProjects = recommendations.slice(1, 5);
  const savedProjects = recommendations.filter((p) => p.isSaved);
  const recentProjects = useMemo(
    () =>
      recentProjectIds
        .map((id) => recommendations.find((p) => p.id === id))
        .filter((p): p is ProjectRecommendation => Boolean(p))
        .slice(0, 4),
    [recentProjectIds, recommendations],
  );

  const topMissingSkills = useMemo(() => {
    const counts = new Map<string, { skill: string; count: number }>();
    for (const proj of recommendations.slice(0, 5)) {
      for (const gap of proj.missingSkills) {
        const key = gap.skill.toLowerCase();
        const curr = counts.get(key) ?? { skill: gap.skill, count: 0 };
        curr.count += 1;
        counts.set(key, curr);
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [recommendations]);

  const isNewUser = student.skills.length === 0;

  if ((isNewUser || showOnboarding) && onSaveProfile) {
    return (
      <div className="space-y-8">
        <section className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome, {student.name}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Answer a few quick questions so we can recommend projects tailored to you.
            </p>
          </div>
          {!isNewUser && (
            <button
              type="button"
              onClick={() => setShowOnboarding(false)}
              className="text-xs font-medium text-zinc-400 hover:text-white"
            >
              Back to Workspace
            </button>
          )}
        </section>

        <GuidedOnboarding
          student={student}
          onSaveProfile={async (updated) => {
            await onSaveProfile(updated);
            setShowOnboarding(false);
          }}
          onCancel={!isNewUser ? () => setShowOnboarding(false) : undefined}
        />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Personal Workspace Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-violet-400">
            {[student.academicYear, student.department, student.preferredDomain]
              .filter(Boolean)
              .join(' · ') || 'Personal Project Workspace'}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {student.name}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-zinc-400">
            Your top project match, personalized skill insights, and active build progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onSaveProfile && (
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#13131A] px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.2] hover:bg-[#191922] hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              <span>Guided Setup</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('recommendations')}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98]"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Discover Projects</span>
          </button>
        </div>
      </section>

      {/* ENMA Command & Readiness Strip (from real persisted data) */}
      {readinessInsight?.status === 'success' && readinessInsight.data && (
        <section
          aria-label="Project command summary"
          className="grid grid-cols-1 gap-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-4 sm:grid-cols-3 sm:items-center sm:p-5"
        >
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Workspace Readiness</span>
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
              {readinessInsight.data.overallReadinessPercent}% · ~
              {readinessInsight.data.predictedRemainingWeeks}w remaining
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-400">Active Milestones</p>
            <p className="mt-1 font-mono text-sm font-semibold text-zinc-200">
              {readinessInsight.data.completedMilestonesTotal}/
              {readinessInsight.data.totalMilestonesAcrossActive} phases ·{' '}
              {savedProjects.length} saved
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-medium text-zinc-400">Next Action</p>
            <p className="mt-1 truncate text-xs font-medium text-emerald-300">
              {readinessInsight.data.prioritizedNextActions[0] ??
                'Explore recommendations to start'}
            </p>
          </div>
        </section>
      )}

      {/* Featured Recommendation */}
      {isLoadingProjects && recommendations.length === 0 ? (
        <SkeletonCard className="h-56" />
      ) : projectsError && recommendations.length === 0 ? (
        <div role="alert" className="saas-card border-red-500/35 p-8 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-red-400" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-white">
            Unable to load project recommendations
          </p>
          <p className="mt-1 text-xs text-zinc-400">{projectsError}</p>
          {onRetryProjects && (
            <button
              type="button"
              onClick={onRetryProjects}
              className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        featuredProject && (
          <section aria-label="Featured top match">
            <SpotlightCard className="p-6 sm:p-7">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-violet-500/35 bg-violet-500/12 px-2.5 py-0.5 font-medium text-violet-300">
                      Top Match
                    </span>
                    <span className="text-zinc-400">{featuredProject.domain}</span>
                    <span className="text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-400">{featuredProject.difficulty}</span>
                    <span className="text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-zinc-400">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {featuredProject.estimatedWeeks}w
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-bold text-white sm:text-2xl">
                    <button
                      type="button"
                      onClick={() => onOpenProject(featuredProject.id)}
                      className="text-left transition-colors hover:text-violet-300"
                    >
                      {featuredProject.title}
                    </button>
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
                    {featuredProject.summary}
                  </p>

                  <p className="mt-2.5 text-xs text-violet-300/90">
                    {featuredProject.matchReason}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProject(featuredProject.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98]"
                    >
                      <span>View Blueprint</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={pendingProjectId === featuredProject.id}
                      onClick={() =>
                        onToggleSave(featuredProject.id, featuredProject.isSaved)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                        featuredProject.isSaved
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/[0.1] bg-[#0B0B10] text-zinc-300 hover:border-white/[0.2] hover:text-white'
                      }`}
                    >
                      {featuredProject.isSaved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{featuredProject.isSaved ? 'Saved' : 'Save Project'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border-t border-white/[0.08] pt-5 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                  <AnimatedArcGauge
                    value={featuredProject.matchScore}
                    label="Match Score"
                    sublabel={`${featuredProject.matchedSkills.length}/${featuredProject.requiredSkills.length} skills ready`}
                  />
                </div>
              </div>
            </SpotlightCard>
          </section>
        )
      )}

      {/* Projects Picked For You */}
      {pickedProjects.length > 0 && (
        <section aria-labelledby="picked-heading">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2
              id="picked-heading"
              className="font-display text-lg font-semibold text-white"
            >
              Projects picked for you
            </h2>
            <div className="flex items-center gap-3">
              <SegmentedTabs<'grid' | 'list'>
                ariaLabel="Project layout mode"
                layoutId="dash-layout-mode"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'grid', label: 'Grid' },
                  { value: 'list', label: 'List' },
                ]}
              />
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <StaggerGroup
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-5 md:grid-cols-2'
                : 'space-y-3'
            }
          >
            {pickedProjects.map((project) => {
              const isBusy = pendingProjectId === project.id;
              return (
                <StaggerItem key={project.id}>
                  <article className="saas-card-interactive flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <span className="font-medium text-violet-300">
                            {project.domain}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{project.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {project.estimatedWeeks}w
                          </span>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-violet-300">
                          {project.matchScore}%
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-display text-base font-semibold text-white">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="text-left transition-colors hover:text-violet-300"
                        >
                          {project.title}
                        </button>
                      </h3>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {project.summary}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.technologies.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleSave(project.id, project.isSaved)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                          project.isSaved
                            ? 'text-emerald-400'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {project.isSaved ? (
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{project.isSaved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white transition-colors hover:text-violet-300"
                      >
                        <span>Open Project</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </section>
      )}

      {/* Supporting Insights: Skill Strengths & Gaps + Saved / Recently Viewed + Activity */}
      <div className="grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-8 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-7">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Your Skill Snapshot
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Skills you already hold and high-impact gaps across your top matches.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-4">
              <p className="text-xs font-medium text-emerald-400">
                Active Skills ({student.skills.length})
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {student.skills.slice(0, 8).map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-200"
                  >
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-4">
              <p className="text-xs font-medium text-amber-300">
                Suggested Skills to Learn
              </p>
              {topMissingSkills.length === 0 ? (
                <p className="mt-3 text-xs text-zinc-400">
                  Your current stack covers all core requirements in your top matches.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {topMissingSkills.map((item) => (
                    <div
                      key={item.skill}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-mono text-zinc-200">{item.skill}</span>
                      <span className="text-[11px] text-zinc-500">
                        in {item.count} top picks
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {(savedProjects.length > 0 || recentProjects.length > 0) && (
            <div className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-white">
                {savedProjects.length > 0 ? 'Saved Shortlist' : 'Recently Viewed'}
              </h3>
              <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#13131A]">
                {(savedProjects.length > 0 ? savedProjects : recentProjects)
                  .slice(0, 4)
                  .map((proj) => (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-4 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id)}
                          className="truncate text-left text-xs font-semibold text-white hover:text-violet-300"
                        >
                          {proj.title}
                        </button>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {proj.domain} · {proj.difficulty}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj.id)}
                        className="shrink-0 rounded-lg border border-white/[0.09] bg-[#0B0B10] px-3 py-1 text-[11px] font-medium text-zinc-200 hover:border-white/[0.2] hover:text-white"
                      >
                        Open
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Recent Activity
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Latest updates in your workspace.
            </p>
          </div>

          {activity.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0E0E13] p-5 text-xs text-zinc-400">
              Save a project, check idea uniqueness, or complete a roadmap phase to see
              your progress here.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#13131A]">
              {activity.slice(0, 5).map((item) => (
                <li key={item.id} className="px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs font-medium text-white">
                      {item.title}
                    </p>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
