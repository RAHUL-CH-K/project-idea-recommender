import type {
  AcademicYear,
  AuthSessionResponse,
  ProjectActionMeta,
  StudentProfile,
  WorkspaceSnapshot,
} from '../types/index.ts';

/**
 * Clean API adapter prepared for drop-in Python FastAPI migration.
 * Set VITE_API_BASE_URL (e.g., https://api.example.edu/api/v1) to switch
 * from the built-in Node.js Express runtime to a standalone FastAPI backend.
 */
const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  '/api/v1';

// Session token held strictly in memory (never written to localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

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
        : `Request failed with status ${response.status}.`;
    throw new ApiError(detail, response.status);
  }

  return parsed as unknown as T;
}

export const apiClient = {
  async loginDemo(): Promise<AuthSessionResponse> {
    const data = await request<AuthSessionResponse>('/auth/demo', {
      method: 'POST',
    });
    setAuthToken(data.token);
    return data;
  },

  async loginStudent(payload: {
    email: string;
    password: string;
  }): Promise<AuthSessionResponse> {
    const data = await request<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async registerStudent(payload: {
    name: string;
    email: string;
    password: string;
    university: string;
    academicYear: AcademicYear;
    department: string;
  }): Promise<AuthSessionResponse> {
    const data = await request<AuthSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      if (inMemoryToken) {
        await request('/auth/logout', { method: 'POST' });
      }
    } finally {
      setAuthToken(null);
    }
  },

  async getWorkspace(): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>('/workspace', { method: 'GET' });
  },

  async updateProfile(
    profile: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
  ): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>('/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  async saveProject(
    projectId: string,
    meta?: ProjectActionMeta,
  ): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>(`/saved/${encodeURIComponent(projectId)}`, {
      method: 'POST',
      body: meta ? JSON.stringify(meta) : undefined,
    });
  },

  async unsaveProject(
    projectId: string,
    meta?: ProjectActionMeta,
  ): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>(`/saved/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
      body: meta ? JSON.stringify(meta) : undefined,
    });
  },

  async toggleMilestone(
    projectId: string,
    milestoneId: string,
    meta?: ProjectActionMeta,
  ): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>(
      `/roadmap/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}/toggle`,
      {
        method: 'POST',
        body: meta ? JSON.stringify(meta) : undefined,
      },
    );
  },

  async sendTeamInvite(teammateId: string): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>(
      `/invites/${encodeURIComponent(teammateId)}`,
      { method: 'POST' },
    );
  },

  async withdrawTeamInvite(teammateId: string): Promise<WorkspaceSnapshot> {
    return request<WorkspaceSnapshot>(
      `/invites/${encodeURIComponent(teammateId)}`,
      { method: 'DELETE' },
    );
  },
};
