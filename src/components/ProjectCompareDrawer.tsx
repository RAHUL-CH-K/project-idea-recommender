import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Clock, Sparkles, X } from 'lucide-react';
import { runEnmaComparison } from '../services/enma/enmaOrchestrator.ts';
import type { ProjectRecommendation } from '../types/index.ts';
import { SAAS_EASE } from '../utils/motionTokens.ts';

interface ProjectCompareDrawerProps {
  projects: ProjectRecommendation[];
  open: boolean;
  onClose: () => void;
  onRemoveProject: (projectId: string) => void;
  onOpenProject: (projectId: string) => void;
}

export function ProjectCompareDrawer({
  projects,
  open,
  onClose,
  onRemoveProject,
  onOpenProject,
}: ProjectCompareDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const comparisonInsight = useMemo(
    () => (projects.length >= 2 ? runEnmaComparison(projects) : null),
    [projects],
  );

  return (
    <AnimatePresence>
      {open && projects.length > 0 && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Compare selected projects"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: SAAS_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: SAAS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#13131A] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Compare Projects ({projects.length})
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Side-by-side comparison of difficulty, duration, stack, and skill fit.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="rounded-lg border border-white/[0.1] bg-[#0B0B10] p-2 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {comparisonInsight?.status === 'success' && comparisonInsight.data && (
              <div className="mt-5 rounded-xl border border-violet-500/25 bg-violet-500/10 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ENMA Trade-Off Analysis</span>
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {comparisonInsight.reasoningSummary}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-200">
                  {comparisonInsight.data.tradeoffHighlights.map((line) => (
                    <li key={line}>— {line}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0E0E13] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-violet-300">
                        {proj.domain}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveProject(proj.id)}
                        aria-label={`Remove ${proj.title} from comparison`}
                        className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                      {proj.title}
                    </h3>

                    <div className="mt-4 space-y-2.5 border-y border-white/[0.07] py-3.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Match Score</span>
                        <span className="font-mono font-bold text-violet-300">
                          {proj.matchScore}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Difficulty</span>
                        <span className="font-medium text-white">{proj.difficulty}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Duration</span>
                        <span className="inline-flex items-center gap-1 font-mono text-white">
                          <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                          {proj.estimatedWeeks} weeks
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Suitability</span>
                        <span
                          className={
                            proj.isSuitableLevel ? 'text-emerald-400' : 'text-amber-300'
                          }
                        >
                          {proj.isSuitableLevel ? 'Good Fit' : 'Stretch Goal'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-[11px] font-medium text-zinc-400">
                        Required Skills ({proj.matchedSkills.length}/
                        {proj.requiredSkills.length} matched)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {proj.requiredSkills.map((skill) => {
                          const matched = proj.matchedSkills.includes(skill);
                          return (
                            <span
                              key={skill}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${
                                matched
                                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/[0.08] bg-[#13131A] text-zinc-400'
                              }`}
                            >
                              {matched && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-[11px] font-medium text-zinc-400">Tech Stack</p>
                      <p className="mt-1 font-mono text-[11px] text-zinc-300">
                        {proj.technologies.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProject(proj.id);
                    }}
                    className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
                  >
                    <span>Open Blueprint</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
