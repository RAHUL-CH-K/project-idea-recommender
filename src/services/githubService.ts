import { getCurrentSession } from './authService.ts';

export interface GitHubAnalysisReport {
  repository: {
    fullName: string;
    description: string;
    htmlUrl: string;
    stars: number;
    forks: number;
    openIssues: number;
    defaultBranch: string;
    primaryLanguage: string;
    topics: string[];
    pushedAt: string | null;
  };
  languages: Record<string, number>;
  evidence: {
    rootFilesCount: number;
    signals: { label: string; present: boolean }[];
    completenessScore: number;
  };
  recommendations: string[];
  analyzedAt: string;
}

const metaEnv = (
  import.meta as ImportMeta & { env?: Record<string, string | undefined> }
).env;

const API_BASE =
  metaEnv?.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || '/api/v1';

export async function analyzePublicGitHubRepo(
  repo: string,
): Promise<GitHubAnalysisReport> {
  const session = await getCurrentSession();
  const token = session?.access_token;
  if (!token) {
    throw new Error('Please sign in to analyze a GitHub repository.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/github/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ repo }),
    });
  } catch {
    throw new Error('Unable to reach the GitHub analysis server.');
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
        : `GitHub analysis failed (${response.status}).`;
    throw new Error(detail);
  }

  return parsed as unknown as GitHubAnalysisReport;
}
