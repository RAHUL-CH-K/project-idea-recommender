import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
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
  activity: ActivityItem[];
  pendingProjectId: string | null;
  onOpenProject: (projectId: string) => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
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
  teammates,
  activity,
  pendingProjectId,
  onOpenProject,
  onToggleSave,
  onNavigate,
}: DashboardPageProps) {
  const topRecommendations = recommendations.slice(0, 3);
  const savedProjects = recommendations.filter((p) => p.isSaved);
  const invitedCount = teammates.filter((t) => t.inviteStatus === 'sent').length;
  const topMatch = topRecommendations[0];

  // Calculate genuine catalog demand for each of the student's listed skills
  const skillDemand = student.skills.map((skill) => {
    const demandCount = recommendations.filter((project) =>
      project.requiredSkills.some(
        (req) => req.toLowerCase() === skill.toLowerCase(),
      ),
    ).length;
    return { skill, demandCount };
  });

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-blue-400">
            {student.university} · {student.academicYear} · {student.department}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {student.name}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Your project rankings, skill gap diagnostics, and teammate suggestions update
            live using transparent DEMO scoring calibrated to your profile.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#243452] bg-[#11192B] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#344A75] hover:bg-[#162038] hover:text-white whitespace-nowrap md:self-auto"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
          <span>Tune Skills &amp; Preferences</span>
        </button>
      </section>

      {/* Structured 4-Column Metric Strip */}
      <section
        aria-label="Workspace overview metrics"
        className="grid grid-cols-2 rounded-xl border border-[#1E2B45] bg-[#11192B] lg:grid-cols-4"
      >
        <div className="border-b border-r border-[#1E2B45] p-5 lg:border-b-0">
          <p className="text-xs text-slate-400">Top DEMO Match</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-blue-300">
            {topMatch ? `${topMatch.matchScore}%` : '--'}
          </p>
          <p className="mt-1 truncate text-xs text-slate-400">
            {topMatch ? topMatch.title : 'Add skills to rank ideas'}
          </p>
        </div>

        <div className="border-b border-[#1E2B45] p-5 lg:border-b-0 lg:border-r">
          <p className="text-xs text-slate-400">Saved Projects</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">
            {savedProjects.length}
            <span className="text-sm font-normal text-slate-500">
              {' '}
              / {recommendations.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Shortlisted for semester</p>
        </div>

        <div className="border-r border-[#1E2B45] p-5">
          <p className="text-xs text-slate-400">Active Profile Skills</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">
            {student.skills.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {student.preferredDomain} · {student.difficultyPreference}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-400">Team Invites Sent</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-indigo-300">
            {invitedCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {teammates.length} peers available
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 8 Columns: Recommended & Saved Projects */}
        <div className="space-y-8 lg:col-span-8">
          {/* Top Recommended Projects */}
          <section className="rounded-xl border border-[#1E2B45] bg-[#11192B]">
            <div className="flex items-center justify-between gap-4 border-b border-[#1E2B45] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Recommended Projects
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Ranked by DEMO calculation (55% skill overlap · 25% domain · 20% difficulty)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 transition-colors hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[#1E2B45]">
              {topRecommendations.map((project) => {
                const isBusy = pendingProjectId === project.id;
                return (
                  <article
                    key={project.id}
                    className="p-6 transition-colors hover:bg-[#141E33]"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                          <span className="font-medium text-blue-300">{project.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {project.estimatedWeeks} weeks
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-lg font-semibold text-white">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="text-left transition-colors hover:text-blue-300"
                          >
                            {project.title}
                          </button>
                        </h3>

                        <p className="mt-2 text-sm leading-relaxed text-slate-300">
                          {project.summary}
                        </p>

                        <p className="mt-3 text-xs text-slate-400">
                          <span className="text-emerald-400 font-medium">
                            {project.matchedSkills.length} matched
                          </span>
                          {' · '}
                          <span className="text-amber-300 font-medium">
                            {project.missingSkills.length} to learn
                          </span>
                          {' · '}
                          <span>{project.requiredSkills.join(', ')}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="text-left sm:text-right">
                          <p className="font-mono text-xl font-semibold tabular-nums text-blue-300">
                            {project.matchScore}%
                          </p>
                          <p className="text-[11px] text-slate-400">DEMO Match</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleSave(project.id, project.isSaved)}
                            aria-label={
                              project.isSaved
                                ? `Remove ${project.title} from saved projects`
                                : `Save ${project.title}`
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              project.isSaved
                                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                                : 'border-[#243452] bg-[#0B1221] text-slate-300 hover:border-[#344A75] hover:text-white'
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
                            className="rounded-lg bg-blue-600/15 border border-blue-500/30 px-3 py-1.5 text-xs font-semibold text-blue-200 transition-colors hover:bg-blue-600/25 hover:text-white whitespace-nowrap"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Saved Projects Shortlist */}
          <section className="rounded-xl border border-[#1E2B45] bg-[#11192B]">
            <div className="flex items-center justify-between gap-4 border-b border-[#1E2B45] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Saved Projects
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Your persisted semester shortlist and roadmap progress
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {savedProjects.length} shortlisted
              </span>
            </div>

            {savedProjects.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-display text-base font-semibold text-slate-200">
                  No saved projects yet
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                  Bookmark promising ideas from Project Recommendations to track roadmap
                  milestones and prioritize complementary teammates.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('recommendations')}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Browse Recommendations
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#1E2B45]">
                {savedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="text-left font-medium text-slate-100 transition-colors hover:text-blue-300"
                      >
                        {project.title}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                        <span>{project.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-blue-300">
                          DEMO {project.matchScore}%
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {project.completedMilestoneIds.length}/{project.roadmap.length} phases checked
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="text-xs font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap"
                      >
                        Open Roadmap
                      </button>
                      <button
                        type="button"
                        disabled={pendingProjectId === project.id}
                        onClick={() => onToggleSave(project.id, true)}
                        className="text-xs text-slate-400 hover:text-red-300 transition-colors whitespace-nowrap"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Profile Summary, Skill Overview & Recent Activity */}
        <div className="space-y-8 lg:col-span-4">
          {/* Student Profile Summary */}
          <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                Student Profile Summary
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Edit
              </button>
            </div>

            <dl className="mt-4 space-y-3 border-t border-[#1E2B45] pt-4 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">University</dt>
                <dd className="text-right font-medium text-slate-200">{student.university}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Academic Year</dt>
                <dd className="text-right font-medium text-slate-200">{student.academicYear}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Department</dt>
                <dd className="text-right font-medium text-slate-200">{student.department}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Preferred Domain</dt>
                <dd className="text-right font-medium text-blue-300">{student.preferredDomain}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Target Difficulty</dt>
                <dd className="text-right font-medium text-indigo-300">
                  {student.difficultyPreference}
                </dd>
              </div>
            </dl>
          </section>

          {/* Skill Overview */}
          <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                Skill Overview
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                Catalog Demand
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              How many available project blueprints currently require each of your skills.
            </p>

            <div className="mt-4 divide-y divide-[#1E2B45] border-t border-[#1E2B45]">
              {skillDemand.map(({ skill, demandCount }) => (
                <div
                  key={skill}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <span className="font-medium text-slate-200">{skill}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {demandCount} {demandCount === 1 ? 'project' : 'projects'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                Recent Activity
              </h2>
              <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </div>

            {activity.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                Actions like saving projects, updating skills, or sending team invites will
                appear here.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1E2B45] border-t border-[#1E2B45]">
                {activity.slice(0, 6).map((item) => (
                  <li key={item.id} className="py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs font-medium text-slate-200">{item.title}</p>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{item.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
