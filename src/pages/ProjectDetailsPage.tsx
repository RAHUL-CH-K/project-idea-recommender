import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  Sparkles,
  Users,
} from 'lucide-react';
import { generateAiProjectGuidance } from '../services/aiService.ts';
import { rankResearchPapersForProject } from '../services/researchPaperMatcher.ts';
import type {
  AiProjectGuidance,
  ProjectRecommendation,
  ResearchPaperItem,
  StudentProfile,
} from '../types/index.ts';

interface ProjectDetailsPageProps {
  project: ProjectRecommendation;
  student?: StudentProfile;
  researchPapers?: ResearchPaperItem[];
  cachedAiGuidance?: AiProjectGuidance | null;
  onAiGuidanceGenerated?: (projectId: string, guidance: AiProjectGuidance) => void;
  isSavingProject: boolean;
  togglingMilestoneId: string | null;
  onBack: () => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
  onToggleMilestone: (projectId: string, milestoneId: string) => Promise<void>;
  onFindTeammatesForSkills: (skills: string[]) => void;
}

export function ProjectDetailsPage({
  project,
  student,
  researchPapers = [],
  cachedAiGuidance = null,
  onAiGuidanceGenerated,
  isSavingProject,
  togglingMilestoneId,
  onBack,
  onToggleSave,
  onToggleMilestone,
  onFindTeammatesForSkills,
}: ProjectDetailsPageProps) {
  const [aiGuidance, setAiGuidance] = useState<AiProjectGuidance | null>(
    cachedAiGuidance,
  );
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [paperDomainFilter, setPaperDomainFilter] = useState<string>('All');
  const [paperSortMode, setPaperSortMode] = useState<'relevance' | 'newest' | 'oldest'>(
    'relevance',
  );

  useEffect(() => {
    setAiGuidance(cachedAiGuidance ?? null);
    setAiError(null);
    const hasExactDomain = researchPapers.some(
      (paper) =>
        paper.projectDomain.trim().toLowerCase() ===
        project.domain.trim().toLowerCase(),
    );
    setPaperDomainFilter(hasExactDomain ? project.domain : 'All');
  }, [project.id, project.domain, researchPapers, cachedAiGuidance]);

  const availablePaperDomains = Array.from(
    new Set(researchPapers.map((p) => p.projectDomain).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const rankedPapers = rankResearchPapersForProject(researchPapers, project);

  const displayedPapers = (
    paperDomainFilter === 'All'
      ? rankedPapers
      : rankedPapers.filter(
          (paper) =>
            paper.projectDomain.trim().toLowerCase() ===
            paperDomainFilter.trim().toLowerCase(),
        )
  ).sort((a, b) => {
    if (paperSortMode === 'newest') {
      return (b.publishedYear ?? 0) - (a.publishedYear ?? 0);
    }
    if (paperSortMode === 'oldest') {
      return (a.publishedYear ?? 9999) - (b.publishedYear ?? 9999);
    }
    return b.relevanceScore - a.relevanceScore;
  });

  const handleGenerateAiGuidance = async () => {
    if (!student) return;
    setIsGeneratingAi(true);
    setAiError(null);
    try {
      const result = await generateAiProjectGuidance(project, student);
      setAiGuidance(result);
      onAiGuidanceGenerated?.(project.id, result);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to generate AI guidance right now.',
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };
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
          <p className="mt-3 rounded-lg border border-blue-500/25 bg-blue-950/20 px-3.5 py-2.5 text-xs leading-relaxed text-blue-200">
            <strong className="font-semibold text-blue-300">Why this matches you: </strong>
            {project.matchReason}
          </p>
          <p className="mt-2 text-xs text-slate-400">{project.academicFit}</p>
        </div>

        {/* Transparent Personalized Score Breakdown Panel */}
        <aside className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 lg:col-span-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-400">Personalized Match</span>
            <span className="font-mono text-3xl font-bold tabular-nums text-blue-300">
              {project.matchScore}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            {project.scoreBreakdown.formulaLabel}
          </p>

          <dl className="mt-5 space-y-2 border-t border-[#1E2B45] pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-400">Skill Overlap (max 40)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.skillOverlapScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Interest Alignment (max 20)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.interestAlignmentScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Domain Preference (max 15)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.domainAlignmentScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Difficulty Fit (max 10)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.difficultyFitScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Academic Year Fit (max 10)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.academicYearFitScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Technology Alignment (max 5)</dt>
              <dd className="font-mono font-medium tabular-nums text-slate-100">
                {project.scoreBreakdown.technologyAlignmentScore} pts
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
          {project.recommendedTechnologies.length > 0 && (
            <p className="mt-2 text-xs text-indigo-300">
              Recommended technologies to learn: {project.recommendedTechnologies.join(', ')}
            </p>
          )}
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
          <div className="text-right">
            <p className="font-mono text-xs tabular-nums text-blue-300 whitespace-nowrap">
              {project.completedMilestoneIds.length} of {project.roadmap.length} phases
              completed (
              {project.roadmap.length > 0
                ? Math.round(
                    (project.completedMilestoneIds.length / project.roadmap.length) * 100,
                  )
                : 0}
              %)
            </p>
            <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-[#0B1221]">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{
                  width: `${
                    project.roadmap.length > 0
                      ? Math.round(
                          (project.completedMilestoneIds.length /
                            project.roadmap.length) *
                            100,
                        )
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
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
                    <span>{isCompleted ? 'Completed (Reopen)' : 'Mark Complete'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI-Generated Roadmap & Personalized Guidance (Server-Side Gemini API) */}
      <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-white">
              <Sparkles className="h-5 w-5 text-indigo-400" aria-hidden="true" />
              <span>AI Project Roadmap &amp; Guidance</span>
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Generate a personalized study plan, tailored 4-phase roadmap, and defense
              checklist via server-side Gemini AI.
            </p>
          </div>
          {student && (
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={handleGenerateAiGuidance}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap sm:self-auto"
            >
              {isGeneratingAi ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isGeneratingAi
                  ? 'Generating with Gemini...'
                  : aiGuidance
                    ? 'Regenerate AI Guidance'
                    : 'Generate AI Roadmap & Guidance'}
              </span>
            </button>
          )}
        </div>

        {aiError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-950/30 p-4 text-xs leading-relaxed text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{aiError}</span>
          </div>
        )}

        {!aiGuidance && !aiError && !isGeneratingAi && (
          <p className="mt-5 text-sm text-slate-400">
            Click <strong className="text-slate-200">Generate AI Roadmap &amp; Guidance</strong>{' '}
            to tailor this project&apos;s milestones and missing-skill study plan to your
            current profile using Gemini.
          </p>
        )}

        {aiGuidance && (
          <div className="mt-6 space-y-6">
            {aiGuidance.personalizedFitSummary && (
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/25 p-4">
                <p className="text-xs font-semibold text-indigo-300">
                  Personalized Fit Assessment ({aiGuidance.modelUsed})
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {aiGuidance.personalizedFitSummary}
                </p>
              </div>
            )}

            {aiGuidance.projectUnderstanding?.problemExplanation && (
              <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4 space-y-3">
                <h3 className="text-xs font-semibold text-blue-300">
                  A. Project Understanding
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  {aiGuidance.projectUnderstanding.problemExplanation}
                </p>
                {aiGuidance.projectUnderstanding.objectives?.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-300">
                    {aiGuidance.projectUnderstanding.objectives.map((obj) => (
                      <li key={obj}>— {obj}</li>
                    ))}
                  </ul>
                )}
                {aiGuidance.projectUnderstanding.expectedOutcome && (
                  <p className="border-t border-[#1E2B45] pt-2 text-xs text-emerald-300">
                    Expected Outcome: {aiGuidance.projectUnderstanding.expectedOutcome}
                  </p>
                )}
              </div>
            )}

            {aiGuidance.skillGapPlan.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-amber-300">
                  B. AI Skill-Gap Learning Plan
                </h3>
                <div className="mt-3 divide-y divide-[#1E2B45] rounded-lg border border-[#1E2B45] bg-[#0B1221]">
                  {aiGuidance.skillGapPlan.map((item) => (
                    <div
                      key={item.skill}
                      className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-start"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">
                          {item.skill}{' '}
                          {item.priority && (
                            <span className="text-xs font-normal text-amber-300">
                              · {item.priority}
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.actionPlan}
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                        ~{item.estimatedHours}h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aiGuidance.learningPlan &&
              (aiGuidance.learningPlan.topics?.length > 0 ||
                aiGuidance.learningPlan.practiceExercises?.length > 0) && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4">
                    <h3 className="text-xs font-semibold text-indigo-300">
                      C. Learning Order &amp; Topics
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                      {(aiGuidance.learningPlan.learningOrder?.length > 0
                        ? aiGuidance.learningPlan.learningOrder
                        : aiGuidance.learningPlan.topics
                      ).map((t) => (
                        <li key={t}>— {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4">
                    <h3 className="text-xs font-semibold text-emerald-300">
                      Practice Exercises &amp; Mini-Projects
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                      {[
                        ...(aiGuidance.learningPlan.practiceExercises ?? []),
                        ...(aiGuidance.learningPlan.miniProjects ?? []),
                      ].map((ex) => (
                        <li key={ex}>— {ex}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

            {aiGuidance.technicalArchitecture &&
              (aiGuidance.technicalArchitecture.frontend ||
                aiGuidance.technicalArchitecture.backend) && (
                <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4">
                  <h3 className="text-xs font-semibold text-blue-300">
                    D. Technical Architecture Blueprint
                  </h3>
                  <dl className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-slate-300">Frontend</dt>
                      <dd className="mt-0.5 text-slate-400">
                        {aiGuidance.technicalArchitecture.frontend}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-300">Backend &amp; APIs</dt>
                      <dd className="mt-0.5 text-slate-400">
                        {aiGuidance.technicalArchitecture.backend}{' '}
                        {aiGuidance.technicalArchitecture.apis}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-300">Database &amp; AI/ML</dt>
                      <dd className="mt-0.5 text-slate-400">
                        {aiGuidance.technicalArchitecture.database}{' '}
                        {aiGuidance.technicalArchitecture.aiMl}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-300">Deployment</dt>
                      <dd className="mt-0.5 text-slate-400">
                        {aiGuidance.technicalArchitecture.deployment}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

            {aiGuidance.tailoredRoadmap.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-blue-300">
                  E. AI-Tailored Development Roadmap
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {aiGuidance.tailoredRoadmap.map((phase) => (
                    <div
                      key={`${phase.phase}-${phase.title}`}
                      className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-blue-400">
                          {phase.phase}
                        </span>
                        <span className="font-mono text-slate-400">
                          {phase.durationWeeks}w
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-semibold text-white">
                        {phase.title}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-slate-300">
                        {(phase.weeklyMilestones?.length > 0
                          ? phase.weeklyMilestones
                          : phase.objectives
                        ).map((obj) => (
                          <li key={obj}>— {obj}</li>
                        ))}
                      </ul>
                      {phase.deliverables?.length > 0 && (
                        <p className="mt-3 border-t border-[#1E2B45] pt-2 text-[11px] text-slate-400">
                          Deliverables: {phase.deliverables.join(' · ')}
                        </p>
                      )}
                      {phase.testingMilestones?.length > 0 && (
                        <p className="mt-1 text-[11px] text-emerald-300/90">
                          Testing: {phase.testingMilestones.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {aiGuidance.presentationPrep?.vivaQuestions?.length > 0 && (
                <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4">
                  <h3 className="text-xs font-semibold text-slate-300">
                    F. Viva &amp; Technical Defense Questions
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {[
                      ...(aiGuidance.presentationPrep?.vivaQuestions ?? []),
                      ...(aiGuidance.presentationPrep?.defenseQuestions ?? []),
                    ].map((q) => (
                      <li key={q}>? {q}</li>
                    ))}
                  </ul>
                  {aiGuidance.presentationPrep?.expectedDemo && (
                    <p className="mt-3 border-t border-[#1E2B45] pt-2 text-xs text-blue-300">
                      Expected Live Demo: {aiGuidance.presentationPrep.expectedDemo}
                    </p>
                  )}
                </div>
              )}

              {aiGuidance.defenseChecklist.length > 0 && (
                <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-4">
                  <h3 className="text-xs font-semibold text-emerald-300">
                    Documentation &amp; Defense Checklist
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {aiGuidance.defenseChecklist.map((item) => (
                      <li key={item}>✓ {item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Research Papers Reference Section (from Supabase research_papers) */}
      <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-white">
              <BookOpen className="h-5 w-5 text-blue-400" aria-hidden="true" />
              <span>Related Research Papers</span>
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Academic references loaded from Supabase for literature review and methodology grounding.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {availablePaperDomains.length > 0 && (
              <select
                aria-label="Filter research papers by domain"
                value={paperDomainFilter}
                onChange={(e) => setPaperDomainFilter(e.target.value)}
                className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
              >
                <option value="All">All Domains ({researchPapers.length})</option>
                {availablePaperDomains.map((dom) => (
                  <option key={dom} value={dom}>
                    {dom}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Sort research papers"
              value={paperSortMode}
              onChange={(e) =>
                setPaperSortMode(e.target.value as 'relevance' | 'newest' | 'oldest')
              }
              className="rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="relevance">Sort: Most Relevant</option>
              <option value="newest">Sort: Newest Year</option>
              <option value="oldest">Sort: Oldest Year</option>
            </select>
            <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
              {displayedPapers.length} {displayedPapers.length === 1 ? 'paper' : 'papers'}
            </span>
          </div>
        </div>

        {researchPapers.length === 0 ? (
          <p className="mt-5 text-sm text-slate-400">
            No research papers found in Supabase{' '}
            <code className="font-mono text-xs text-slate-300">research_papers</code>. Run{' '}
            <code className="font-mono text-xs text-slate-300">
              supabase/seed/001_research_papers.sql
            </code>{' '}
            in the Supabase SQL Editor to populate academic references.
          </p>
        ) : displayedPapers.length === 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-400">
              No papers match the selected domain ({paperDomainFilter}).
            </p>
            <button
              type="button"
              onClick={() => setPaperDomainFilter('All')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Show All Domains
            </button>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-[#1E2B45]">
            {displayedPapers.map((paper) => (
              <article key={paper.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                      <span className="font-medium text-blue-300">{paper.projectDomain}</span>
                      {paper.publishedYear && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{paper.publishedYear}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-white">
                      {paper.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{paper.authors}</p>
                    {paper.abstract && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {paper.abstract}
                      </p>
                    )}
                    <div className="mt-2.5 space-y-1 text-xs">
                      <p className="text-blue-200/90">
                        <strong className="font-medium text-blue-300">Why relevant: </strong>
                        {paper.whyRelevant}
                      </p>
                      <p className="text-slate-400">
                        <strong className="font-medium text-slate-300">Supports: </strong>
                        {paper.supportedComponent} ·{' '}
                        <strong className="font-medium text-slate-300">Concepts: </strong>
                        {paper.keyConcepts.join(', ')}
                      </p>
                    </div>
                  </div>

                  {paper.paperUrl && (
                    <a
                      href={paper.paperUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:text-white whitespace-nowrap"
                    >
                      <span>Read Paper</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
