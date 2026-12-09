import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { InteractiveCursor } from './components/InteractiveCursor.tsx';
import { PageTransition } from './components/MotionPrimitives.tsx';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { WorkspaceLayout } from './components/WorkspaceLayout.tsx';
import { EnmaFloatingWidget } from './components/enma/EnmaFloatingWidget.tsx';
import { SEED_PROJECTS, SEED_TEAMMATES } from './data/seedData.ts';
import {
  PROTECTED_ROUTES,
  parseRouteFromLocation,
  syncUrlToRoute,
} from './utils/appRouting.ts';

const AuthPage = lazy(() =>
  import('./pages/AuthPage.tsx').then((m) => ({ default: m.AuthPage })),
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage })),
);
const LandingPage = lazy(() =>
  import('./pages/LandingPage.tsx').then((m) => ({ default: m.LandingPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage.tsx').then((m) => ({ default: m.ProfilePage })),
);
const ProjectDetailsPage = lazy(() =>
  import('./pages/ProjectDetailsPage.tsx').then((m) => ({
    default: m.ProjectDetailsPage,
  })),
);
const RecommendationsPage = lazy(() =>
  import('./pages/RecommendationsPage.tsx').then((m) => ({
    default: m.RecommendationsPage,
  })),
);
const TeamCollaborationPage = lazy(() =>
  import('./pages/TeamCollaborationPage.tsx').then((m) => ({
    default: m.TeamCollaborationPage,
  })),
);
const UniquenessCheckerPage = lazy(() =>
  import('./pages/UniquenessCheckerPage.tsx').then((m) => ({
    default: m.UniquenessCheckerPage,
  })),
);
const EnmaIntelligencePage = lazy(() =>
  import('./pages/EnmaIntelligencePage.tsx').then((m) => ({
    default: m.EnmaIntelligencePage,
  })),
);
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
  ProjectDomain,
  ProjectIdea,
  ProjectTaskItem,
  ResearchPaperItem,
  SkillCatalogItem,
  StudentProfile,
  TeamInfo,
  TeamInvitationItem,
  TeammateProfile,
} from './types/index.ts';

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
  const [recentProjectIds, setRecentProjectIds] = useState<string[]>([]);
  const [browseFilter, setBrowseFilter] = useState<{
    domain?: ProjectDomain | 'All';
    query?: string;
    nonce: number;
  }>({ domain: 'All', query: '', nonce: 0 });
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
  const [enmaOpenSignal, setEnmaOpenSignal] = useState(0);
  const [enmaInitialPrompt, setEnmaInitialPrompt] = useState<string | null>(null);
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
    await Promise.resolve();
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
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadSupabaseProjects();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadSupabaseProjects]);

  const hydrateUserDatabase = useCallback(
    async (activeSession: Session, projectsList: ProjectIdea[]) => {
      await Promise.resolve();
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
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void hydrateUserDatabase(session, supabaseProjects);
      }
    });
    return () => {
      cancelled = true;
    };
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

  const mergedProjects = useMemo(() => {
    const seenTitles = new Set<string>();
    const combined: ProjectIdea[] = [];
    for (const p of supabaseProjects) {
      const norm = p.title.trim().toLowerCase();
      if (!seenTitles.has(norm)) {
        seenTitles.add(norm);
        combined.push(p);
      }
    }
    for (const p of SEED_PROJECTS) {
      const norm = p.title.trim().toLowerCase();
      if (!seenTitles.has(norm)) {
        seenTitles.add(norm);
        combined.push(p);
      }
    }
    return combined;
  }, [supabaseProjects]);

  const liveRecommendations = useMemo(() => {
    if (!studentProfile || mergedProjects.length === 0) {
      return [];
    }
    return computeProjectRecommendations(
      mergedProjects,
      studentProfile,
      savedProjectIds,
      effectiveMilestoneMap,
      projectSkillsMap,
    );
  }, [
    studentProfile,
    mergedProjects,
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
    hasDirectoryRpc,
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
      const isNumericId = /^\d+$/.test(projectId);
      try {
        if (isNumericId) {
          if (currentlySaved) {
            await unsaveProjectInSupabase(userId, projectId);
          } else {
            await saveProjectInSupabase(userId, projectId);
          }
        }
        if (currentlySaved) {
          setSavedProjectIds((prev) => prev.filter((id) => id !== projectId));
        } else {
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
      hasDirectoryRpc,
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
      setRecentProjectIds((prev) => {
        const next = [projectId, ...prev.filter((id) => id !== projectId)].slice(0, 6);
        if (session?.user?.id) {
          setWorkspaceState((curr) => {
            const updated = { ...curr, recentProjectIds: next };
            saveUserWorkspaceState(session.user.id, updated);
            return updated;
          });
        }
        return next;
      });
      const proj = liveRecommendations.find((p) => p.id === projectId);
      if (proj) {
        recordActivity('viewed_project', `Viewed ${proj.title}`, proj.domain);
      }
      navigate('project-details', projectId);
    },
    [liveRecommendations, recordActivity, navigate, session],
  );

  const handleBrowseFilter = useCallback(
    (opts: { domain?: string; query?: string }) => {
      setBrowseFilter((prev) => ({
        domain: (opts.domain as ProjectDomain) ?? 'All',
        query: opts.query ?? '',
        nonce: prev.nonce + 1,
      }));
      navigate('recommendations');
    },
    [navigate],
  );

  const handleSaveProjectNote = useCallback(
    (projectId: string, note: string) => {
      const userId = session?.user?.id;
      if (!userId) return;
      setWorkspaceState((prev) => {
        const next: UserWorkspaceState = {
          ...prev,
          projectNotes: { ...(prev.projectNotes ?? {}), [projectId]: note },
        };
        saveUserWorkspaceState(userId, next);
        return next;
      });
    },
    [session],
  );

  const handleUpdateProjectTasks = useCallback(
    (projectId: string, tasks: ProjectTaskItem[]) => {
      const userId = session?.user?.id;
      if (!userId) return;
      setWorkspaceState((prev) => {
        const next: UserWorkspaceState = {
          ...prev,
          projectTasks: { ...(prev.projectTasks ?? {}), [projectId]: tasks },
        };
        saveUserWorkspaceState(userId, next);
        return next;
      });
    },
    [session],
  );

  const handleChangeProjectCollection = useCallback(
    (projectId: string, collection: string) => {
      const userId = session?.user?.id;
      if (!userId) return;
      setWorkspaceState((prev) => {
        const next: UserWorkspaceState = {
          ...prev,
          projectCollections: {
            ...(prev.projectCollections ?? {}),
            [projectId]: collection,
          },
        };
        saveUserWorkspaceState(userId, next);
        return next;
      });
      showToast(`Moved project to ${collection} collection.`, 'success');
    },
    [session, showToast],
  );

  const handleFindTeammatesForSkills = useCallback(
    (skills: string[]) => {
      setTeamSkillFilter(skills);
      navigate('team');
    },
    [navigate],
  );

  const handleAskEnma = useCallback((prompt: string) => {
    setEnmaInitialPrompt(prompt);
    setEnmaOpenSignal((n) => n + 1);
  }, []);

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
      case 'enma':
        return 'ENMA Intelligence';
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
          key={authInitialMode}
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
      <>
      <WorkspaceLayout
        student={studentProfile}
        activeRoute={activeWorkspaceRoute}
        breadcrumbLabel={breadcrumbLabel}
        savedCount={liveSavedCount}
        savedProjectIds={savedProjectIds}
        projects={mergedProjects}
        onOpenProject={handleOpenProject}
        onBrowseFilter={handleBrowseFilter}
        onNavigate={navigate}
        onSignOut={handleSignOut}
      >
        <AnimatePresence mode="wait">
          {activeWorkspaceRoute === 'dashboard' && (
            <PageTransition routeKey="dashboard">
              <DashboardPage
                student={studentProfile}
                recommendations={liveRecommendations}
                teammates={liveTeammates}
                recentProjectIds={
                  recentProjectIds.length > 0
                    ? recentProjectIds
                    : workspaceState.recentProjectIds ?? []
                }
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
                onSaveProfile={handleSaveProfile}
                onNavigate={navigate}
              />
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'recommendations' && (
            <PageTransition routeKey="recommendations">
              <RecommendationsPage
                key={browseFilter.nonce}
                recommendations={liveRecommendations}
                studentSkillsCount={studentProfile.skills.length}
                initialDomainFilter={browseFilter.domain ?? 'All'}
                initialSearchQuery={browseFilter.query ?? ''}
                pendingProjectId={pendingProjectId}
                isLoading={isLoadingProjects || isHydratingDb}
                error={projectsError}
                onRetry={loadSupabaseProjects}
                onOpenProject={handleOpenProject}
                onToggleSave={handleToggleSaveProject}
                onNavigate={navigate}
              />
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'uniqueness' && (
            <PageTransition routeKey="uniqueness">
              <UniquenessCheckerPage
                projects={mergedProjects}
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
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'enma' && (
            <PageTransition routeKey="enma">
              <EnmaIntelligencePage
                student={studentProfile}
                recommendations={liveRecommendations}
                recentProjectIds={
                  recentProjectIds.length > 0
                    ? recentProjectIds
                    : workspaceState.recentProjectIds ?? []
                }
                onOpenProject={handleOpenProject}
                onNavigate={navigate}
              />
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'project-details' && selectedProject && (
            <PageTransition routeKey={`project-details-${selectedProject.id}`}>
              <ProjectDetailsPage
                key={selectedProject.id}
                project={selectedProject}
                allProjects={liveRecommendations}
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
                projectNote={workspaceState.projectNotes?.[selectedProject.id] ?? ''}
                onSaveNote={handleSaveProjectNote}
                projectTasks={workspaceState.projectTasks?.[selectedProject.id] ?? []}
                onUpdateTasks={handleUpdateProjectTasks}
                collectionLabel={
                  workspaceState.projectCollections?.[selectedProject.id] ?? 'Shortlist'
                }
                onChangeCollection={handleChangeProjectCollection}
                isSavingProject={pendingProjectId === selectedProject.id}
                togglingMilestoneId={togglingMilestoneId}
                onBack={() => navigate('recommendations')}
                onToggleSave={handleToggleSaveProject}
                onToggleMilestone={handleToggleMilestone}
                onFindTeammatesForSkills={handleFindTeammatesForSkills}
                onOpenProject={handleOpenProject}
                onAskEnma={handleAskEnma}
              />
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'project-details' && !selectedProject && (
            <PageTransition routeKey="project-details-empty">
              <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-8 text-center">
                <p className="font-display text-lg font-semibold text-white">
                  {isLoadingProjects
                    ? 'Loading Project Blueprint...'
                    : 'Project Details Unavailable'}
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  {projectsError ??
                    'Select a project from the Recommendations catalog to view its full blueprint.'}
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  {projectsError && (
                    <button
                      type="button"
                      onClick={loadSupabaseProjects}
                      className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
                    >
                      Retry Supabase Connection
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('recommendations')}
                    className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white"
                  >
                    Back to Recommendations
                  </button>
                </div>
              </div>
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'profile' && (
            <PageTransition routeKey="profile">
              <ProfilePage
                key={studentProfile.id}
                student={studentProfile}
                skillsCatalog={skillsCatalog}
                onSaveProfile={handleSaveProfile}
              />
            </PageTransition>
          )}

          {activeWorkspaceRoute === 'team' && (
            <PageTransition routeKey="team">
              <TeamCollaborationPage
                student={studentProfile}
                teammates={liveTeammates}
                teams={teams}
                invitations={teamInvitations}
                projects={mergedProjects}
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
            </PageTransition>
          )}
        </AnimatePresence>
      </WorkspaceLayout>
      <EnmaFloatingWidget
        route={activeWorkspaceRoute}
        student={studentProfile}
        selectedProject={selectedProject}
        topRecommendation={liveRecommendations[0] ?? null}
        externalOpenSignal={enmaOpenSignal}
        externalInitialPrompt={enmaInitialPrompt}
      />
    </>
    );
  };

  const routeLoadingFallback = (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center px-4 py-12"
    >
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#13131A] px-5 py-3 text-sm text-zinc-300">
        <Loader2 className="h-4 w-4 animate-spin text-violet-400" aria-hidden="true" />
        <span>Loading view...</span>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <InteractiveCursor />
      <Suspense fallback={routeLoadingFallback}>{renderContent()}</Suspense>
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </MotionConfig>
  );
}
