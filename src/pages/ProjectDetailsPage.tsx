import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Copy,
  ExternalLink,
  ListChecks,
  Loader2,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AnimatedArcGauge } from '../components/MotionPrimitives.tsx';
import { ProjectIntelligenceGraph } from '../components/ProjectIntelligenceGraph.tsx';
import {
  ExpandableSection,
  SegmentedTabs,
} from '../components/SelectionControls.tsx';
import { generateAiProjectGuidance } from '../services/aiService.ts';
import {
  computeProjectDna,
  computeProjectEvolution,
  computeProjectInnovations,
  computeProjectQualityAndRisks,
  simulateProjectFeasibility,
} from '../services/enma/projectIntelligence.ts';
import { rankResearchPapersForProject } from '../services/researchPaperMatcher.ts';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';
import type {
  AiProjectGuidance,
  ProjectRecommendation,
  ProjectTaskItem,
  ResearchPaperItem,
  StudentProfile,
} from '../types/index.ts';

const COLLECTION_OPTIONS = ['Shortlist', 'Finalist', 'Skill Builder', 'Backup'];

interface ProjectDetailsPageProps {
  project: ProjectRecommendation;
  allProjects?: ProjectRecommendation[];
  student?: StudentProfile;
  researchPapers?: ResearchPaperItem[];
  cachedAiGuidance?: AiProjectGuidance | null;
  onAiGuidanceGenerated?: (projectId: string, guidance: AiProjectGuidance) => void;
  projectNote?: string;
  onSaveNote?: (projectId: string, note: string) => void;
  projectTasks?: ProjectTaskItem[];
  onUpdateTasks?: (projectId: string, tasks: ProjectTaskItem[]) => void;
  collectionLabel?: string;
  onChangeCollection?: (projectId: string, collection: string) => void;
  isSavingProject: boolean;
  togglingMilestoneId: string | null;
  onBack: () => void;
  onToggleSave: (projectId: string, currentlySaved: boolean) => Promise<void>;
  onToggleMilestone: (projectId: string, milestoneId: string) => Promise<void>;
  onFindTeammatesForSkills: (skills: string[]) => void;
  onOpenProject?: (projectId: string) => void;
  onAskEnma?: (prompt: string) => void;
}

