import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { WorkspaceLayout } from './components/WorkspaceLayout.tsx';
import { SEED_TEAMMATES } from './data/seedData.ts';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { TeamCollaborationPage } from './pages/TeamCollaborationPage.tsx';
import { UniquenessCheckerPage } from './pages/UniquenessCheckerPage.tsx';
import {
  getCurrentSession,
  logoutUser,
  mapSupabaseUserToStudentProfile,
  onAuthSessionChange,
  updateStudentProfileMetadata,
  type AuthActionResult,
} from './services/authService.ts';
import {
  computeComplementaryTeammates,
  computeProjectRecommendations,
} from './services/matchingEngine.ts';
import { isSupabaseConfigured } from './services/supabaseClient.ts';
import {
  createTeamInSupabase,
  fetchActivityLogsFromSupabase,
  fetchOrCreateStudentProfile,
  fetchProjectSkillsMapFromSupabase,
  fetchPublicProjectsFromSupabase,
  fetchResearchPapersFromSupabase,
  fetchRoadmapProgressFromSupabase,
  fetchSavedProjectIdsFromSupabase,
  fetchSkillsCatalogFromSupabase,
  fetchStudentSkillsFromSupabase,
  fetchTeamInvitationsFromSupabase,
  fetchTeammateDirectoryFromSupabase,
  fetchTeamsFromSupabase,
  joinTeamInSupabase,
  leaveTeamInSupabase,
  logActivityInSupabase,
  saveProjectInSupabase,
  sendTeamInvitationInSupabase,
  syncRecommendationsInSupabase,
  syncStudentSkillsInSupabase,
  toggleRoadmapProgressInSupabase,
  unsaveProjectInSupabase,
  updateStudentProfileInSupabase,
  updateTeamInvitationStatusInSupabase,
} from './services/supabaseDataService.ts';
import {
  appendUserActivity,
  loadUserWorkspaceState,
  saveUserWorkspaceState,
  type UserWorkspaceState,
} from './services/workspaceStorage.ts';
import type {
  ActivityItem,
  ActivityType,
  AiProjectGuidance,
  AppRoute,
  ProjectIdea,
  ResearchPaperItem,
  SkillCatalogItem,
  StudentProfile,
  TeamInfo,
  TeamInvitationItem,
  TeammateProfile,
} from './types/index.ts';

const PROTECTED_ROUTES: ReadonlySet<AppRoute> = new Set([
  'dashboard',
  'recommendations',
  'project-details',
  'uniqueness',
  'profile',
  'team',
]);

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  landing: '/',
  auth: '/auth',
  dashboard: '/dashboard',
  recommendations: '/recommendations',
  'project-details': '/project-details',
  uniqueness: '/uniqueness',
  profile: '/profile',
  team: '/team',
};

