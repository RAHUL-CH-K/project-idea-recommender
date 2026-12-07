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

async function postAiEndpoint<T>(path: string, body: unknown): Promise<T> {
  const session = await getCurrentSession();
  const token = session?.access_token;
  if (!token) {
    throw new Error('Please sign in to generate personalized AI guidance.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Unable to reach the AI guidance server. Check your network connection and ensure the backend server is running.',
    );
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
    throw new Error(detail);
  }

  return parsed as unknown as T;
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