export function ProjectDetailsPage({
  project,
  allProjects = [],
  student,
  researchPapers = [],
  cachedAiGuidance = null,
  onAiGuidanceGenerated,
  projectNote = '',
  onSaveNote,
  projectTasks = [],
  onUpdateTasks,
  collectionLabel = 'Shortlist',
  onChangeCollection,
  isSavingProject,
  togglingMilestoneId,
  onBack,
  onToggleSave,
  onToggleMilestone,
  onFindTeammatesForSkills,
  onOpenProject,
  onAskEnma,
}: ProjectDetailsPageProps) {
  const [aiGuidance, setAiGuidance] = useState<AiProjectGuidance | null>(
    cachedAiGuidance,
  );
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedGuidance, setCopiedGuidance] = useState(false);
  const [noteDraft, setNoteDraft] = useState(projectNote);
  const [noteSavedHint, setNoteSavedHint] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [selectedEvolutionStage, setSelectedEvolutionStage] = useState<number>(3);
  const [evolutionSavedHint, setEvolutionSavedHint] = useState(false);
  const [intelTab, setIntelTab] = useState<'dna' | 'evolution' | 'innovation' | 'graph'>('dna');
  const [paperDomainFilter, setPaperDomainFilter] = useState<string>(() => {
    const hasExactDomain = researchPapers.some(
      (paper) =>
        paper.projectDomain.trim().toLowerCase() ===
        project.domain.trim().toLowerCase(),
    );
    return hasExactDomain ? project.domain : 'All';
  });
  const [paperSortMode, setPaperSortMode] = useState<'relevance' | 'newest' | 'oldest'>(
    'relevance',
  );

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

  const handleCopyAiGuidance = async () => {
    if (!aiGuidance || !navigator.clipboard) return;
    const sections: string[] = [
      `# ${project.title} — AI Guidance`,
      aiGuidance.personalizedFitSummary
        ? `\n## Personalized Fit\n${aiGuidance.personalizedFitSummary}`
        : '',
      aiGuidance.tailoredRoadmap.length > 0
        ? `\n## Tailored Roadmap\n${aiGuidance.tailoredRoadmap
            .map(
              (p) =>
                `- ${p.phase} (${p.durationWeeks}w): ${p.title}\n  ${(p.weeklyMilestones?.length ? p.weeklyMilestones : p.objectives).join('; ')}`,
            )
            .join('\n')}`
        : '',
      aiGuidance.defenseChecklist.length > 0
        ? `\n## Defense Checklist\n${aiGuidance.defenseChecklist.map((c) => `- [ ] ${c}`).join('\n')}`
        : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(sections.join('\n'));
      setCopiedGuidance(true);
      setTimeout(() => setCopiedGuidance(false), 2000);
    } catch {
      // Clipboard write may be blocked in restricted contexts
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
  const orderedMissingSkills = [...project.missingSkills].sort((a, b) =>
    a.priority === b.priority ? 0 : a.priority === 'Core' ? -1 : 1,
  );
  const coreMissingCount = project.missingSkills.filter(
    (m) => m.priority === 'Core',
  ).length;
  const nextIncompleteMilestone = project.roadmap.find(
    (m) => !project.completedMilestoneIds.includes(m.id),
  );
  const nextRecommendedAction =
    coreMissingCount > 0
      ? `Prep ${orderedMissingSkills[0].skill} (~${orderedMissingSkills[0].estimatedPrepHours}h) or pair with a teammate`
      : nextIncompleteMilestone
        ? `Start ${nextIncompleteMilestone.phase}: ${nextIncompleteMilestone.title}`
        : 'All roadmap phases complete — prepare your live demo and defense';

  const handleNoteChange = (next: string) => {
    setNoteDraft(next);
    onSaveNote?.(project.id, next);
    setNoteSavedHint(true);
    window.setTimeout(() => setNoteSavedHint(false), 1500);
  };

  const handleAddTask = () => {
    const cleaned = newTaskText.trim();
    if (!cleaned || !onUpdateTasks) return;
    const nextTasks: ProjectTaskItem[] = [
      ...projectTasks,
      { id: `task-${Date.now()}`, text: cleaned, done: false },
    ];
    onUpdateTasks(project.id, nextTasks);
    setNewTaskText('');
  };

  const handleToggleTask = (taskId: string) => {
    if (!onUpdateTasks) return;
    onUpdateTasks(
      project.id,
      projectTasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    );
  };

  const handleRemoveTask = (taskId: string) => {
    if (!onUpdateTasks) return;
    onUpdateTasks(
      project.id,
      projectTasks.filter((t) => t.id !== taskId),
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition-colors hover:text-white whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Recommendations</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {onAskEnma && (
            <button
              type="button"
              onClick={() =>
                onAskEnma(
                  `Help me plan and review the architecture for "${project.title}".`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/12 px-3.5 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/20 hover:text-white whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              <span>Ask ENMA</span>
            </button>
          )}
          {project.missingSkills.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onFindTeammatesForSkills(project.missingSkills.map((m) => m.skill))
              }
              className="inline-flex items-center gap-2 rounded-lg border border-violet-500/35 bg-violet-500/10 px-4 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/20 hover:text-white whitespace-nowrap"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Find Teammates for Gaps</span>
            </button>
          )}

          {project.isSaved && onChangeCollection && (
            <select
              aria-label="Project collection"
              value={collectionLabel}
              onChange={(e) => onChangeCollection(project.id, e.target.value)}
              className="saas-input px-3 py-2 text-xs font-medium text-zinc-200"
            >
              {COLLECTION_OPTIONS.map((col) => (
                <option key={col} value={col}>
                  Collection: {col}
                </option>
              ))}
            </select>
          )}

          <motion.button
            type="button"
            disabled={isSavingProject}
            whileTap={{ scale: 0.94 }}
            transition={APPLE_SPRING}
            onClick={() => onToggleSave(project.id, project.isSaved)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              project.isSaved
                ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'bg-white text-black hover:bg-zinc-200'
            }`}
          >
            <motion.span
              key={project.isSaved ? 'saved' : 'unsaved'}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={APPLE_SPRING}
              className="inline-flex"
            >
              {project.isSaved ? (
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </motion.span>
            <span>{project.isSaved ? 'Saved to Shortlist' : 'Save Project'}</span>
          </motion.button>
        </div>
      </div>

      {/* Header Overview */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
            <span className="font-semibold text-violet-300">{project.domain}</span>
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

          <p className="mt-4 text-base leading-relaxed text-zinc-200">
            {project.summary}
          </p>
          <p className="mt-3 rounded-lg border border-violet-500/25 bg-violet-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-200">
            <strong className="font-semibold text-violet-300">Why this matches you: </strong>
            {project.matchReason}
          </p>
          <p className="mt-2 text-xs text-zinc-400">{project.academicFit}</p>
        </div>

        {/* Transparent Personalized Score Breakdown Panel */}
        <aside className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-zinc-400">Personalized Match</span>
            <span className="font-mono text-3xl font-bold tabular-nums text-violet-300">
              {project.matchScore}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
            {project.scoreBreakdown.formulaLabel}
          </p>

          <dl className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-zinc-400">Skill Overlap (max 40)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.skillOverlapScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-400">Interest Alignment (max 20)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.interestAlignmentScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-400">Domain Preference (max 15)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.domainAlignmentScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-400">Difficulty Fit (max 10)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.difficultyFitScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-400">Academic Year Fit (max 10)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.academicYearFitScore} pts
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-400">Technology Alignment (max 5)</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-100">
                {project.scoreBreakdown.technologyAlignmentScore} pts
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Focused Personal Project Workspace */}
      {(onSaveNote || onUpdateTasks) && (
        <section
          aria-label="Personal project workspace"
          className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-7"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <Compass className="h-4 w-4 text-violet-400" aria-hidden="true" />
                <span>Personal Project Workspace</span>
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                <strong className="font-medium text-violet-300">Next recommended action: </strong>
                {nextRecommendedAction}
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap">
              {project.completedMilestoneIds.length}/{project.roadmap.length} phases ·{' '}
              {projectTasks.filter((t) => t.done).length}/{projectTasks.length} tasks
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="workspace-project-note"
                  className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300"
                >
                  <StickyNote className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                  <span>Personal Notes</span>
                </label>
                {noteSavedHint && (
                  <span className="text-[11px] text-emerald-400">Saved locally</span>
                )}
              </div>
              <textarea
                id="workspace-project-note"
                rows={4}
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Jot down scope ideas, professor feedback, or dataset links..."
                className="saas-input mt-2 w-full px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-zinc-500"
              />
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                <ListChecks className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                <span>Quick Action Checklist</span>
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTask();
                    }
                  }}
                  placeholder="Add a personal task (e.g., Set up repo & schema)..."
                  aria-label="New project task"
                  className="saas-input flex-1 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={handleAddTask}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#191922] px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:border-white/[0.2]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
              {projectTasks.length === 0 ? (
                <p className="mt-3 text-xs text-zinc-500">
                  No personal tasks yet. Add small steps here alongside your roadmap phases.
                </p>
              ) : (
                <ul className="mt-3 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {projectTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0B0B10] px-3 py-1.5 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        {task.done ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-3.5 w-3.5 shrink-0 text-zinc-500"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`truncate ${
                            task.done ? 'line-through text-zinc-500' : 'text-zinc-200'
                          }`}
                        >
                          {task.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTask(task.id)}
                        aria-label={`Delete task ${task.text}`}
                        className="text-zinc-500 hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Progressive Disclosure: Problem Statement, Proposed & Unique Solution, Technologies */}
      <ExpandableSection
        title="Overview, Problem Statement & Architecture"
        badge="Stack & Design"
        defaultOpen
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Problem Statement
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
              {project.problemStatement}
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h3 className="font-display text-base font-semibold text-white">
              Proposed Architecture
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
              {project.proposedSolution}
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h3 className="font-display text-base font-semibold text-violet-300">
              Real-World Differentiator
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">
              {project.uniqueSolution}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-white/[0.08] pt-6">
          <h3 className="text-xs font-semibold text-zinc-400">
            Required Technologies &amp; Tooling
          </h3>
          <p className="mt-2 font-mono text-sm text-zinc-200">
            {project.technologies.join('  /  ')}
          </p>
          {project.recommendedTechnologies.length > 0 && (
            <p className="mt-2 text-xs text-violet-300">
              Recommended technologies to learn: {project.recommendedTechnologies.join(', ')}
            </p>
          )}
        </div>
      </ExpandableSection>

      {/* Supportive Project Readiness Check */}
      <section className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-white">
                Project Readiness Check
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  coreMissingCount === 0
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-violet-500/35 bg-violet-500/10 text-violet-200'
                }`}
              >
                {coreMissingCount === 0
                  ? 'Ready to Begin Immediately'
                  : `Short Prep Recommended (~${totalPrepHours}h)`}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              {coreMissingCount === 0
                ? 'You already cover the core prerequisites. Start Phase 01 whenever you are ready.'
                : 'A few prerequisites remain—follow the recommended learning sequence below or collaborate with a teammate.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <AnimatedArcGauge
              value={readinessPercent}
              label="Skill Ready"
              sublabel={`${project.matchedSkills.length}/${project.requiredSkills.length} matched · ~${totalPrepHours}h`}
              size={112}
              accentColor="#8B5CF6"
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Matched Skills */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold text-emerald-400">
              Skills Already Acquired ({project.matchedSkills.length})
            </h3>
            {project.matchedSkills.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-400">
                None of this project&apos;s required skills are currently listed on your
                profile. Consider teaming up with peers or learning the core stack next.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-white/[0.06] border-y border-white/[0.08]">
                {project.matchedSkills.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between py-2.5 text-sm text-zinc-100"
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

          {/* Ordered Learning Sequence */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-amber-300">
                Recommended Learning Sequence ({orderedMissingSkills.length})
              </h3>
            </div>

            {orderedMissingSkills.length === 0 ? (
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-200">
                You already cover every required skill listed for this project. You can
                begin Phase 01 immediately or invite a partner to share implementation
                workload.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-white/[0.06] border-y border-white/[0.08]">
                {orderedMissingSkills.map((gap, index) => (
                  <div
                    key={gap.skill}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs text-zinc-500">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="font-medium text-white">{gap.skill}</span>
                        <span className="text-xs text-amber-300">· {gap.priority}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                        {gap.studyFocus}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap shrink-0">
                      ~{gap.estimatedPrepHours}h prep
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Progressive Disclosure: Project Intelligence Studio (DNA, Evolution, Innovation, Graph) */}
      <ExpandableSection
        title="Project Intelligence Studio"
        badge="DNA · Evolution · Graph"
        defaultOpen={false}
      >
        <div className="space-y-5">
          <SegmentedTabs<'dna' | 'evolution' | 'innovation' | 'graph'>
            ariaLabel="Project intelligence views"
            layoutId="project-intel-tabs"
            value={intelTab}
            onChange={setIntelTab}
            options={[
              { value: 'dna', label: 'Project DNA' },
              { value: 'evolution', label: 'Evolution Path' },
              { value: 'innovation', label: 'Innovation & Risks' },
              { value: 'graph', label: 'Intelligence Graph' },
            ]}
          />

          {intelTab === 'dna' && (() => {
            const dna = computeProjectDna(
              project,
              student ?? {
                id: 'guest',
                name: 'Student',
                email: '',
                university: '',
                academicYear: '',
                department: '',
                preferredDomain: '',
                difficultyPreference: '',
                skills: [],
                interests: [],
                bio: '',
              },
            );
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-violet-500/35 bg-violet-500/12 px-3 py-1 text-xs font-medium text-violet-200">
                    Maturity Tier: {dna.maturityTier}
                  </span>
                  <span className="text-[11px] text-zinc-400">{dna.summaryNote}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {dna.axes.map((axis) => (
                    <div
                      key={axis.key}
                      className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{axis.label}</span>
                        <span className="font-mono font-bold text-violet-300">
                          {axis.score}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{ width: `${axis.score}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-400">{axis.basis}</p>
                    </div>
                  ))}
                </div>

                {/* Feasibility & Reality Engine Simulator */}
                {(() => {
                  const sim = simulateProjectFeasibility(project, weeklyHours);
                  return (
                    <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="sim-weekly-hours"
                          className="text-xs font-semibold text-white"
                        >
                          Feasibility &amp; Reality Simulator: {weeklyHours} hrs/week
                        </label>
                        <span className="font-mono text-xs text-violet-300">
                          Best {sim.bestCaseWeeks}w · Expected {sim.expectedWeeks}w · Conservative{' '}
                          {sim.conservativeWeeks}w
                        </span>
                      </div>
                      <input
                        id="sim-weekly-hours"
                        type="range"
                        min={5}
                        max={25}
                        step={1}
                        value={weeklyHours}
                        onChange={(e) => setWeeklyHours(Number(e.target.value))}
                        className="w-full accent-violet-500"
                      />
                      <p className="text-xs text-emerald-300">{sim.mvpScopeNote}</p>
                      {sim.realityWarnings.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-amber-300">
                          {sim.realityWarnings.map((w) => (
                            <li key={w}>⚠ {w}</li>
                          ))}
                        </ul>
                      )}
                      <p className="text-[10px] text-zinc-500">{sim.assumptionsNote}</p>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {intelTab === 'evolution' && (() => {
            const stages = computeProjectEvolution(project);
            const activeStage =
              stages.find((s) => s.stage === selectedEvolutionStage) ?? stages[2];
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-zinc-400">
                    Select a target maturity stage to inspect upgrades and save your evolution path.
                  </p>
                  {onSaveNote && (
                    <button
                      type="button"
                      onClick={() => {
                        const summary = `[Evolution Target: Stage 0${activeStage.stage} ${activeStage.label} (~${activeStage.estimatedWeeks}w)]\n${activeStage.architectureShift}\nVerification: ${activeStage.verificationTarget}`;
                        const nextNote = noteDraft ? `${noteDraft}\n\n${summary}` : summary;
                        handleNoteChange(nextNote);
                        setEvolutionSavedHint(true);
                        window.setTimeout(() => setEvolutionSavedHint(false), 2000);
                      }}
                      className="rounded-lg border border-violet-500/35 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
                    >
                      {evolutionSavedHint
                        ? 'Saved to Notes ✓'
                        : `Save Stage 0${activeStage.stage} Plan`}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {stages.map((stage) => {
                    const selected = stage.stage === activeStage.stage;
                    return (
                      <button
                        key={stage.stage}
                        type="button"
                        onClick={() => setSelectedEvolutionStage(stage.stage)}
                        className={`rounded-lg border p-4 text-left transition-colors ${
                          selected
                            ? 'border-violet-500/60 bg-violet-500/12'
                            : 'border-white/[0.08] bg-[#0B0B10] hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-violet-400">
                            Stage 0{stage.stage} · {stage.label}
                          </span>
                          <span className="font-mono text-zinc-400">
                            ~{stage.estimatedWeeks}w
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] font-medium text-zinc-500">
                          {stage.pathway}
                        </p>
                        <p className="mt-2 text-xs text-zinc-300">
                          {stage.architectureShift}
                        </p>
                        <ul className="mt-2 space-y-1 text-[11px] text-zinc-400">
                          {stage.addedCapabilities.map((cap) => (
                            <li key={cap}>— {cap}</li>
                          ))}
                        </ul>
                        <p className="mt-2 border-t border-white/[0.07] pt-2 text-[11px] text-emerald-300/90">
                          {stage.upgradeBenefit}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {intelTab === 'innovation' && (() => {
            const innovations = computeProjectInnovations(project);
            const quality = computeProjectQualityAndRisks(
              project,
              student ?? {
                id: 'guest',
                name: 'Student',
                email: '',
                university: '',
                academicYear: '',
                department: '',
                preferredDomain: '',
                difficultyPreference: '',
                skills: [],
                interests: [],
                bio: '',
              },
            );
            return (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-violet-300">
                    Project Innovation &amp; Differentiation Paths
                  </h3>
                  {innovations.map((idea) => (
                    <div
                      key={idea.title}
                      className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3 text-xs"
                    >
                      <p className="font-semibold text-white">
                        {idea.category}: {idea.title}
                      </p>
                      <p className="mt-1 text-zinc-400">{idea.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-amber-300">
                      Quality &amp; Risk Matrix
                    </h3>
                    <span className="font-mono text-xs text-emerald-300">
                      Readiness: {quality.readinessScore}%
                    </span>
                  </div>
                  <div className="space-y-2">
                    {quality.risks.map((risk) => (
                      <div
                        key={risk.area}
                        className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3 text-xs"
                      >
                        <p className="font-semibold text-white">
                          [{risk.severity}] {risk.area}
                        </p>
                        <p className="mt-1 text-zinc-400">{risk.mitigation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {intelTab === 'graph' && (
            <ProjectIntelligenceGraph
              project={project}
              allProjects={allProjects.length > 0 ? allProjects : [project]}
              onOpenProject={(id) => onOpenProject?.(id)}
            />
          )}
        </div>
      </ExpandableSection>

      {/* Interactive Phased Development Roadmap */}
      <section className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Development Roadmap
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Structured academic milestones with concrete deliverables. Check off phases
              as you plan or complete them (saved persistently to your workspace).
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-xs tabular-nums text-violet-300 whitespace-nowrap">
              {project.completedMilestoneIds.length} of {project.roadmap.length} phases
              completed (
              {project.roadmap.length > 0
                ? Math.round(
                    (project.completedMilestoneIds.length / project.roadmap.length) * 100,
                  )
                : 0}
              %)
            </p>
            <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-[#0B0B10]">
              <motion.div
                className="h-full rounded-full bg-violet-500"
                initial={{ width: 0 }}
                animate={{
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
                transition={{ duration: 0.45, ease: SAAS_EASE }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 divide-y divide-white/[0.06]">
          {project.roadmap.map((milestone) => {
            const isCompleted = project.completedMilestoneIds.includes(milestone.id);
            const isBusy = togglingMilestoneId === milestone.id;

            return (
              <div key={milestone.id} className="py-6 first:pt-2 last:pb-2">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs">
                      <span className="font-mono font-semibold text-violet-400">
                        {milestone.phase}
                      </span>
                      <span className="text-zinc-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-zinc-400">
                        {milestone.durationWeeks}{' '}
                        {milestone.durationWeeks === 1 ? 'week' : 'weeks'}
                      </span>
                      {isCompleted && (
                        <>
                          <span className="text-zinc-600" aria-hidden="true">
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
                        <p className="text-xs font-semibold text-zinc-400">
                          Key Objectives
                        </p>
                        <ul className="mt-2 space-y-1.5 text-sm text-zinc-300">
                          {milestone.objectives.map((obj) => (
                            <li key={obj} className="leading-relaxed">
                              — {obj}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-zinc-400">
                          Graded Deliverables
                        </p>
                        <ul className="mt-2 space-y-1.5 text-sm text-zinc-200">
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
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-white/[0.1] bg-[#0B0B10] text-zinc-200 hover:border-violet-500/40 hover:text-white'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 text-zinc-400" aria-hidden="true" />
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
      <section className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-white">
              <Sparkles className="h-5 w-5 text-violet-400" aria-hidden="true" />
              <span>AI Project Roadmap &amp; Guidance</span>
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Generate a personalized study plan, tailored 4-phase roadmap, and defense
              checklist via server-side Gemini AI.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {aiGuidance && (
              <button
                type="button"
                onClick={handleCopyAiGuidance}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B0B10] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.2] hover:text-white whitespace-nowrap"
              >
                {copiedGuidance ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                )}
                <span>{copiedGuidance ? 'Copied Plan' : 'Copy Plan'}</span>
              </button>
            )}
            {student && (
              <button
                type="button"
                disabled={isGeneratingAi}
                onClick={handleGenerateAiGuidance}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60 whitespace-nowrap"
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
          <p className="mt-5 text-sm text-zinc-400">
            Click <strong className="text-zinc-200">Generate AI Roadmap &amp; Guidance</strong>{' '}
            to tailor this project&apos;s milestones and missing-skill study plan to your
            current profile using Gemini.
          </p>
        )}

        {aiGuidance && (
          <div className="mt-6 space-y-6">
            {aiGuidance.personalizedFitSummary && (
              <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 p-4">
                <p className="text-xs font-semibold text-violet-300">
                  Personalized Fit Assessment ({aiGuidance.modelUsed})
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
                  {aiGuidance.personalizedFitSummary}
                </p>
              </div>
            )}

            {aiGuidance.projectUnderstanding?.problemExplanation && (
              <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4 space-y-3">
                <h3 className="text-xs font-semibold text-violet-300">
                  A. Project Understanding
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  {aiGuidance.projectUnderstanding.problemExplanation}
                </p>
                {aiGuidance.projectUnderstanding.objectives?.length > 0 && (
                  <ul className="space-y-1 text-xs text-zinc-300">
                    {aiGuidance.projectUnderstanding.objectives.map((obj) => (
                      <li key={obj}>— {obj}</li>
                    ))}
                  </ul>
                )}
                {aiGuidance.projectUnderstanding.expectedOutcome && (
                  <p className="border-t border-white/[0.08] pt-2 text-xs text-emerald-300">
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
                <div className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0B0B10]">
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
                        <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                          {item.actionPlan}
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap shrink-0">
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
                  <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                    <h3 className="text-xs font-semibold text-violet-300">
                      C. Learning Order &amp; Topics
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                      {(aiGuidance.learningPlan.learningOrder?.length > 0
                        ? aiGuidance.learningPlan.learningOrder
                        : aiGuidance.learningPlan.topics
                      ).map((t) => (
                        <li key={t}>— {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                    <h3 className="text-xs font-semibold text-emerald-300">
                      Practice Exercises &amp; Mini-Projects
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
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
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                  <h3 className="text-xs font-semibold text-violet-300">
                    D. Technical Architecture Blueprint
                  </h3>
                  <dl className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-zinc-300">Frontend</dt>
                      <dd className="mt-0.5 text-zinc-400">
                        {aiGuidance.technicalArchitecture.frontend}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-zinc-300">Backend &amp; APIs</dt>
                      <dd className="mt-0.5 text-zinc-400">
                        {aiGuidance.technicalArchitecture.backend}{' '}
                        {aiGuidance.technicalArchitecture.apis}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-zinc-300">Database &amp; AI/ML</dt>
                      <dd className="mt-0.5 text-zinc-400">
                        {aiGuidance.technicalArchitecture.database}{' '}
                        {aiGuidance.technicalArchitecture.aiMl}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-zinc-300">Deployment</dt>
                      <dd className="mt-0.5 text-zinc-400">
                        {aiGuidance.technicalArchitecture.deployment}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

            {aiGuidance.tailoredRoadmap.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-violet-300">
                  E. AI-Tailored Development Roadmap
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {aiGuidance.tailoredRoadmap.map((phase) => (
                    <div
                      key={`${phase.phase}-${phase.title}`}
                      className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-violet-400">
                          {phase.phase}
                        </span>
                        <span className="font-mono text-zinc-400">
                          {phase.durationWeeks}w
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-semibold text-white">
                        {phase.title}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-zinc-300">
                        {(phase.weeklyMilestones?.length > 0
                          ? phase.weeklyMilestones
                          : phase.objectives
                        ).map((obj) => (
                          <li key={obj}>— {obj}</li>
                        ))}
                      </ul>
                      {phase.deliverables?.length > 0 && (
                        <p className="mt-3 border-t border-white/[0.08] pt-2 text-[11px] text-zinc-400">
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
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                  <h3 className="text-xs font-semibold text-zinc-300">
                    F. Viva &amp; Technical Defense Questions
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-300">
                    {[
                      ...(aiGuidance.presentationPrep?.vivaQuestions ?? []),
                      ...(aiGuidance.presentationPrep?.defenseQuestions ?? []),
                    ].map((q) => (
                      <li key={q}>? {q}</li>
                    ))}
                  </ul>
                  {aiGuidance.presentationPrep?.expectedDemo && (
                    <p className="mt-3 border-t border-white/[0.08] pt-2 text-xs text-violet-300">
                      Expected Live Demo: {aiGuidance.presentationPrep.expectedDemo}
                    </p>
                  )}
                </div>
              )}

              {aiGuidance.defenseChecklist.length > 0 && (
                <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4">
                  <h3 className="text-xs font-semibold text-emerald-300">
                    Documentation &amp; Defense Checklist
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-300">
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

      {/* Progressive Disclosure: Related Research Papers (from Supabase research_papers) */}
      <ExpandableSection
        title="Related Research Papers"
        badge={`${displayedPapers.length} ${displayedPapers.length === 1 ? 'paper' : 'papers'}`}
        defaultOpen={false}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <BookOpen className="h-4 w-4 text-violet-400" aria-hidden="true" />
            <span>Filter &amp; sort literature references</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {availablePaperDomains.length > 0 && (
              <select
                aria-label="Filter research papers by domain"
                value={paperDomainFilter}
                onChange={(e) => setPaperDomainFilter(e.target.value)}
                className="saas-input px-3 py-1.5 text-xs font-medium text-zinc-200"
              >
                <option value="All">All Domains ({researchPapers.length})</option>
                {availablePaperDomains.map((dom) => (
                  <option key={dom} value={dom}>
                    {dom}
                  </option>
                ))}
              </select>
            )}
            <SegmentedTabs<'relevance' | 'newest' | 'oldest'>
              ariaLabel="Sort research papers"
              layoutId="paper-sort-tabs"
              value={paperSortMode}
              onChange={setPaperSortMode}
              options={[
                { value: 'relevance', label: 'Relevant' },
                { value: 'newest', label: 'Newest' },
                { value: 'oldest', label: 'Oldest' },
              ]}
            />
            <span className="font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap">
              {displayedPapers.length} {displayedPapers.length === 1 ? 'paper' : 'papers'}
            </span>
          </div>
        </div>

        {researchPapers.length === 0 ? (
          <p className="mt-5 text-sm text-zinc-400">
            No research papers found in Supabase{' '}
            <code className="font-mono text-xs text-zinc-300">research_papers</code>. Run{' '}
            <code className="font-mono text-xs text-zinc-300">
              supabase/seed/001_research_papers.sql
            </code>{' '}
            in the Supabase SQL Editor to populate academic references.
          </p>
        ) : displayedPapers.length === 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              No papers match the selected domain ({paperDomainFilter}).
            </p>
            <button
              type="button"
              onClick={() => setPaperDomainFilter('All')}
              className="text-xs font-medium text-violet-400 hover:text-violet-300"
            >
              Show All Domains
            </button>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-white/[0.06]">
            {displayedPapers.map((paper) => (
              <article key={paper.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                      <span className="font-medium text-violet-300">{paper.projectDomain}</span>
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
                    <p className="mt-0.5 text-xs text-zinc-400">{paper.authors}</p>
                    {paper.abstract && (
                      <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                        {paper.abstract}
                      </p>
                    )}
                    <div className="mt-2.5 space-y-1 text-xs">
                      <p className="text-zinc-200">
                        <strong className="font-medium text-violet-300">Why relevant: </strong>
                        {paper.whyRelevant}
                      </p>
                      <p className="text-zinc-400">
                        <strong className="font-medium text-zinc-300">Supports: </strong>
                        {paper.supportedComponent} ·{' '}
                        <strong className="font-medium text-zinc-300">Concepts: </strong>
                        {paper.keyConcepts.join(', ')}
                      </p>
                    </div>
                  </div>

                  {paper.paperUrl && (
                    <a
                      href={paper.paperUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B0B10] px-3 py-1.5 text-xs font-medium text-violet-300 transition-colors hover:border-violet-500/40 hover:text-white whitespace-nowrap"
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
      </ExpandableSection>
    </div>
  );
}
