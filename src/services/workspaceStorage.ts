import type { ActivityItem, ActivityType, ProjectTaskItem } from '../types/index.ts';

export interface UserWorkspaceState {
  savedProjectIds: string[];
  completedMilestoneMap: Record<string, string[]>;
  invitedTeammateIds: string[];
  activity: ActivityItem[];
  projectNotes?: Record<string, string>;
  projectTasks?: Record<string, ProjectTaskItem[]>;
  projectCollections?: Record<string, string>;
  recentProjectIds?: string[];
}

const STORAGE_PREFIX = 'pir_supabase_workspace_v1_';

function createEmptyWorkspaceState(): UserWorkspaceState {
  return {
    savedProjectIds: [],
    completedMilestoneMap: {},
    invitedTeammateIds: [],
    activity: [],
    projectNotes: {},
    projectTasks: {},
    projectCollections: {},
    recentProjectIds: [],
  };
}

export function loadUserWorkspaceState(userId: string): UserWorkspaceState {
  if (typeof window === 'undefined' || !userId) {
    return createEmptyWorkspaceState();
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) {
      return createEmptyWorkspaceState();
    }
    const parsed = JSON.parse(raw) as Partial<UserWorkspaceState>;
    return {
      savedProjectIds: Array.isArray(parsed.savedProjectIds)
        ? parsed.savedProjectIds.filter((id): id is string => typeof id === 'string')
        : [],
      completedMilestoneMap:
        parsed.completedMilestoneMap && typeof parsed.completedMilestoneMap === 'object'
          ? parsed.completedMilestoneMap
          : {},
      invitedTeammateIds: Array.isArray(parsed.invitedTeammateIds)
        ? parsed.invitedTeammateIds.filter((id): id is string => typeof id === 'string')
        : [],
      activity: Array.isArray(parsed.activity) ? parsed.activity.slice(0, 25) : [],
      projectNotes:
        parsed.projectNotes && typeof parsed.projectNotes === 'object'
          ? parsed.projectNotes
          : {},
      projectTasks:
        parsed.projectTasks && typeof parsed.projectTasks === 'object'
          ? parsed.projectTasks
          : {},
      projectCollections:
        parsed.projectCollections && typeof parsed.projectCollections === 'object'
          ? parsed.projectCollections
          : {},
      recentProjectIds: Array.isArray(parsed.recentProjectIds)
        ? parsed.recentProjectIds
            .filter((id): id is string => typeof id === 'string')
            .slice(0, 6)
        : [],
    };
  } catch {
    return createEmptyWorkspaceState();
  }
}

export function saveUserWorkspaceState(userId: string, state: UserWorkspaceState): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${userId}`,
      JSON.stringify(state),
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function appendUserActivity(
  state: UserWorkspaceState,
  type: ActivityType,
  title: string,
  detail: string,
): UserWorkspaceState {
  const item: ActivityItem = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    title,
    detail,
    timestamp: new Date().toISOString(),
  };
  return {
    ...state,
    activity: [item, ...state.activity].slice(0, 25),
  };
}
