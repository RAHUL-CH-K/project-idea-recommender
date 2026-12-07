import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { PROJECT_DOMAINS } from '../data/seedData.ts';
import { generateAiUniquenessInsights } from '../services/aiService.ts';
import { analyzeProjectUniqueness } from '../services/uniquenessEngine.ts';
import type {
  AiUniquenessInsights,
  ProjectDomain,
  ProjectIdea,
  UniquenessAnalysisResult,
  UniquenessSubmission,
} from '../types/index.ts';

interface UniquenessCheckerPageProps {
  projects: ProjectIdea[];
  isLoadingProjects?: boolean;
  onOpenProject: (projectId: string) => void;
  onAnalysisComplete?: (title: string, similarityPercent: number) => void;
}

export function UniquenessCheckerPage({
  projects,
  isLoadingProjects = false,
  onOpenProject,
  onAnalysisComplete,
}: UniquenessCheckerPageProps) {
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<ProjectDomain | ''>('');
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [techInput, setTechInput] = useState('');
  const [keyFeatures, setKeyFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<UniquenessAnalysisResult | null>(null);
  const [lastSubmission, setLastSubmission] = useState<UniquenessSubmission | null>(
    null,
  );
  const [aiInsights, setAiInsights] = useState<AiUniquenessInsights | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const addTech = (raw: string) => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setTechnologies((prev) => {
      const next = [...prev];
      for (const item of items) {
        if (!next.some((t) => t.toLowerCase() === item.toLowerCase()) && next.length < 20) {
          next.push(item);
        }
      }
      return next;
    });
    setTechInput('');
  };

  const addFeature = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setKeyFeatures((prev) => {
      if (prev.some((f) => f.toLowerCase() === cleaned.toLowerCase()) || prev.length >= 12) {
        return prev;
      }
      return [...prev, cleaned];
    });
    setFeatureInput('');
  };

  const handleAnalyzeSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setAiInsights(null);
    setAiError(null);

    if (title.trim().length < 4) {
      setValidationError('Please enter a project title (at least 4 characters).');
      return;
    }
    if (problemStatement.trim().length < 15) {
      setValidationError(
        'Please describe the problem statement (at least 15 characters).',
      );
      return;
    }
    if (proposedSolution.trim().length < 15) {
      setValidationError(
        'Please describe your proposed solution (at least 15 characters).',
      );
      return;
    }
    if (projects.length === 0) {
      setValidationError(
        'Project catalog is still loading or unavailable. Try again once projects load.',
      );
      return;
    }

    const submission: UniquenessSubmission = {
      title: title.trim(),
      problemStatement: problemStatement.trim(),
      proposedSolution: proposedSolution.trim(),
      domain,
      technologies,
      keyFeatures,
    };

    const result = analyzeProjectUniqueness(submission, projects);
    setLastSubmission(submission);
    setAnalysis(result);
    onAnalysisComplete?.(submission.title, result.overallSimilarityPercent);
  };

  const handleGenerateAiInsights = async () => {
    if (!lastSubmission || !analysis) return;
    setIsGeneratingAi(true);
    setAiError(null);
    try {
      const res = await generateAiUniquenessInsights(lastSubmission, analysis);
      setAiInsights(res);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to generate AI originality guidance right now.',
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Project Uniqueness &amp; Similarity Checker
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Compare your proposed idea against all {projects.length} projects in Supabase
            using deterministic TF-IDF, cosine similarity, problem-statement overlap,
            and technology matching.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
          {isLoadingProjects ? 'Loading catalog...' : `${projects.length} catalog projects`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Submission Form */}
        <form
          onSubmit={handleAnalyzeSubmit}
          noValidate
          className="space-y-5 rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 lg:col-span-5"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <FileSearch className="h-4 w-4 text-blue-400" aria-hidden="true" />
            <span>Submit Your Project Concept</span>
          </h2>

          {validationError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-xs text-red-200"
            >
              {validationError}
            </div>
          )}

          <div>
            <label htmlFor="uniq-title" className="block text-xs font-medium text-slate-300">
              Project Title
            </label>
            <input
              id="uniq-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., AI-Assisted Campus Study Group Matcher"
              className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="uniq-domain" className="block text-xs font-medium text-slate-300">
              Project Domain
            </label>
            <select
              id="uniq-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as ProjectDomain | '')}
              className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select domain (optional)</option>
              {PROJECT_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="uniq-problem" className="block text-xs font-medium text-slate-300">
              Problem Statement
            </label>
            <textarea
              id="uniq-problem"
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Describe the specific pain point or academic/industry gap..."
              className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="uniq-solution" className="block text-xs font-medium text-slate-300">
              Proposed Solution
            </label>
            <textarea
              id="uniq-solution"
              rows={3}
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              placeholder="Explain your technical approach, workflow, and architecture..."
              className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="uniq-tech" className="block text-xs font-medium text-slate-300">
              Technologies ({technologies.length})
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="uniq-tech"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTech(techInput);
                  }
                }}
                placeholder="e.g., Python, React, PostgreSQL"
                className="flex-1 rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addTech(techInput)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2C3E61] bg-[#162038] px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-[#1E2B4A]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {technologies.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {technologies.map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() =>
                      setTechnologies((prev) => prev.filter((t) => t !== tech))
                    }
                    className="inline-flex items-center gap-1 rounded border border-blue-500/35 bg-blue-600/15 px-2 py-1 text-xs text-blue-200 hover:border-red-400/50 hover:text-red-200"
                  >
                    <span>{tech}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="uniq-feature" className="block text-xs font-medium text-slate-300">
              Key Features ({keyFeatures.length})
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="uniq-feature"
                type="text"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeature(featureInput);
                  }
                }}
                placeholder="e.g., Offline sync queue, Grad-CAM explainability"
                className="flex-1 rounded-lg border border-[#243452] bg-[#0B1221] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addFeature(featureInput)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2C3E61] bg-[#162038] px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-[#1E2B4A]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {keyFeatures.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {keyFeatures.map((feat) => (
                  <button
                    key={feat}
                    type="button"
                    onClick={() =>
                      setKeyFeatures((prev) => prev.filter((f) => f !== feat))
                    }
                    className="inline-flex items-center gap-1 rounded border border-indigo-500/35 bg-indigo-600/15 px-2 py-1 text-xs text-indigo-200 hover:border-red-400/50 hover:text-red-200"
                  >
                    <span>{feat}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoadingProjects}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
          >
            Run TF-IDF Similarity &amp; Uniqueness Check
          </button>
        </form>

        {/* Results Panel */}
        <div className="space-y-6 lg:col-span-7">
          {!analysis ? (
            <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-10 text-center">
              <FileSearch className="mx-auto h-8 w-8 text-blue-400" aria-hidden="true" />
              <p className="mt-4 font-display text-lg font-semibold text-white">
                Check Idea Originality Against the 50-Project Catalog
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Enter your project title, problem statement, proposed solution, and
                stack on the left to compute TF-IDF cosine similarity and identify
                concrete differentiators.
              </p>
            </div>
          ) : (
            <>
              {/* Summary Strip */}
              <section className="grid grid-cols-1 gap-4 rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-400">Overall Max Similarity</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-300">
                    {analysis.overallSimilarityPercent}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Originality Score</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-300">
                    {analysis.uniquenessScorePercent}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Assessment Verdict</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-blue-500/35 bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-200">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{analysis.verdict}</span>
                  </p>
                </div>
              </section>

              {/* Unique Aspects & Originality Suggestions */}
              <section className="grid grid-cols-1 gap-5 rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-emerald-400">
                    Unique Aspects Detected
                  </h3>
                  {analysis.uniqueAspects.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-400">
                      Add distinctive features or technologies to highlight unique scope.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                      {analysis.uniqueAspects.map((item) => (
                        <li key={item}>— {item}</li>
                      ))}
                    </ul>
                  )}
                  {analysis.matchingTechnologies.length > 0 && (
                    <p className="mt-4 border-t border-[#1E2B45] pt-3 text-xs text-slate-400">
                      Shared catalog technologies:{' '}
                      <span className="font-mono text-slate-200">
                        {analysis.matchingTechnologies.join(', ')}
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-amber-300">
                    Originality Improvement Suggestions
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                    {analysis.originalitySuggestions.map((sug) => (
                      <li key={sug}>— {sug}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Gemini AI Differentiator Advisor */}
              <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[#1E2B45] pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
                      <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                      <span>Gemini Originality &amp; Differentiator Advisor</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Explains TF-IDF overlap results and suggests novel differentiators.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={handleGenerateAiInsights}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap"
                  >
                    {isGeneratingAi ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isGeneratingAi
                        ? 'Analyzing with Gemini...'
                        : 'Explain & Suggest Differentiators'}
                    </span>
                  </button>
                </div>

                {aiError && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiInsights && (
                  <div className="mt-4 space-y-4">
                    <p className="text-xs leading-relaxed text-slate-200">
                      {aiInsights.overlapExplanation}
                    </p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-3.5">
                        <p className="text-xs font-semibold text-emerald-300">
                          Recommended Differentiators
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                          {aiInsights.differentiators.map((d) => (
                            <li key={d}>— {d}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-[#1E2B45] bg-[#0B1221] p-3.5">
                        <p className="text-xs font-semibold text-indigo-300">
                          Originality Upgrades
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                          {aiInsights.originalityImprovements.map((imp) => (
                            <li key={imp}>— {imp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Similar Existing Projects */}
              <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
                <h3 className="font-display text-base font-semibold text-white">
                  Most Similar Existing Projects (Top 5)
                </h3>
                <div className="mt-4 divide-y divide-[#1E2B45]">
                  {analysis.similarProjects.map((match) => (
                    <div
                      key={match.projectId}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenProject(match.projectId)}
                          className="text-left font-medium text-white transition-colors hover:text-blue-300"
                        >
                          {match.title}
                        </button>
                        <p className="mt-1 text-xs text-slate-400">
                          {match.domain} · {match.difficulty} · Problem similarity{' '}
                          <span className="font-mono text-slate-200">
                            {match.problemSimilarity}%
                          </span>{' '}
                          · Tech overlap{' '}
                          <span className="font-mono text-slate-200">
                            {match.techOverlapPercent}%
                          </span>
                        </p>
                        {match.matchingTechnologies.length > 0 && (
                          <p className="mt-1 font-mono text-[11px] text-blue-300">
                            Matching tech: {match.matchingTechnologies.join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-left sm:text-right">
                        <p className="font-mono text-lg font-bold tabular-nums text-amber-300">
                          {match.overallSimilarity}%
                        </p>
                        <p className="text-[11px] text-slate-400">Similarity</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
