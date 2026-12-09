import type {
  EnmaComparisonInsight,
  EnmaDeepProjectPlan,
  EnmaExecutionResult,
  EnmaProgressReadinessReport,
  EnmaSkillProfileAnalysis,
  EnmaWorkflowId,
} from '../../types/enma.ts';
import type { ProjectRecommendation, StudentProfile } from '../../types/index.ts';
import {
  analyzeProgressAndReadiness,
  analyzeStudentSkillProfile,
  compareProjectsIntelligently,
} from './enmaContextAnalyzer.ts';
import {
  buildDeterministicProjectPlan,
  buildHybridGeminiProjectPlan,
} from './enmaPlanner.ts';
import { ENMA_WORKFLOW_CONFIGS } from './enmaRegistry.ts';

function createErrorResult<T>(
  workflowId: EnmaWorkflowId,
  message: string,
  startedAt: number,
  source: 'deterministic' | 'gemini' = 'deterministic',
): EnmaExecutionResult<T> {
  return {
    workflowId,
    status: 'error',
    data: null,
    reasoningSummary: message,
    source,
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    executedAt: new Date().toISOString(),
    error: message,
  };
}

export function runEnmaProfileAnalysis(
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
  recentProjectIds: string[] = [],
): EnmaExecutionResult<EnmaSkillProfileAnalysis> {
  const startedAt = performance.now();
  const cfg = ENMA_WORKFLOW_CONFIGS.profile_analysis;

  if (!student || !Array.isArray(recommendations)) {
    return createErrorResult(
      'profile_analysis',
      'Valid student profile and recommendations list are required.',
      startedAt,
    );
  }

  const capped = recommendations.slice(0, cfg.maxInputItems);
  const { data, reasoningSummary } = analyzeStudentSkillProfile(
    student,
    capped,
    recentProjectIds,
  );

  return {
    workflowId: 'profile_analysis',
    status: 'success',
    data,
    reasoningSummary,
    source: 'deterministic',
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    executedAt: new Date().toISOString(),
  };
}

export function runEnmaProgressReadiness(
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
): EnmaExecutionResult<EnmaProgressReadinessReport> {
  const startedAt = performance.now();
  const cfg = ENMA_WORKFLOW_CONFIGS.progress_readiness;

  if (!student || !Array.isArray(recommendations) || recommendations.length === 0) {
    return createErrorResult(
      'progress_readiness',
      'At least one project recommendation is needed to compute readiness.',
      startedAt,
    );
  }

  const { data, reasoningSummary } = analyzeProgressAndReadiness(
    student,
    recommendations.slice(0, cfg.maxInputItems),
  );

  return {
    workflowId: 'progress_readiness',
    status: 'success',
    data,
    reasoningSummary,
    source: 'deterministic',
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    executedAt: new Date().toISOString(),
  };
}

export function runEnmaComparison(
  projects: ProjectRecommendation[],
): EnmaExecutionResult<EnmaComparisonInsight> {
  const startedAt = performance.now();
  const cfg = ENMA_WORKFLOW_CONFIGS.intelligent_comparison;

  if (!Array.isArray(projects) || projects.length < 2) {
    return createErrorResult(
      'intelligent_comparison',
      'Select at least 2 projects to run an ENMA trade-off comparison.',
      startedAt,
    );
  }

  const { data, reasoningSummary } = compareProjectsIntelligently(
    projects.slice(0, cfg.maxInputItems),
  );

  return {
    workflowId: 'intelligent_comparison',
    status: 'success',
    data,
    reasoningSummary,
    source: 'deterministic',
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    executedAt: new Date().toISOString(),
  };
}

export function runEnmaDeterministicPlan(
  project: ProjectRecommendation | null,
  student: StudentProfile,
): EnmaExecutionResult<EnmaDeepProjectPlan> {
  const startedAt = performance.now();
  if (!project) {
    return createErrorResult(
      'project_planning',
      'Select a project before generating an ENMA plan.',
      startedAt,
    );
  }

  const { data, reasoningSummary } = buildDeterministicProjectPlan(project, student);
  return {
    workflowId: 'project_planning',
    status: 'success',
    data,
    reasoningSummary,
    source: 'deterministic',
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    executedAt: new Date().toISOString(),
  };
}

export async function runEnmaGeminiPlan(
  project: ProjectRecommendation | null,
  student: StudentProfile,
): Promise<EnmaExecutionResult<EnmaDeepProjectPlan>> {
  const startedAt = performance.now();
  const cfg = ENMA_WORKFLOW_CONFIGS.project_planning;

  if (!project) {
    return createErrorResult(
      'project_planning',
      'Select a project before running Gemini ENMA planning.',
      startedAt,
      'gemini',
    );
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const { data, reasoningSummary } = await buildHybridGeminiProjectPlan(
      project,
      student,
      controller.signal,
    );
    return {
      workflowId: 'project_planning',
      status: 'success',
      data,
      reasoningSummary,
      source: 'gemini',
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
      executedAt: new Date().toISOString(),
    };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'AbortError'
        ? `ENMA Gemini planner timed out after ${Math.round(cfg.timeoutMs / 1000)}s.`
        : err instanceof Error
          ? err.message
          : 'Unable to complete Gemini ENMA planning.';
    return createErrorResult('project_planning', message, startedAt, 'gemini');
  } finally {
    window.clearTimeout(timer);
  }
}
