import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  Users,
} from 'lucide-react';
import type { ProjectRecommendation } from '../types/index.ts';

interface ProjectDetailsPageProps {
  project: ProjectRecommendation;
  isSavingProject: boolean;
  togglingMilestoneId: string | null;
  onBack: () => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
  onToggleMilestone: (projectId: string, milestoneId: string) => Promise<void>;
  onFindTeammatesForSkills: (skills: string[]) => void;
}

export function ProjectDetailsPage({
  project,
  isSavingProject,
  togglingMilestoneId,
  onBack,
  onToggleSave,
  onToggleMilestone,
  onFindTeammatesForSkills,
}: ProjectDetailsPageProps) {
  const totalPrepHours = project.missingSkills.reduce(
    (sum, item) => sum + item.estimatedPrepHours,
    0,
  );
  const readinessPercent =
    project.requiredSkills.length > 0
      ? Math.round((project.matchedSkills.length / project.requiredSkills.length) * 100)
      : 100;

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2B45] pb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Recommendations</span>
        </button>

        <div className="flex items-center gap-3">
          {project.missingSkills.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onFindTeammatesForSkills(project.missingSkills.map((m) => m.skill))
              }
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-950/35 px-4 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-950/60 hover:text-white whitespace-nowrap"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Find Teammates for Gaps</span>
            </button>
          )}

          <button
            type="button"
            disabled={isSavingProject}
            onClick={() => onToggleSave(project.id, project.isSaved)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              project.isSaved
                ? 'border border-emerald-500/40 bg-emerald-950/35 text-emerald-300 hover:bg-emerald-950/55'
                : 'bg-blue-600 text-white hover:bg-blue-500'
            }`}
          >
            {project.isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{project.isSaved ? 'Saved to Shortlist' : 'Save Project'}</span>
          </button>
        </div>
      </div>

      {/* Header Overview */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <span className="font-semibold text-blue-300">{project.domain}</span>
            <span aria-hidden="true">·</span>
            <span>{project.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.estimatedWeeks} weeks</span>
            <span aria-hidden="true">·</span>
            <span>{project.teamSize}</span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl text-balance">
            {project.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-200">
            {project.summary}
          </p>
          <p className="mt-2 text-xs text-slate-400">{project.academicFit}</p>
        </div>

        {/* Transparent DEMO Score Breakdown Panel */}
        <aside className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 lg:col-span-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-400">DEMO Match Score</span>
            <span className="font-mono text-3xl font-bold tabular-nums text-blue-300">
              {project.matchScore}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            {project.scoreBreakdown.formulaLabel}
          </p>

          <dl className="mt-5 space-y-2.5 border-t border-[#1E2B45] pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-400">Skill Overlap (max 55)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.skillOverlapScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Domain Alignment (max 25)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.domainAlignmentScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Difficulty Fit (max 20)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.difficultyFitScore} pts
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Problem Statement, Proposed & Unique Solution, Technologies */}
      <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Problem Statement
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {project.problemStatement}
            </p>
          </div>

          <div className="border-t border-[#1E2B45] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h2 className="font-display text-base font-semibold text-white">
              Proposed Architecture
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {project.proposedSolution}
            </p>
          </div>

          <div className="border-t border-[#1E2B45] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h2 className="font-display text-base font-semibold text-indigo-300">
              Unique Solution Differentiator
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
              {project.uniqueSolution}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-[#1E2B45] pt-6">
          <h3 className="text-xs font-semibold text-slate-400">
            Required Technologies &amp; Tooling
          </h3>
          <p className="mt-2 font-mono text-sm text-slate-200">
            {project.technologies.join('  /  ')}
          </p>
        </div>
      </section>

      {/* Skill Gap Analysis Section */}
      <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Skill Gap Analysis
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Direct comparison between your Student Profile skills and this project&apos;s
              required technical stack.
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono text-lg font-semibold tabular-nums text-white">
              {readinessPercent}% Ready
            </p>
            <p className="font-mono text-xs tabular-nums text-slate-400">
              {project.matchedSkills.length}/{project.requiredSkills.length} matched · ~
              {totalPrepHours} prep hrs estimated
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Matched Skills */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold text-emerald-400">
              Matched Skills in Your Profile ({project.matchedSkills.length})
            </h3>
            {project.matchedSkills.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                None of this project&apos;s required skills are currently listed on your
                profile. Consider teaming up with peers or learning the core stack below.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E2B45] border-y border-[#1E2B45]">
                {project.matchedSkills.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between py-2.5 text-sm text-slate-100"
                  >
                    <span>{skill}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ready</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Missing Skills with Learning Guidance */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-amber-300">
                Skills to Learn or Cover with Teammates ({project.missingSkills.length})
              </h3>
            </div>

            {project.missingSkills.length === 0 ? (
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-5 text-sm text-emerald-200">
                You already cover every required skill listed for this project. You can
                begin Phase 01 immediately or invite a partner to share implementation
                workload.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[#1E2B45] border-y border-[#1E2B45]">
                {project.missingSkills.map((gap) => (
                  <div
                    key={gap.skill}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-white">{gap.skill}</span>
                        <span className="text-xs text-amber-300">· {gap.priority}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {gap.studyFocus}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                      ~{gap.estimatedPrepHours}h prep
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Phased Development Roadmap */}
      <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-[#1E2B45] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Development Roadmap
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Structured academic milestones with concrete deliverables. Check off phases
              as you plan or complete them (saved persistently to your workspace).
            </p>
          </div>
          <p className="font-mono text-xs tabular-nums text-blue-300 whitespace-nowrap">
            {project.completedMilestoneIds.length} of {project.roadmap.length} phases
            completed
          </p>
        </div>

        <div className="mt-6 divide-y divide-[#1E2B45]">
          {project.roadmap.map((milestone) => {
            const isCompleted = project.completedMilestoneIds.includes(milestone.id);
            const isBusy = togglingMilestoneId === milestone.id;

            return (
              <div key={milestone.id} className="py-6 first:pt-2 last:pb-2">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs">
                      <span className="font-mono font-semibold text-blue-400">
                        {milestone.phase}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {milestone.durationWeeks}{' '}
                        {milestone.durationWeeks === 1 ? 'week' : 'weeks'}
                      </span>
                      {isCompleted && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-emerald-400">Completed</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                      {milestone.title}
                    </h3>

                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Key Objectives
                        </p>
                        <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                          {milestone.objectives.map((obj) => (
                            <li key={obj} className="leading-relaxed">
                              — {obj}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Graded Deliverables
                        </p>
                        <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
                          {milestone.deliverables.map((del) => (
                            <li key={del} className="leading-relaxed">
                              — {del}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleMilestone(project.id, milestone.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isCompleted
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                        : 'border-[#243452] bg-[#0B1221] text-slate-200 hover:border-blue-500/50 hover:text-white'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    )}
                    <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
