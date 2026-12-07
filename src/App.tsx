import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { WorkspaceLayout } from './components/WorkspaceLayout.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { TeamCollaborationPage } from './pages/TeamCollaborationPage.tsx';
import { ApiError, apiClient } from './services/apiClient.ts';
import type {
  AppRoute,
  AuthSessionResponse,
  StudentProfile,
  WorkspaceSnapshot,
} from './types/index.ts';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [teamSkillFilter, setTeamSkillFilter] = useState<string[]>([]);

  const [isLaunchingDemo, setIsLaunchingDemo] = useState(false);
  const [isHydratingWorkspace, setIsHydratingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [togglingMilestoneId, setTogglingMilestoneId] = useState<string | null>(null);
  const [pendingTeammateId, setPendingTeammateId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const hydrateWorkspace = useCallback(async () => {
    setIsHydratingWorkspace(true);
    setWorkspaceError(null);
    try {
      const snapshot = await apiClient.getWorkspace();
      setWorkspace(snapshot);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setWorkspace(null);
        setRoute('auth');
        showToast('Your demo session expired. Please sign in again.', 'info');
      } else {
        setWorkspaceError(
          err instanceof Error
            ? err.message
            : 'Unable to load workspace data from the API.',
        );
      }
    } finally {
      setIsHydratingWorkspace(false);
    }
  }, [showToast]);

  const handleAuthSuccess = useCallback(
    async (session: AuthSessionResponse) => {
      await hydrateWorkspace();
      navigate('dashboard');
      showToast(session.notice, 'info');
    },
    [hydrateWorkspace, navigate, showToast],
  );

  const handleLaunchDemoFromLanding = useCallback(async () => {
    setIsLaunchingDemo(true);
    try {
      const session = await apiClient.loginDemo();
      await handleAuthSuccess(session);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to launch Demo Workspace.',
        'info',
      );
    } finally {
      setIsLaunchingDemo(false);
    }
  }, [handleAuthSuccess, showToast]);

  const handleSignOut = useCallback(async () => {
    await apiClient.logout();
    setWorkspace(null);
    setSelectedProjectId(null);
    setTeamSkillFilter([]);
    navigate('landing');
    showToast('Signed out of your workspace.', 'info');
  }, [navigate, showToast]);

  const handleSaveProfile = useCallback(
    async (updated: Omit<StudentProfile, 'id' | 'isDemoAccount'>) => {
      const snapshot = await apiClient.updateProfile(updated);
      setWorkspace(snapshot);
      showToast('Profile saved. DEMO match scores and skill gaps recalculated.');
    },
    [showToast],
  );

  const handleToggleSaveProject = useCallback(
    async (projectId: string, currentlySaved: boolean) => {
      setPendingProjectId(projectId);
      try {
        const snapshot = currentlySaved
          ? await apiClient.unsaveProject(projectId)
          : await apiClient.saveProject(projectId);
        setWorkspace(snapshot);
        showToast(
          currentlySaved
            ? 'Removed project from saved shortlist.'
            : 'Project saved to your semester shortlist.',
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not update saved state.',
          'info',
        );
      } finally {
        setPendingProjectId(null);
      }
    },
    [showToast],
  );

  const handleToggleMilestone = useCallback(
    async (projectId: string, milestoneId: string) => {
      setTogglingMilestoneId(milestoneId);
      try {
        const snapshot = await apiClient.toggleMilestone(projectId, milestoneId);
        setWorkspace(snapshot);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not update milestone status.',
          'info',
        );
      } finally {
        setTogglingMilestoneId(null);
      }
    },
    [showToast],
  );

  const handleToggleInvite = useCallback(
    async (teammateId: string, currentlyInvited: boolean) => {
      setPendingTeammateId(teammateId);
      try {
        const snapshot = currentlyInvited
          ? await apiClient.withdrawTeamInvite(teammateId)
          : await apiClient.sendTeamInvite(teammateId);
        setWorkspace(snapshot);
        showToast(
          currentlyInvited
            ? 'Collaboration request withdrawn.'
            : 'Collaboration request sent and saved.',
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not update collaboration request.',
          'info',
        );
      } finally {
        setPendingTeammateId(null);
      }
    },
    [showToast],
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      navigate('project-details');
    },
    [navigate],
  );

  const handleFindTeammatesForSkills = useCallback(
    (skills: string[]) => {
      setTeamSkillFilter(skills);
      navigate('team');
    },
    [navigate],
  );

  const selectedProject =
    workspace?.recommendations.find((p) => p.id === selectedProjectId) ??
    workspace?.recommendations[0] ??
    null;

  const breadcrumbLabel = (() => {
    switch (route) {
      case 'dashboard':
        return 'Dashboard';
      case 'recommendations':
        return 'Project Recommendations';
      case 'project-details':
        return selectedProject ? selectedProject.title : 'Project Details';
      case 'profile':
        return 'Student Profile';
      case 'team':
        return 'Team Collaboration';
      default:
        return 'Workspace';
    }
  })();

  const renderContent = () => {
    if (route === 'landing') {
      return (
        <LandingPage
          onGetStarted={(mode = 'register') => {
            setAuthInitialMode(mode);
            navigate('auth');
          }}
          onLaunchDemo={handleLaunchDemoFromLanding}
          isLaunchingDemo={isLaunchingDemo}
        />
      );
    }

    if (route === 'auth' || !workspace) {
      if (isHydratingWorkspace) {
        return (
          <div className="flex min-h-screen items-center justify-center bg-[#080D18] px-4">
            <div className="w-full max-w-md rounded-xl border border-[#1E2B45] bg-[#11192B] p-8 text-center">
              <p className="font-display text-lg font-semibold text-white">
                Preparing Academic Workspace
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Calculating DEMO project recommendations and skill gaps...
              </p>
            </div>
          </div>
        );
      }

      if (workspaceError) {
        return (
          <div className="flex min-h-screen items-center justify-center bg-[#080D18] px-4">
            <div className="w-full max-w-md rounded-xl border border-red-500/35 bg-[#11192B] p-8 text-center">
              <p className="font-display text-lg font-semibold text-white">
                Workspace Unavailable
              </p>
              <p className="mt-2 text-sm text-slate-300">{workspaceError}</p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={hydrateWorkspace}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Retry Connection
                </button>
                <button
                  type="button"
                  onClick={() => navigate('landing')}
                  className="rounded-lg border border-[#243452] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Back to Landing
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <AuthPage
          initialMode={authInitialMode}
          onBackToLanding={() => navigate('landing')}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }

    return (
      <WorkspaceLayout
        student={workspace.student}
        activeRoute={route}
        breadcrumbLabel={breadcrumbLabel}
        savedCount={workspace.savedProjectIds.length}
        onNavigate={navigate}
        onSignOut={handleSignOut}
      >
        {route === 'dashboard' && (
          <DashboardPage
            student={workspace.student}
            recommendations={workspace.recommendations}
            teammates={workspace.teammates}
            activity={workspace.activity}
            pendingProjectId={pendingProjectId}
            onOpenProject={handleOpenProject}
            onToggleSave={handleToggleSaveProject}
            onNavigate={navigate}
          />
        )}

        {route === 'recommendations' && (
          <RecommendationsPage
            recommendations={workspace.recommendations}
            pendingProjectId={pendingProjectId}
            onOpenProject={handleOpenProject}
            onToggleSave={handleToggleSaveProject}
            onNavigate={navigate}
          />
        )}

        {route === 'project-details' && selectedProject && (
          <ProjectDetailsPage
            project={selectedProject}
            isSavingProject={pendingProjectId === selectedProject.id}
            togglingMilestoneId={togglingMilestoneId}
            onBack={() => navigate('recommendations')}
            onToggleSave={handleToggleSaveProject}
            onToggleMilestone={handleToggleMilestone}
            onFindTeammatesForSkills={handleFindTeammatesForSkills}
          />
        )}

        {route === 'profile' && (
          <ProfilePage
            student={workspace.student}
            onSaveProfile={handleSaveProfile}
          />
        )}

        {route === 'team' && (
          <TeamCollaborationPage
            student={workspace.student}
            teammates={workspace.teammates}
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
