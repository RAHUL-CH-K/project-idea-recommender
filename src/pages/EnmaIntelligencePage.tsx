import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FolderGit2,
  GitMerge,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatedArcGauge } from '../components/MotionPrimitives.tsx';
import { ExpandableSection, SegmentedTabs } from '../components/SelectionControls.tsx';
import { askEnmaAssistant, type EnmaAssistantRole } from '../services/aiService.ts';
import {
  generateProjectFusion,
  generateVerifiedResumeSummary,
  matchJobDescriptionToProjects,
} from '../services/enma/enmaCareerAndFusion.ts';
import {
  runEnmaDeterministicPlan,
  runEnmaGeminiPlan,
  runEnmaProfileAnalysis,
  runEnmaProgressReadiness,
} from '../services/enma/enmaOrchestrator.ts';
import { ENMA_CAPABILITIES } from '../services/enma/enmaRegistry.ts';
import {
  analyzePublicGitHubRepo,
  type GitHubAnalysisReport,
} from '../services/githubService.ts';
import type { EnmaActivityRecord, EnmaDeepProjectPlan } from '../types/enma.ts';
import type { AppRoute, ProjectRecommendation, StudentProfile } from '../types/index.ts';

interface EnmaIntelligencePageProps {
  student: StudentProfile;
  recommendations: ProjectRecommendation[];
  recentProjectIds?: string[];
  onOpenProject: (projectId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

type EnmaTab =
  | 'assistant'
  | 'planner'
  | 'readiness'
  | 'career'
  | 'github'
  | 'capabilities';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function EnmaIntelligencePage({
  student,
  recommendations,
  recentProjectIds = [],
  onOpenProject,
  onNavigate,
}: EnmaIntelligencePageProps) {
  const [activeTab, setActiveTab] = useState<EnmaTab>('assistant');
  const [enmaLogs, setEnmaLogs] = useState<EnmaActivityRecord[]>([]);

  // Assistant + Voice state
  const [assistantRole, setAssistantRole] = useState<EnmaAssistantRole>('advisor');
  const [assistantProjectId, setAssistantProjectId] = useState<string>(
    recommendations[0]?.id ?? '',
  );
  const [promptInput, setPromptInput] = useState('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [assistantModel, setAssistantModel] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [isAskingEnma, setIsAskingEnma] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Planner state
  const [plannerProjectId, setPlannerProjectId] = useState<string>(
    recommendations[0]?.id ?? '',
  );
  const [geminiPlan, setGeminiPlan] = useState<EnmaDeepProjectPlan | null>(null);
  const [geminiPlanSummary, setGeminiPlanSummary] = useState<string | null>(null);
  const [isPlanningGemini, setIsPlanningGemini] = useState(false);
  const [plannerError, setPlannerError] = useState<string | null>(null);

  // Career & Fusion state
  const [jdText, setJdText] = useState('');
  const [fusionAId, setFusionAId] = useState<string>(recommendations[0]?.id ?? '');
  const [fusionBId, setFusionBId] = useState<string>(
    recommendations[1]?.id ?? recommendations[0]?.id ?? '',
  );

  // GitHub Intelligence state
  const [repoInput, setRepoInput] = useState('');
  const [ghReport, setGhReport] = useState<GitHubAnalysisReport | null>(null);
  const [isAnalyzingRepo, setIsAnalyzingRepo] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);

  const pushLog = (record: Omit<EnmaActivityRecord, 'id' | 'timestamp'>) => {
    setEnmaLogs((prev) =>
      [
        {
          ...record,
          id: `enma-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 12),
    );
  };

  const profileResult = useMemo(
    () => runEnmaProfileAnalysis(student, recommendations, recentProjectIds),
    [student, recommendations, recentProjectIds],
  );

  const readinessResult = useMemo(
    () => runEnmaProgressReadiness(student, recommendations),
    [student, recommendations],
  );

  const selectedPlannerProject = useMemo(
    () =>
      recommendations.find((p) => p.id === plannerProjectId) ??
      recommendations[0] ??
      null,
    [recommendations, plannerProjectId],
  );

  const deterministicPlanResult = useMemo(
    () => runEnmaDeterministicPlan(selectedPlannerProject, student),
    [selectedPlannerProject, student],
  );

  const activePlan =
    geminiPlan && geminiPlan.projectId === selectedPlannerProject?.id
      ? geminiPlan
      : deterministicPlanResult.data;

  const activePlanSummary =
    geminiPlan && geminiPlan.projectId === selectedPlannerProject?.id && geminiPlanSummary
      ? geminiPlanSummary
      : deterministicPlanResult.reasoningSummary;

  const jdResult = useMemo(() => {
    if (jdText.trim().length < 8) return null;
    return matchJobDescriptionToProjects(jdText, student, recommendations);
  }, [jdText, student, recommendations]);

  const fusionProposal = useMemo(() => {
    const projA = recommendations.find((p) => p.id === fusionAId) ?? recommendations[0];
    const projB = recommendations.find((p) => p.id === fusionBId) ?? recommendations[1];
    if (!projA || !projB || projA.id === projB.id) return null;
    return generateProjectFusion(projA, projB);
  }, [recommendations, fusionAId, fusionBId]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleVoiceInput = () => {
    setVoiceError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setVoiceError(
        'Voice input (Web Speech API) is not supported in this browser. Type your question below instead.',
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setPromptInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = (event) => {
        setVoiceError(
          event.error === 'not-allowed'
            ? 'Microphone permission was denied. Allow mic access or type your prompt.'
            : `Voice recognition stopped (${event.error ?? 'error'}).`,
        );
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceError('Unable to start browser voice recognition.');
      setIsListening(false);
    }
  };

  const handleToggleSpeakReply = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceError('Text-to-speech is not supported in this browser.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    if (!assistantReply) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(assistantReply);
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleAskEnma = async () => {
    const cleaned = promptInput.trim();
    if (cleaned.length < 2) {
      setAssistantError('Enter a question, error message, or project goal (at least 2 characters).');
      return;
    }
    setIsAskingEnma(true);
    setAssistantError(null);
    const contextProject = recommendations.find((p) => p.id === assistantProjectId) ?? null;

    try {
      const res = await askEnmaAssistant({
        message: cleaned,
        role: assistantRole,
        student,
        project: contextProject,
      });
      setAssistantReply(res.reply);
      setAssistantModel(res.modelUsed);
      pushLog({
        workflowId: 'project_planning',
        summary: `ENMA ${assistantRole} responded for ${contextProject?.title ?? 'workspace context'}`,
        source: 'gemini',
        status: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach ENMA AI.';
      setAssistantError(msg);
      pushLog({
        workflowId: 'project_planning',
        summary: `ENMA ${assistantRole} request failed: ${msg}`,
        source: 'gemini',
        status: 'error',
      });
    } finally {
      setIsAskingEnma(false);
    }
  };

  const handleRunGeminiPlan = async () => {
    if (!selectedPlannerProject) return;
    setIsPlanningGemini(true);
    setPlannerError(null);
    const result = await runEnmaGeminiPlan(selectedPlannerProject, student);
    if (result.status === 'success' && result.data) {
      setGeminiPlan(result.data);
      setGeminiPlanSummary(result.reasoningSummary);
      pushLog({
        workflowId: 'project_planning',
        summary: `Generated deep Gemini plan for ${selectedPlannerProject.title}`,
        source: 'gemini',
        status: 'success',
      });
    } else {
      setPlannerError(result.error ?? 'Unable to generate Gemini plan.');
      pushLog({
        workflowId: 'project_planning',
        summary: `Gemini plan failed for ${selectedPlannerProject.title}`,
        source: 'gemini',
        status: 'error',
      });
    }
    setIsPlanningGemini(false);
  };

  const speechSupported = Boolean(getSpeechRecognitionConstructor());

  return (
    <div className="space-y-8">
      {/* Header & Live Context */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
            <Cpu className="h-3 w-3" aria-hidden="true" />
            <span>ENMA Project Intelligence</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            ENMA Intelligence Hub
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Modular deterministic + Gemini orchestration for multi-step planning, skill readiness,
            career matching, debugging, and viva preparation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-lg border border-white/[0.08] bg-[#13131A] px-3 py-1.5 font-mono text-zinc-300">
            {student.skills.length} skills
          </span>
          <span className="rounded-lg border border-white/[0.08] bg-[#13131A] px-3 py-1.5 font-mono text-zinc-300">
            {student.preferredDomain || 'All domains'}
          </span>
          <span className="rounded-lg border border-white/[0.08] bg-[#13131A] px-3 py-1.5 font-mono text-violet-300">
            {recommendations.filter((p) => p.isSaved).length} saved
          </span>
        </div>
      </div>

      {/* Workflow Navigation */}
      <SegmentedTabs<EnmaTab>
        ariaLabel="ENMA Intelligence workflows"
        layoutId="enma-workflow-tabs"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'assistant', label: 'Advisor & Voice' },
          { value: 'planner', label: 'Multi-Step Planner' },
          { value: 'readiness', label: 'Profile & Readiness' },
          { value: 'career', label: 'Career & Fusion' },
          { value: 'github', label: 'GitHub Intel' },
          {
            value: 'capabilities',
            label: 'Capabilities',
            badge: ENMA_CAPABILITIES.length,
          },
        ]}
      />

      {/* TAB 1: CONTEXT-AWARE ADVISOR, DEBUGGER, VIVA COACH & VOICE */}
      {activeTab === 'assistant' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Ask ENMA Assistant
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Context-aware guidance using your profile skills and selected blueprint.
                </p>
              </div>
              <SegmentedTabs<EnmaAssistantRole>
                ariaLabel="ENMA role"
                layoutId="enma-role-tabs"
                value={assistantRole}
                onChange={setAssistantRole}
                options={[
                  { value: 'advisor', label: 'Advisor' },
                  { value: 'architect', label: 'Architect' },
                  { value: 'debugger', label: 'Debugger' },
                  { value: 'viva_coach', label: 'Viva Coach' },
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="enma-project-context"
                className="block text-xs font-medium text-zinc-300"
              >
                Project Context
              </label>
              <select
                id="enma-project-context"
                value={assistantProjectId}
                onChange={(e) => setAssistantProjectId(e.target.value)}
                className="saas-input mt-1.5 w-full px-3.5 py-2 text-xs text-white"
              >
                <option value="">General Workspace Context</option>
                {recommendations.slice(0, 20).map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.title} ({proj.domain} · {proj.matchScore}% match)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="enma-prompt-input"
                  className="block text-xs font-medium text-zinc-300"
                >
                  {assistantRole === 'debugger'
                    ? 'Paste error message, stack trace, or code snippet'
                    : assistantRole === 'viva_coach'
                      ? 'Ask for demo script, slide outline, or practice viva questions'
                      : 'Ask ENMA about scope, architecture, or next steps'}
                </label>
                <button
                  type="button"
                  onClick={handleToggleVoiceInput}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isListening
                      ? 'border-red-500/40 bg-red-500/15 text-red-300'
                      : 'border-white/[0.1] bg-[#0B0B10] text-zinc-300 hover:text-white'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3 w-3 text-violet-400" aria-hidden="true" />
                  )}
                  <span>
                    {isListening
                      ? 'Stop Listening'
                      : speechSupported
                        ? 'Voice Input'
                        : 'Voice Unavailable'}
                  </span>
                </button>
              </div>
              <textarea
                id="enma-prompt-input"
                rows={4}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={
                  assistantRole === 'debugger'
                    ? 'e.g., TS2688 Cannot find type definition file for vite/client...'
                    : 'e.g., How should I scope Phase 01–02 of this project for an 8-week semester?'
                }
                className="saas-input mt-2 w-full px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
              />
            </div>

            {voiceError && (
              <p className="text-xs text-amber-300" role="status">
                {voiceError}
              </p>
            )}

            {assistantError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span>{assistantError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-zinc-500">
                Responses use server-side Gemini with rate limiting (20 req/min).
              </p>
              <button
                type="button"
                disabled={isAskingEnma}
                onClick={handleAskEnma}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60"
              >
                {isAskingEnma ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isAskingEnma ? 'Thinking...' : 'Ask ENMA'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  ENMA Response
                </h3>
                {assistantModel && (
                  <p className="font-mono text-[11px] text-zinc-500">{assistantModel}</p>
                )}
              </div>
              {assistantReply && (
                <button
                  type="button"
                  onClick={handleToggleSpeakReply}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0B0B10] px-3 py-1 text-xs text-zinc-300 hover:text-white"
                >
                  {isSpeaking ? (
                    <VolumeX className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                  )}
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Aloud'}</span>
                </button>
              )}
            </div>

            {!assistantReply ? (
              <div className="py-12 text-center">
                <Sparkles className="mx-auto h-7 w-7 text-violet-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  Ready for your question
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Choose Advisor, Architect, Debugger, or Viva Coach and send a prompt.
                </p>
              </div>
            ) : (
              <div className="mt-4 max-h-[380px] overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-200">
                {assistantReply}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: MULTI-STEP PROJECT PLANNER */}
      {activeTab === 'planner' && activePlan && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="enma-planner-select"
                className="block text-xs font-medium text-zinc-400"
              >
                Select Blueprint to Plan
              </label>
              <select
                id="enma-planner-select"
                value={plannerProjectId}
                onChange={(e) => setPlannerProjectId(e.target.value)}
                className="saas-input mt-1.5 w-full max-w-xl px-3.5 py-2 text-sm text-white"
              >
                {recommendations.slice(0, 25).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.domain} · {p.matchScore}% match)
                  </option>
                ))}
              </select>
              <p className="mt-2.5 text-xs text-violet-200/90">
                <strong className="font-semibold text-violet-300">ENMA Summary: </strong>
                {activePlanSummary}
              </p>
            </div>

            <button
              type="button"
              disabled={isPlanningGemini}
              onClick={handleRunGeminiPlan}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-60 whitespace-nowrap"
            >
              {isPlanningGemini ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isPlanningGemini ? 'Generating Gemini Plan...' : 'Deepen with Gemini'}
              </span>
            </button>
          </div>

          {plannerError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200"
            >
              {plannerError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5">
              <p className="text-xs font-semibold text-violet-300">Feasibility</p>
              <p className="mt-1 font-display text-xl font-bold text-white">
                {activePlan.feasibilityAssessment.rating} · ~
                {activePlan.feasibilityAssessment.estimatedTotalWeeks}w
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                {activePlan.feasibilityAssessment.summary}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5">
              <p className="text-xs font-semibold text-emerald-300">MVP Scope</p>
              <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                {activePlan.scopeOptimization.mvpScope.map((item) => (
                  <li key={item}>— {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5">
              <p className="text-xs font-semibold text-amber-300">Critical Path</p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                {activePlan.dependencyAnalysis.criticalPathNote}
              </p>
              <p className="mt-2 font-mono text-[11px] text-zinc-400">
                Stack: {activePlan.architecturePlan.components.join(' · ')}
              </p>
            </div>
          </div>

          <ExpandableSection
            title="Architecture, Tech Reasoning & Technical Risks"
            badge={`${activePlan.technicalRisks.length} risks`}
            defaultOpen
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-violet-300">
                  Technology Selection Reasoning
                </h3>
                <div className="space-y-2">
                  {activePlan.technologyReasoning.map((t) => (
                    <div
                      key={t.technology}
                      className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-3 text-xs"
                    >
                      <p className="font-semibold text-white">
                        {t.technology}{' '}
                        <span className="font-normal text-zinc-400">· {t.role}</span>
                      </p>
                      <p className="mt-1 text-zinc-300">{t.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-amber-300">
                  Technical Risks &amp; Mitigations
                </h3>
                <div className="space-y-2">
                  {activePlan.technicalRisks.map((r) => (
                    <div
                      key={r.risk}
                      className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-3 text-xs"
                    >
                      <p className="font-semibold text-white">
                        [{r.severity}] {r.risk}
                      </p>
                      <p className="mt-1 text-zinc-300">{r.mitigation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ExpandableSection>
        </section>
      )}

      {/* TAB 3: PROFILE, PROGRESS & READINESS */}
      {activeTab === 'readiness' && (
        <section className="space-y-6">
          {profileResult.data && readinessResult.data && (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="flex items-center justify-between gap-6 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-5">
                  <div>
                    <p className="text-xs font-medium text-violet-300">
                      Completion Readiness
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-white">
                      {readinessResult.data.activeProjectsCount > 0
                        ? `${readinessResult.data.activeProjectsCount} Active Projects`
                        : 'Top Recommended Scope'}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                      {readinessResult.reasoningSummary}
                    </p>
                    <p className="mt-3 text-xs font-medium text-emerald-300">
                      Next: {profileResult.data.nextBestAction}
                    </p>
                  </div>
                  <AnimatedArcGauge
                    value={readinessResult.data.overallReadinessPercent}
                    label="Readiness"
                    sublabel={`~${readinessResult.data.predictedRemainingWeeks}w left`}
                    size={120}
                  />
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-7">
                  <h3 className="font-display text-base font-semibold text-white">
                    Skill Profile &amp; Highest-Leverage Gaps
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {profileResult.reasoningSummary}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {profileResult.data.topSkillGapsAcrossCatalog.map((gap) => (
                      <span
                        key={gap.skill}
                        className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200"
                      >
                        {gap.skill} · unlocks {gap.frequency} projects (~{gap.avgPrepHours}h)
                      </span>
                    ))}
                    {profileResult.data.topSkillGapsAcrossCatalog.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigate('profile')}
                        className="text-xs font-medium text-violet-300 hover:text-white"
                      >
                        Add skills in Student Profile to see gap leverage →
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6">
                <h3 className="font-display text-base font-semibold text-white">
                  Career-Oriented &amp; Adaptive Picks
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {profileResult.data.careerAlignedProjects.map((item) => (
                    <div
                      key={item.project.id}
                      className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-violet-300">
                            {item.careerAngle}
                          </span>
                          <span className="font-mono text-white">
                            {item.project.matchScore}% match
                          </span>
                        </div>
                        <p className="mt-1.5 font-display text-sm font-semibold text-white">
                          {item.project.title}
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">
                          {item.adaptiveBoostReason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProject(item.project.id)}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-white"
                      >
                        <span>Open Blueprint</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 4: CAREER INTELLIGENCE & PROJECT FUSION */}
      {activeTab === 'career' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Briefcase className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <span>Job Description Matcher</span>
            </h2>
            <textarea
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste an internship or job description (e.g., Looking for React, TypeScript, Python, PostgreSQL, Docker)..."
              aria-label="Paste job description"
              className="saas-input w-full px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
            />
            {jdResult && (
              <div className="space-y-3 border-t border-white/[0.08] pt-4 text-xs">
                <p className="text-zinc-300">{jdResult.internshipReadinessNote}</p>
                {jdResult.missingCompetencies.length > 0 && (
                  <p className="text-amber-300">
                    Missing JD skills: {jdResult.missingCompetencies.join(', ')}
                  </p>
                )}
                <div className="space-y-2">
                  {jdResult.recommendedProjects.map((item) => (
                    <div
                      key={item.project.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0B0B10] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProject(item.project.id)}
                        className="truncate text-left font-medium text-white hover:text-violet-300"
                      >
                        {item.project.title}
                      </button>
                      <span className="shrink-0 font-mono text-[11px] text-violet-300">
                        {item.jdOverlapCount} JD matches
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recommendations[0] && (
              <div className="border-t border-white/[0.08] pt-4">
                <p className="text-xs font-semibold text-zinc-300">
                  Verified Resume Bullet (Top Project)
                </p>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-white/[0.07] bg-[#0B0B10] p-3 font-sans text-xs leading-relaxed text-zinc-300">
                  {generateVerifiedResumeSummary(recommendations[0])}
                </pre>
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <GitMerge className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <span>Project Fusion Synthesizer</span>
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                aria-label="Fusion project A"
                value={fusionAId}
                onChange={(e) => setFusionAId(e.target.value)}
                className="saas-input px-3 py-2 text-xs text-white"
              >
                {recommendations.slice(0, 15).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Fusion project B"
                value={fusionBId}
                onChange={(e) => setFusionBId(e.target.value)}
                className="saas-input px-3 py-2 text-xs text-white"
              >
                {recommendations.slice(0, 15).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            {fusionProposal ? (
              <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-white">
                    {fusionProposal.unifiedTitle}
                  </span>
                  <span className="rounded border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 text-[10px] text-violet-200">
                    {fusionProposal.complexityLabel} Complexity
                  </span>
                </div>
                <p className="leading-relaxed text-zinc-300">
                  {fusionProposal.unifiedObjective}
                </p>
                {fusionProposal.sharedTechnologies.length > 0 && (
                  <p className="font-mono text-[11px] text-emerald-300">
                    Shared stack: {fusionProposal.sharedTechnologies.join(' · ')}
                  </p>
                )}
                <ul className="space-y-1 text-zinc-400">
                  {fusionProposal.recommendedMilestones.map((m) => (
                    <li key={m}>— {m}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Select two different projects to synthesize an integrated architecture.
              </p>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: GITHUB INTELLIGENCE */}
      {activeTab === 'github' && (
        <section className="space-y-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <FolderGit2 className="h-5 w-5 text-violet-400" aria-hidden="true" />
              <span>Public GitHub Repository Intelligence</span>
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Analyze any public GitHub repository via the official GitHub REST API for
              observed engineering signals, language breakdown, and portfolio completeness.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!repoInput.trim()) return;
                setIsAnalyzingRepo(true);
                setGhError(null);
                try {
                  const report = await analyzePublicGitHubRepo(repoInput.trim());
                  setGhReport(report);
                } catch (err) {
                  setGhError(
                    err instanceof Error ? err.message : 'Unable to analyze repository.',
                  );
                } finally {
                  setIsAnalyzingRepo(false);
                }
              }}
              className="mt-4 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="e.g., RAHUL-CH-K/project-idea-recommender or https://github.com/owner/repo"
                aria-label="Public GitHub repository"
                className="saas-input flex-1 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={isAnalyzingRepo || repoInput.trim().length < 3}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50 whitespace-nowrap"
              >
                {isAnalyzingRepo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isAnalyzingRepo ? 'Analyzing Repo...' : 'Analyze Repository'}</span>
              </button>
            </form>

            {ghError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200"
              >
                {ghError}
              </div>
            )}
          </div>

          {ghReport && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {ghReport.repository.fullName}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      {ghReport.repository.description || 'No description provided.'}
                    </p>
                  </div>
                  <a
                    href={ghReport.repository.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open repository on GitHub"
                    className="rounded-lg border border-white/[0.1] bg-[#0B0B10] p-2 text-zinc-300 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 font-mono text-xs">
                  <span className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 text-zinc-200">
                    ★ {ghReport.repository.stars}
                  </span>
                  <span className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 text-zinc-200">
                    Forks: {ghReport.repository.forks}
                  </span>
                  <span className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 text-violet-300">
                    {ghReport.repository.primaryLanguage}
                  </span>
                </div>

                <div className="flex items-center justify-center pt-2">
                  <AnimatedArcGauge
                    value={ghReport.evidence.completenessScore}
                    label="Observed Signals"
                    sublabel={`${ghReport.evidence.rootFilesCount} root entries`}
                    size={120}
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#13131A] p-6 lg:col-span-7">
                <h3 className="text-xs font-semibold text-emerald-300">
                  Observed Repository Evidence (Public GitHub API)
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ghReport.evidence.signals.map((sig) => (
                    <div
                      key={sig.label}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        sig.present
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          : 'border-white/[0.07] bg-[#0B0B10] text-zinc-400'
                      }`}
                    >
                      {sig.present ? '✓ ' : '— '}
                      {sig.label}
                    </div>
                  ))}
                </div>

                {ghReport.recommendations.length > 0 && (
                  <div className="border-t border-white/[0.08] pt-4">
                    <h4 className="text-xs font-semibold text-amber-300">
                      Suggested Improvements
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                      {ghReport.recommendations.map((rec) => (
                        <li key={rec}>— {rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 6: CAPABILITIES & RECENT ENMA ACTIVITY */}
      {activeTab === 'capabilities' && (
        <section className="space-y-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Implemented ENMA Capabilities ({ENMA_CAPABILITIES.length})
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Every capability below maps directly to a validated deterministic or hybrid Gemini workflow.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ENMA_CAPABILITIES.map((cap) => (
                <div
                  key={cap.id}
                  className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{cap.title}</span>
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">{cap.description}</p>
                  <p className="mt-2 font-mono text-[10px] text-violet-300">{cap.mode}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6">
            <h3 className="font-display text-base font-semibold text-white">
              Recent ENMA Session Activity
            </h3>
            {enmaLogs.length === 0 ? (
              <p className="mt-2 text-xs text-zinc-400">
                No ENMA Gemini requests executed in this session yet. Run Deepen with Gemini or Ask ENMA to see execution logs here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-white/[0.06] text-xs">
                {enmaLogs.map((log) => (
                  <li key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-zinc-200">{log.summary}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        log.status === 'success' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {log.source} · {log.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