function parseRouteFromLocation(): {
  route: AppRoute;
  projectId: string | null;
} {
  if (typeof window === 'undefined') {
    return { route: 'landing', projectId: null };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const projectId = params.get('id');

  const matched = (Object.entries(ROUTE_TO_PATH) as [AppRoute, string][]).find(
    ([, p]) => p === path,
  );
  return {
    route: matched ? matched[0] : 'landing',
    projectId,
  };
}

function syncUrlToRoute(
  nextRoute: AppRoute,
  projectId?: string | null,
  replace = false,
): void {
  if (typeof window === 'undefined') return;
  const basePath = ROUTE_TO_PATH[nextRoute] ?? '/';
  const nextUrl =
    nextRoute === 'project-details' && projectId
      ? `${basePath}?id=${encodeURIComponent(projectId)}`
      : basePath;

  const current = `${window.location.pathname}${window.location.search}`;
  if (current === nextUrl) return;

  if (replace) {
    window.history.replaceState(null, '', nextUrl);
  } else {
    window.history.pushState(null, '', nextUrl);
  }
}

export default function App() {
  const initialLocation = useMemo(() => parseRouteFromLocation(), []);
  const [route, setRoute] = useState<AppRoute>(initialLocation.route);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');
  const [session, setSession] = useState<Session | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isHydratingDb, setIsHydratingDb] = useState(false);

  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [skillsCatalog, setSkillsCatalog] = useState<SkillCatalogItem[]>([]);
  const [projectSkillsMap, setProjectSkillsMap] = useState<
    Map<string, Map<string, 'Core' | 'Recommended'>>
  >(() => new Map());
  const [savedProjectIds, setSavedProjectIds] = useState<string[]>([]);
  const [teams, setTeams] = useState<TeamInfo[]>([]);
  const [researchPapers, setResearchPapers] = useState<ResearchPaperItem[]>([]);
  const [directoryPeers, setDirectoryPeers] = useState<TeammateProfile[]>([]);
  const [teamInvitations, setTeamInvitations] = useState<TeamInvitationItem[]>([]);
  const [dbActivityLogs, setDbActivityLogs] = useState<ActivityItem[] | null>(null);
  const [hasRoadmapTable, setHasRoadmapTable] = useState(false);
  const [hasInvitationsTable, setHasInvitationsTable] = useState(false);
  const [hasActivityTable, setHasActivityTable] = useState(false);
  const [dbCompletedMilestoneMap, setDbCompletedMilestoneMap] = useState<
    Record<string, string[]>
  >({});

  // Transitional fallback state when additive migration tables are not yet created
  const [workspaceState, setWorkspaceState] = useState<UserWorkspaceState>(() =>
    loadUserWorkspaceState(''),
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    initialLocation.projectId,
  );
  const [teamSkillFilter, setTeamSkillFilter] = useState<string[]>([]);

  const [supabaseProjects, setSupabaseProjects] = useState<ProjectIdea[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [togglingMilestoneId, setTogglingMilestoneId] = useState<string | null>(null);
  const [pendingTeammateId, setPendingTeammateId] = useState<string | null>(null);
  const [pendingTeamId, setPendingTeamId] = useState<number | null>(null);
  const [pendingInvitationId, setPendingInvitationId] = useState<number | null>(null);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [hasDirectoryRpc, setHasDirectoryRpc] = useState(false);
  const [aiGuidanceCache, setAiGuidanceCache] = useState<
    Record<string, AiProjectGuidance>
  >({});
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const lastSyncedRecKeyRef = useRef<string>('');

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback(
    (nextRoute: AppRoute, projectIdOverride?: string | null) => {
      if (PROTECTED_ROUTES.has(nextRoute) && !session?.user) {
        setAuthInitialMode('login');
        setRoute('auth');
        syncUrlToRoute('auth');
        window.scrollTo({ top: 0, behavior: 'auto' });
        showToast('Please sign in to access your workspace.', 'info');
        return;
      }
      setRoute(nextRoute);
      syncUrlToRoute(
        nextRoute,
        projectIdOverride !== undefined ? projectIdOverride : selectedProjectId,
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [session, selectedProjectId, showToast],
  );

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRouteFromLocation();
      if (parsed.projectId) {
        setSelectedProjectId(parsed.projectId);
      }
      if (PROTECTED_ROUTES.has(parsed.route) && !session?.user) {
        setAuthInitialMode('login');
        setRoute('auth');
      } else {
        setRoute(parsed.route);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [session]);

  const loadSupabaseProjects = useCallback(async () => {
    setIsLoadingProjects(true);
    setProjectsError(null);

    if (!isSupabaseConfigured) {
      setSupabaseProjects([]);
      setProjectsError(
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      );
      setIsLoadingProjects(false);
      return;
    }

    try {
      const projects = await fetchPublicProjectsFromSupabase();
      if (projects.length === 0) {
        setSupabaseProjects([]);
        setProjectsError(
          'Connected to Supabase, but no project records were returned from the projects table.',
        );
      } else {
        setSupabaseProjects(projects);
      }
    } catch (err) {
      setSupabaseProjects([]);
      setProjectsError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch projects from Supabase right now.',
      );
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    void loadSupabaseProjects();
  }, [loadSupabaseProjects]);

  const hydrateUserDatabase = useCallback(
    async (activeSession: Session, projectsList: ProjectIdea[]) => {
      const user = activeSession.user;
      setIsHydratingDb(true);
      try {
        const [
          catalogRes,
          savedRes,
          papersRes,
          teamsRes,
          roadmapRes,
          invitationsRes,
          activityRes,
          directoryRes,
        ] = await Promise.allSettled([
          fetchSkillsCatalogFromSupabase(),
          fetchSavedProjectIdsFromSupabase(user.id),
          fetchResearchPapersFromSupabase(),
          fetchTeamsFromSupabase(projectsList),
          fetchRoadmapProgressFromSupabase(user.id),
          fetchTeamInvitationsFromSupabase(user.id),
          fetchActivityLogsFromSupabase(user.id),
          fetchTeammateDirectoryFromSupabase(),
        ]);

        const catalog =
          catalogRes.status === 'fulfilled' ? catalogRes.value : [];
        setSkillsCatalog(catalog);

        if (savedRes.status === 'fulfilled') {
          setSavedProjectIds(savedRes.value);
        }
        if (papersRes.status === 'fulfilled') {
          setResearchPapers(papersRes.value);
        }
        if (teamsRes.status === 'fulfilled') {
          setTeams(teamsRes.value);
        }
        if (roadmapRes.status === 'fulfilled' && roadmapRes.value.available) {
          setHasRoadmapTable(true);
          setDbCompletedMilestoneMap(roadmapRes.value.map);
        } else {
          setHasRoadmapTable(false);
        }
        if (invitationsRes.status === 'fulfilled' && invitationsRes.value.available) {
          setHasInvitationsTable(true);
          setTeamInvitations(invitationsRes.value.invitations);
        } else {
          setHasInvitationsTable(false);
        }
        if (activityRes.status === 'fulfilled' && activityRes.value.available) {
          setHasActivityTable(true);
          setDbActivityLogs(activityRes.value.activity);
        } else {
          setHasActivityTable(false);
          setDbActivityLogs(null);
        }
        if (directoryRes.status === 'fulfilled' && directoryRes.value.available) {
          setHasDirectoryRpc(true);
          setDirectoryPeers(directoryRes.value.teammates);
        } else {
          setHasDirectoryRpc(false);
          setDirectoryPeers([]);
        }

        const [studentSkillsRes, projectSkillsRes] = await Promise.allSettled([
          fetchStudentSkillsFromSupabase(user.id, catalog),
          fetchProjectSkillsMapFromSupabase(catalog),
        ]);

        const studentSkills =
          studentSkillsRes.status === 'fulfilled' ? studentSkillsRes.value : [];

        if (projectSkillsRes.status === 'fulfilled') {
          setProjectSkillsMap(projectSkillsRes.value);
        }

        try {
          const dbProfile = await fetchOrCreateStudentProfile(user, studentSkills);
          setStudentProfile(dbProfile);
        } catch (profileErr) {
          // Fall back to Auth metadata view if profiles RLS blocks insert/read,
          // and notify the user cleanly.
          setStudentProfile(mapSupabaseUserToStudentProfile(user));
          showToast(
            profileErr instanceof Error
              ? profileErr.message
              : 'Loaded basic profile; check Supabase profiles RLS policies.',
            'info',
          );
        }
      } finally {
        setIsHydratingDb(false);
      }
    },
    [showToast],
  );

  // Restore Supabase Auth session on load and subscribe to auth state changes
  useEffect(() => {
    let active = true;

    const applySession = (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);

      if (nextSession?.user) {
        setWorkspaceState(loadUserWorkspaceState(nextSession.user.id));
        setStudentProfile((prev) =>
          prev?.id === nextSession.user.id
            ? prev
            : mapSupabaseUserToStudentProfile(nextSession.user),
        );
        setRoute((prev) => {
          const target = prev === 'landing' || prev === 'auth' ? 'dashboard' : prev;
          syncUrlToRoute(target, undefined, true);
          return target;
        });
      } else {
        setStudentProfile(null);
        setSavedProjectIds([]);
        setTeams([]);
        setWorkspaceState(loadUserWorkspaceState(''));
        setSelectedProjectId(null);
        setTeamSkillFilter([]);
        lastSyncedRecKeyRef.current = '';
        setRoute((prev) => {
          const target = PROTECTED_ROUTES.has(prev) ? 'auth' : prev;
          syncUrlToRoute(target, null, true);
          return target;
        });
      }
    };

    getCurrentSession()
      .then((initialSession) => {
        applySession(initialSession);
      })
      .catch(() => {
        applySession(null);
      })
      .finally(() => {
        if (active) {
          setIsCheckingAuth(false);
        }
      });

    const subscription = onAuthSessionChange((event, nextSession) => {
      applySession(nextSession);
      if (event === 'SIGNED_OUT') {
        setRoute('landing');
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Hydrate Supabase DB tables whenever user session or projects catalog updates
  useEffect(() => {
    if (!session?.user) return;
    void hydrateUserDatabase(session, supabaseProjects);
  }, [session, supabaseProjects, hydrateUserDatabase]);

  const updateWorkspaceForUser = useCallback(
    (updater: (prev: UserWorkspaceState) => UserWorkspaceState) => {
      if (!session?.user) return;
      const userId = session.user.id;
      setWorkspaceState((prev) => {
        const next = updater(prev);
        saveUserWorkspaceState(userId, next);
        return next;
      });
    },
    [session],
  );

  const handleAuthSuccess = useCallback(
    async (result: AuthActionResult) => {
      if (result.session?.user) {
        setSession(result.session);
        setWorkspaceState(loadUserWorkspaceState(result.session.user.id));
        setStudentProfile(mapSupabaseUserToStudentProfile(result.session.user));
        setRoute('dashboard');
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      showToast(result.message, 'success');
    },
    [showToast],
  );

  const handleSignOut = useCallback(async () => {
    try {
      await logoutUser();
      setSession(null);
      setStudentProfile(null);
      setSavedProjectIds([]);
      setTeams([]);
      setSelectedProjectId(null);
      setTeamSkillFilter([]);
      setRoute('landing');
      window.scrollTo({ top: 0, behavior: 'auto' });
      showToast('Signed out of your workspace.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to sign out right now.',
        'info',
      );
    }
  }, [showToast]);

  const recordActivity = useCallback(
    (type: ActivityType, title: string, detail: string) => {
      if (!session?.user) return;
      const userId = session.user.id;
      if (hasActivityTable) {
        const optimistic: ActivityItem = {
          id: `act-${Date.now()}`,
          type,
          title,
          detail,
          timestamp: new Date().toISOString(),
        };
        setDbActivityLogs((prev) => [optimistic, ...(prev ?? [])].slice(0, 25));
        void logActivityInSupabase(userId, type, title, detail);
      } else {
        updateWorkspaceForUser((prev) =>
          appendUserActivity(prev, type, title, detail),
        );
      }
    },
    [session, hasActivityTable, updateWorkspaceForUser],
  );

  const effectiveMilestoneMap = hasRoadmapTable
    ? dbCompletedMilestoneMap
    : workspaceState.completedMilestoneMap;

  const liveRecommendations = useMemo(() => {
    if (!studentProfile || supabaseProjects.length === 0) {
      return [];
    }
    return computeProjectRecommendations(
      supabaseProjects,
      studentProfile,
      savedProjectIds,
      effectiveMilestoneMap,
      projectSkillsMap,
    );
  }, [
    studentProfile,
    supabaseProjects,
    savedProjectIds,
    effectiveMilestoneMap,
    projectSkillsMap,
  ]);

  // Persist personalized recommendations to Supabase recommendations table
  useEffect(() => {
    if (!session?.user || liveRecommendations.length === 0 || isHydratingDb) {
      return;
    }
    const syncKey = `${session.user.id}:${liveRecommendations
      .slice(0, 10)
      .map((r) => `${r.id}-${r.matchScore}`)
      .join(',')}`;

    if (lastSyncedRecKeyRef.current === syncKey) {
      return;
    }
    lastSyncedRecKeyRef.current = syncKey;

    void syncRecommendationsInSupabase(session.user.id, liveRecommendations).catch(
      () => {
        // Non-blocking persistence error if recommendations RLS restricts writes
      },
    );
  }, [session, liveRecommendations, isHydratingDb]);

  const liveTeammates = useMemo(() => {
    if (!studentProfile) {
      return [];
    }
    const peerSource = hasDirectoryRpc ? directoryPeers : SEED_TEAMMATES;
    const invitedIds = hasInvitationsTable
      ? teamInvitations
          .filter(
            (inv) =>
              inv.senderId === studentProfile.id && inv.status === 'pending',
          )
          .map((inv) => inv.recipientId)
      : workspaceState.invitedTeammateIds;

    return computeComplementaryTeammates(
      peerSource,
      studentProfile,
      liveRecommendations,
      savedProjectIds,
      invitedIds,
    );
  }, [
    studentProfile,
    directoryPeers,
    hasInvitationsTable,
    teamInvitations,
    liveRecommendations,
    savedProjectIds,
    workspaceState.invitedTeammateIds,
  ]);

  const handleSaveProfile = useCallback(
    async (updated: Omit<StudentProfile, 'id' | 'isDemoAccount'>) => {
      if (!session?.user) return;
      const userId = session.user.id;

      await updateStudentProfileInSupabase(userId, updated);
      await syncStudentSkillsInSupabase(
        userId,
        updated.skills,
        updated.skillProficiencies ?? {},
        skillsCatalog,
      );
      const updatedUser = await updateStudentProfileMetadata(updated);

      setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
      setStudentProfile({
        id: userId,
        ...updated,
        isDemoAccount: false,
      });

      recordActivity(
        'updated_profile',
        'Updated student profile & skill vector',
        `${updated.skills.length} skills · ${updated.preferredDomain} · ${updated.difficultyPreference}`,
      );
      showToast('Profile and skills saved to Supabase. Match scores recalculated.');
    },
    [session, skillsCatalog, showToast, recordActivity],
  );

  const handleToggleSaveProject = useCallback(
    async (projectId: string, currentlySaved: boolean) => {
      if (!session?.user) return;
      const userId = session.user.id;
      setPendingProjectId(projectId);
      const target = liveRecommendations.find((p) => p.id === projectId);
      try {
        if (currentlySaved) {
          await unsaveProjectInSupabase(userId, projectId);
          setSavedProjectIds((prev) => prev.filter((id) => id !== projectId));
        } else {
          await saveProjectInSupabase(userId, projectId);
          setSavedProjectIds((prev) =>
            prev.includes(projectId) ? prev : [projectId, ...prev],
          );
        }

        recordActivity(
          currentlySaved ? 'unsaved_project' : 'saved_project',
          currentlySaved
            ? `Removed ${target?.title ?? `Project #${projectId}`} from saved projects`
            : `Saved ${target?.title ?? `Project #${projectId}`}`,
          target ? `${target.domain} · ${target.difficulty}` : 'Supabase Catalog',
        );
        showToast(
          currentlySaved
            ? 'Removed project from Supabase saved shortlist.'
            : 'Project saved to your Supabase account.',
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Could not update saved project in Supabase.',
          'info',
        );
      } finally {
        setPendingProjectId(null);
      }
    },
    [session, liveRecommendations, showToast, recordActivity],
  );

  const handleToggleMilestone = useCallback(
    async (projectId: string, milestoneId: string) => {
      if (!session?.user) return;
      const userId = session.user.id;
      setTogglingMilestoneId(milestoneId);
      const targetProject = liveRecommendations.find((p) => p.id === projectId);
      const targetMilestone = targetProject?.roadmap.find((m) => m.id === milestoneId);
      const currentlyCompleted = (effectiveMilestoneMap[projectId] ?? []).includes(
        milestoneId,
      );

      try {
        if (hasRoadmapTable) {
          await toggleRoadmapProgressInSupabase(
            userId,
            projectId,
            milestoneId,
            currentlyCompleted,
          );
          setDbCompletedMilestoneMap((prev) => {
            const existing = prev[projectId] ?? [];
            return {
              ...prev,
              [projectId]: currentlyCompleted
                ? existing.filter((id) => id !== milestoneId)
                : [...existing, milestoneId],
            };
          });
        } else {
          updateWorkspaceForUser((prev) => {
            const existing = prev.completedMilestoneMap[projectId] ?? [];
            const nextMilestones = currentlyCompleted
              ? existing.filter((id) => id !== milestoneId)
              : [...existing, milestoneId];
            return {
              ...prev,
              completedMilestoneMap: {
                ...prev.completedMilestoneMap,
                [projectId]: nextMilestones,
              },
            };
          });
        }

        if (!currentlyCompleted) {
          recordActivity(
            'completed_milestone',
            `Checked off ${targetMilestone?.phase ?? 'Phase'}: ${targetMilestone?.title ?? milestoneId}`,
            targetProject?.title ?? `Project #${projectId}`,
          );
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not update milestone status.',
          'info',
        );
      } finally {
        setTogglingMilestoneId(null);
      }
    },
    [
      session,
      liveRecommendations,
      effectiveMilestoneMap,
      hasRoadmapTable,
      updateWorkspaceForUser,
      recordActivity,
      showToast,
    ],
  );

  const handleToggleInvite = useCallback(
    async (teammateId: string, currentlyInvited: boolean) => {
      if (!session?.user) return;
      const userId = session.user.id;
      setPendingTeammateId(teammateId);
      const peerSource = hasDirectoryRpc ? directoryPeers : SEED_TEAMMATES;
      const peer = peerSource.find((t) => t.id === teammateId);
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          teammateId,
        );

      try {
        if (hasInvitationsTable && isUuid) {
          if (currentlyInvited) {
            const existing = teamInvitations.find(
              (inv) =>
                inv.senderId === userId &&
                inv.recipientId === teammateId &&
                inv.status === 'pending',
            );
            if (existing) {
              await updateTeamInvitationStatusInSupabase(existing.id, 'withdrawn');
            }
          } else {
            await sendTeamInvitationInSupabase({
              senderId: userId,
              recipientId: teammateId,
            });
          }
          const refreshed = await fetchTeamInvitationsFromSupabase(userId);
          setTeamInvitations(refreshed.invitations);
        } else {
          updateWorkspaceForUser((prev) => {
            const nextInvites = currentlyInvited
              ? prev.invitedTeammateIds.filter((id) => id !== teammateId)
              : prev.invitedTeammateIds.includes(teammateId)
                ? prev.invitedTeammateIds
                : [teammateId, ...prev.invitedTeammateIds];
            return {
              ...prev,
              invitedTeammateIds: nextInvites,
            };
          });
        }

        recordActivity(
          currentlyInvited ? 'cancelled_invite' : 'sent_invite',
          currentlyInvited
            ? `Withdrew request to ${peer?.name ?? teammateId}`
            : `Sent collaboration request to ${peer?.name ?? teammateId}`,
          peer ? `${peer.university} · ${peer.preferredDomain}` : 'Team Directory',
        );
        showToast(
          currentlyInvited
            ? 'Collaboration request withdrawn.'
            : 'Collaboration request sent and saved.',
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to update collaboration request.',
          'info',
        );
      } finally {
        setPendingTeammateId(null);
      }
    },
    [
      session,
      directoryPeers,
      hasInvitationsTable,
      teamInvitations,
      showToast,
      updateWorkspaceForUser,
      recordActivity,
    ],
  );

  const handleCreateTeam = useCallback(
    async (payload: {
      teamName: string;
      projectId: number | null;
      description: string;
      isOpen: boolean;
    }) => {
      if (!session?.user) return;
      setIsCreatingTeam(true);
      try {
        await createTeamInSupabase({
          ...payload,
          creatorId: session.user.id,
        });
        const refreshed = await fetchTeamsFromSupabase(supabaseProjects);
        setTeams(refreshed);
        recordActivity(
          'created_team',
          `Created project team "${payload.teamName}"`,
          payload.projectId ? `Project #${payload.projectId}` : 'General team',
        );
        showToast(`Team "${payload.teamName}" created in Supabase.`);
      } finally {
        setIsCreatingTeam(false);
      }
    },
    [session, supabaseProjects, recordActivity, showToast],
  );

  const handleJoinTeam = useCallback(
    async (teamId: number) => {
      if (!session?.user) return;
      setPendingTeamId(teamId);
      try {
        await joinTeamInSupabase(teamId, session.user.id);
        const refreshed = await fetchTeamsFromSupabase(supabaseProjects);
        setTeams(refreshed);
        const joined = refreshed.find((t) => t.id === teamId);
        recordActivity(
          'joined_team',
          `Joined team "${joined?.teamName ?? teamId}"`,
          joined?.projectTitle ?? 'Project Team',
        );
        showToast('Joined project team.');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to join team.',
          'info',
        );
      } finally {
        setPendingTeamId(null);
      }
    },
    [session, supabaseProjects, recordActivity, showToast],
  );

  const handleLeaveTeam = useCallback(
    async (teamId: number) => {
      if (!session?.user) return;
      setPendingTeamId(teamId);
      const targetTeam = teams.find((t) => t.id === teamId);
      try {
        await leaveTeamInSupabase(teamId, session.user.id);
        const refreshed = await fetchTeamsFromSupabase(supabaseProjects);
        setTeams(refreshed);
        recordActivity(
          'left_team',
          `Left team "${targetTeam?.teamName ?? teamId}"`,
          targetTeam?.projectTitle ?? 'Project Team',
        );
        showToast('Left project team.', 'info');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to leave team.',
          'info',
        );
      } finally {
        setPendingTeamId(null);
      }
    },
    [session, teams, supabaseProjects, recordActivity, showToast],
  );

  const handleAcceptInvitation = useCallback(
    async (invitationId: number) => {
      if (!session?.user) return;
      setPendingInvitationId(invitationId);
      try {
        await updateTeamInvitationStatusInSupabase(invitationId, 'accepted');
        const refreshed = await fetchTeamInvitationsFromSupabase(session.user.id);
        setTeamInvitations(refreshed.invitations);
        recordActivity(
          'accepted_invite',
          'Accepted collaboration invitation',
          'Team Collaboration',
        );
        showToast('Collaboration invitation accepted.');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to accept invitation.',
          'info',
        );
      } finally {
        setPendingInvitationId(null);
      }
    },
    [session, recordActivity, showToast],
  );

  const handleDeclineInvitation = useCallback(
    async (invitationId: number) => {
      if (!session?.user) return;
      setPendingInvitationId(invitationId);
      try {
        await updateTeamInvitationStatusInSupabase(invitationId, 'declined');
        const refreshed = await fetchTeamInvitationsFromSupabase(session.user.id);
        setTeamInvitations(refreshed.invitations);
        recordActivity(
          'declined_invite',
          'Declined collaboration invitation',
          'Team Collaboration',
        );
        showToast('Collaboration invitation declined.', 'info');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to decline invitation.',
          'info',
        );
      } finally {
        setPendingInvitationId(null);
      }
    },
    [session, recordActivity, showToast],
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      const proj = liveRecommendations.find((p) => p.id === projectId);
      if (proj) {
        recordActivity('viewed_project', `Viewed ${proj.title}`, proj.domain);
      }
      navigate('project-details', projectId);
    },
    [liveRecommendations, recordActivity, navigate],
  );

  const handleFindTeammatesForSkills = useCallback(
    (skills: string[]) => {
      setTeamSkillFilter(skills);
      navigate('team');
    },
    [navigate],
  );

  const selectedProject =
    liveRecommendations.find((p) => p.id === selectedProjectId) ??
    liveRecommendations[0] ??
    null;

  const liveSavedCount = useMemo(
    () => liveRecommendations.filter((p) => p.isSaved).length,
    [liveRecommendations],
  );

  const breadcrumbLabel = (() => {
    switch (route) {
      case 'dashboard':
        return 'Dashboard';
      case 'recommendations':
        return 'Project Recommendations';
      case 'project-details':
        return selectedProject ? selectedProject.title : 'Project Details';
      case 'uniqueness':
        return 'Uniqueness Checker';
      case 'profile':
        return 'Student Profile';
      case 'team':
        return 'Team Collaboration';
      default:
        return 'Workspace';
    }
  })();

  const renderContent = () => {
    if (isCheckingAuth) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#080D18] px-4">
          <div
            role="status"
            aria-live="polite"
            className="w-full max-w-md rounded-xl border border-[#1E2B45] bg-[#11192B] p-8 text-center"
          >
            <Loader2
              className="mx-auto h-7 w-7 animate-spin text-blue-400"
              aria-hidden="true"
            />
            <p className="mt-4 font-display text-lg font-semibold text-white">
              Checking Authentication Session
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Restoring your Supabase session and academic workspace...
            </p>
          </div>
        </div>
      );
    }

    if (route === 'landing' && !studentProfile) {
      return (
        <LandingPage
          onGetStarted={(mode = 'register') => {
            setAuthInitialMode(mode);
            navigate('auth');
          }}
        />
      );
    }

    if (route === 'auth' || !studentProfile) {
      return (
        <AuthPage
          initialMode={authInitialMode}
          onBackToLanding={() => navigate('landing')}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }

    const activeWorkspaceRoute: AppRoute = PROTECTED_ROUTES.has(route)
      ? route
      : 'dashboard';

    return (
      <WorkspaceLayout
        student={studentProfile}
        activeRoute={activeWorkspaceRoute}
        breadcrumbLabel={breadcrumbLabel}
        savedCount={liveSavedCount}
        onNavigate={navigate}
        onSignOut={handleSignOut}
      >
        {activeWorkspaceRoute === 'dashboard' && (
          <DashboardPage
            student={studentProfile}
            recommendations={liveRecommendations}
            teammates={liveTeammates}
            pendingInvitationsCount={
              hasInvitationsTable
                ? teamInvitations.filter((inv) => inv.status === 'pending').length
                : undefined
            }
            activity={
              hasActivityTable && dbActivityLogs !== null
                ? dbActivityLogs
                : workspaceState.activity
            }
            pendingProjectId={pendingProjectId}
            isLoadingProjects={isLoadingProjects || isHydratingDb}
            projectsError={projectsError}
            onRetryProjects={loadSupabaseProjects}
            onOpenProject={handleOpenProject}
            onToggleSave={handleToggleSaveProject}
            onNavigate={navigate}
          />
        )}

        {activeWorkspaceRoute === 'recommendations' && (
          <RecommendationsPage
            recommendations={liveRecommendations}
            studentSkillsCount={studentProfile.skills.length}
            pendingProjectId={pendingProjectId}
            isLoading={isLoadingProjects || isHydratingDb}
            error={projectsError}
            onRetry={loadSupabaseProjects}
            onOpenProject={handleOpenProject}
            onToggleSave={handleToggleSaveProject}
            onNavigate={navigate}
          />
        )}

        {activeWorkspaceRoute === 'uniqueness' && (
          <UniquenessCheckerPage
            projects={supabaseProjects}
            isLoadingProjects={isLoadingProjects}
            onOpenProject={handleOpenProject}
            onAnalysisComplete={(title, simPercent) =>
              recordActivity(
                'checked_uniqueness',
                `Checked uniqueness for "${title}"`,
                `${simPercent}% max similarity against catalog`,
              )
            }
          />
        )}

        {activeWorkspaceRoute === 'project-details' && selectedProject && (
          <ProjectDetailsPage
            project={selectedProject}
            student={studentProfile}
            researchPapers={researchPapers}
            cachedAiGuidance={aiGuidanceCache[selectedProject.id] ?? null}
            onAiGuidanceGenerated={(projId, guidance) => {
              setAiGuidanceCache((prev) => ({ ...prev, [projId]: guidance }));
              recordActivity(
                'generated_ai_guidance',
                `Generated AI guidance for ${selectedProject.title}`,
                guidance.modelUsed,
              );
            }}
            isSavingProject={pendingProjectId === selectedProject.id}
            togglingMilestoneId={togglingMilestoneId}
            onBack={() => navigate('recommendations')}
            onToggleSave={handleToggleSaveProject}
            onToggleMilestone={handleToggleMilestone}
            onFindTeammatesForSkills={handleFindTeammatesForSkills}
          />
        )}

        {activeWorkspaceRoute === 'project-details' && !selectedProject && (
          <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-8 text-center">
            <p className="font-display text-lg font-semibold text-white">
              {isLoadingProjects
                ? 'Loading Project Blueprint...'
                : 'Project Details Unavailable'}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {projectsError ??
                'Select a project from the Recommendations catalog to view its full blueprint.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {projectsError && (
                <button
                  type="button"
                  onClick={loadSupabaseProjects}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Retry Supabase Connection
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('recommendations')}
                className="rounded-lg border border-[#243452] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
              >
                Back to Recommendations
              </button>
            </div>
          </div>
        )}

        {activeWorkspaceRoute === 'profile' && (
          <ProfilePage
            student={studentProfile}
            skillsCatalog={skillsCatalog}
            onSaveProfile={handleSaveProfile}
          />
        )}

        {activeWorkspaceRoute === 'team' && (
          <TeamCollaborationPage
            student={studentProfile}
            teammates={liveTeammates}
            teams={teams}
            invitations={teamInvitations}
            projects={supabaseProjects}
            pendingTeamId={pendingTeamId}
            pendingInvitationId={pendingInvitationId}
            isCreatingTeam={isCreatingTeam}
            onCreateTeam={handleCreateTeam}
            onJoinTeam={handleJoinTeam}
            onLeaveTeam={handleLeaveTeam}
            onAcceptInvitation={handleAcceptInvitation}
            onDeclineInvitation={handleDeclineInvitation}
            initialSkillFilter={teamSkillFilter}
            pendingTeammateId={pendingTeammateId}
            onClearInitialSkillFilter={() => setTeamSkillFilter([])}
            onToggleInvite={handleToggleInvite}
          />
        )}
      </WorkspaceLayout>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      {renderContent()}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </MotionConfig>
  );
}
