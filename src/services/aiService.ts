import type {
  AiProjectGuidance,
  AiUniquenessInsights,
  ProjectRecommendation,
  StudentProfile,
  UniquenessAnalysisResult,
  UniquenessSubmission,
} from '../types/index.ts';
import { getCurrentSession } from './authService.ts';

const metaEnv = (
  import.meta as ImportMeta & { env?: Record<string, string | undefined> }
).env;

const API_BASE =
  metaEnv?.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || '/api/v1';

export interface AiHealthStatus {
  status: string;
  runtime: string;
  api_version: string;
  gemini_configured: boolean;
  gemini?: {
    configured: boolean;
    model: string;
  };
  supabase_auth_configured: boolean;
}

export class AiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
  readonly correlationId?: string;

  constructor(params: {
    message: string;
    status: number;
    code?: string;
    retryable?: boolean;
    retryAfterSeconds?: number;
    correlationId?: string;
  }) {
    super(params.message);
    this.name = 'AiClientError';
    this.status = params.status;
    this.code = params.code ?? 'AI_REQUEST_FAILED';
    this.retryable = params.retryable ?? false;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.correlationId = params.correlationId;
  }
}

export async function fetchAiHealthStatus(): Promise<AiHealthStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/ai/health`);
    if (!res.ok) return null;
    return (await res.json()) as AiHealthStatus;
  } catch {
    return null;
  }
}

export async function postAiEndpoint<T>(
  path: string,
  body: unknown,
  options?: { signal?: AbortSignal },
): Promise<T> {
  const session = await getCurrentSession();
  const token = session?.access_token;
  if (!token) {
    throw new AiClientError({
      message: 'Please sign in to generate personalized AI guidance.',
      status: 401,
      code: 'AUTH_REQUIRED',
      retryable: false,
    });
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: options?.signal,
      body: JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new AiClientError({
      message:
        'Unable to reach the AI guidance server. Check your network connection and ensure the backend server is running.',
      status: 503,
      code: 'NETWORK_UNREACHABLE',
      retryable: true,
    });
  }

  const text = await response.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const detail =
      parsed && typeof parsed.detail === 'string'
        ? parsed.detail
        : `AI guidance request failed (${response.status}).`;
    const code =
      parsed && typeof parsed.code === 'string'
        ? parsed.code
        : response.status === 429
          ? 'GEMINI_RATE_LIMITED'
          : 'AI_REQUEST_FAILED';
    const retryable =
      parsed && typeof parsed.retryable === 'boolean'
        ? parsed.retryable
        : response.status >= 500 || response.status === 429;
    const retryAfterSeconds =
      parsed && typeof parsed.retryAfterSeconds === 'number'
        ? parsed.retryAfterSeconds
        : undefined;
    const correlationId =
      parsed && typeof parsed.correlationId === 'string'
        ? parsed.correlationId
        : undefined;

    throw new AiClientError({
      message: detail,
      status: response.status,
      code,
      retryable,
      retryAfterSeconds,
      correlationId,
    });
  }

  return parsed as unknown as T;
}

export function formatAiRecoveryMessage(err: unknown): string {
  if (err instanceof AiClientError) {
    if (err.code === 'GEMINI_NOT_CONFIGURED') {
      return `${err.message} Deterministic project matching, skill-gap analysis, and roadmaps remain fully available.`;
    }
    if (err.code === 'GEMINI_RATE_LIMITED' && err.retryAfterSeconds) {
      return `${err.message} Suggested retry wait: ~${err.retryAfterSeconds}s.`;
    }
    return err.correlationId
      ? `${err.message} (Ref: ${err.correlationId.slice(0, 8)})`
      : err.message;
  }
  return err instanceof Error ? err.message : 'Unable to complete AI request right now.';
}

export async function generateAiProjectGuidance(
  project: ProjectRecommendation,
  student: StudentProfile,
): Promise<AiProjectGuidance> {
  return postAiEndpoint<AiProjectGuidance>('/ai/project-guidance', {
    project: {
      id: project.id,
      title: project.title,
      domain: project.domain,
      difficulty: project.difficulty,
      estimatedWeeks: project.estimatedWeeks,
      problemStatement: project.problemStatement,
      proposedSolution: project.proposedSolution,
      requiredSkills: project.requiredSkills,
      technologies: project.technologies,
      missingSkills: project.missingSkills,
    },
    student: {
      academicYear: student.academicYear,
      department: student.department,
      preferredDomain: student.preferredDomain,
      difficultyPreference: student.difficultyPreference,
      skills: student.skills,
      interests: student.interests,
    },
  });
}

export async function generateAiUniquenessInsights(
  submission: UniquenessSubmission,
  analysis: UniquenessAnalysisResult,
): Promise<AiUniquenessInsights> {
  return postAiEndpoint<AiUniquenessInsights>('/ai/uniqueness-insights', {
    submission,
    analysis: {
      overallSimilarityPercent: analysis.overallSimilarityPercent,
      verdict: analysis.verdict,
      similarProjects: analysis.similarProjects.slice(0, 3),
    },
  });
}

export type EnmaAssistantRole = 'advisor' | 'architect' | 'debugger' | 'viva_coach';

export interface EnmaChatResponse {
  reply: string;
  role: EnmaAssistantRole;
  modelUsed: string;
  generatedAt: string;
}

export async function askEnmaAssistant(params: {
  message: string;
  role: EnmaAssistantRole;
  student: StudentProfile;
  project?: ProjectRecommendation | null;
}): Promise<EnmaChatResponse> {
  return postAiEndpoint<EnmaChatResponse>('/ai/enma-chat', {
    message: params.message,
    role: params.role,
    context: {
      academicYear: params.student.academicYear,
      preferredDomain: params.student.preferredDomain,
      skills: params.student.skills,
      projectTitle: params.project?.title,
      projectDomain: params.project?.domain,
    },
  });
}
