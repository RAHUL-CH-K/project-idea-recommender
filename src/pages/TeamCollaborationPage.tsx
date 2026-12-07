import { useMemo, useState, type FormEvent } from 'react';
import { Check, Loader2, Plus, Search, UserCheck, UserPlus, Users, X } from 'lucide-react';
import { Avatar } from '../components/Avatar.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import type {
  ComplementaryTeammate,
  ProjectDomain,
  ProjectIdea,
  StudentProfile,
  TeamInfo,
  TeamInvitationItem,
} from '../types/index.ts';

interface TeamCollaborationPageProps {
  student: StudentProfile;
  teammates: ComplementaryTeammate[];
  teams?: TeamInfo[];
  invitations?: TeamInvitationItem[];
  projects?: ProjectIdea[];
  pendingTeamId?: number | null;
  pendingInvitationId?: number | null;
  isCreatingTeam?: boolean;
  onCreateTeam?: (payload: {
    teamName: string;
    projectId: number | null;
    description: string;
    isOpen: boolean;
  }) => Promise<void>;
  onJoinTeam?: (teamId: number) => Promise<void>;
  onLeaveTeam?: (teamId: number) => Promise<void>;
  onAcceptInvitation?: (invitationId: number) => Promise<void>;
  onDeclineInvitation?: (invitationId: number) => Promise<void>;
  initialSkillFilter: string[];
  pendingTeammateId: string | null;
  onClearInitialSkillFilter: () => void;
  onToggleInvite: (teammateId: string, currentlyInvited: boolean) => Promise<void>;
}

type DomainFilter = 'All' | ProjectDomain;

export function TeamCollaborationPage({
  student,
  teammates,
  teams = [],
  invitations = [],
  projects = [],
  pendingTeamId = null,
  pendingInvitationId = null,
  isCreatingTeam = false,
  onCreateTeam,
  onJoinTeam,
  onLeaveTeam,
  onAcceptInvitation,
  onDeclineInvitation,
  initialSkillFilter,
  pendingTeammateId,
  onClearInitialSkillFilter,
  onToggleInvite,
}: TeamCollaborationPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [invitedOnly, setInvitedOnly] = useState(false);
  const [confirmLeaveTeam, setConfirmLeaveTeam] = useState<TeamInfo | null>(null);

  const incomingPendingInvitations = useMemo(
    () =>
      invitations.filter(
        (inv) => inv.recipientId === student.id && inv.status === 'pending',
      ),
    [invitations, student.id],
  );

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamProjectId, setNewTeamProjectId] = useState<string>('');
  const [newTeamDescription, setNewTeamDescription] = useState('');
  const [newTeamIsOpen, setNewTeamIsOpen] = useState(true);
  const [teamError, setTeamError] = useState<string | null>(null);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    if (!onCreateTeam) return;
    if (newTeamName.trim().length < 2) {
      setTeamError('Please enter a team name (at least 2 characters).');
      return;
    }

    try {
      await onCreateTeam({
        teamName: newTeamName.trim(),
        projectId: newTeamProjectId ? Number(newTeamProjectId) : null,
        description: newTeamDescription.trim(),
        isOpen: newTeamIsOpen,
      });
      setNewTeamName('');
      setNewTeamProjectId('');
      setNewTeamDescription('');
      setShowCreateForm(false);
    } catch (err) {
      setTeamError(
        err instanceof Error ? err.message : 'Unable to create team right now.',
      );
    }
  };

  const studentSkillSet = useMemo(
    () => new Set(student.skills.map((s) => s.toLowerCase())),
    [student.skills],
  );

  const availableDomains = useMemo(() => {
    const unique = Array.from(new Set(teammates.map((t) => t.preferredDomain)));
    return unique;
  }, [teammates]);

  const topSuggested = useMemo(() => teammates.slice(0, 3), [teammates]);

  const filteredTeammates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const targetGapSet = new Set(initialSkillFilter.map((s) => s.toLowerCase()));

    return teammates.filter((peer) => {
      if (domainFilter !== 'All' && peer.preferredDomain !== domainFilter) {
        return false;
      }
      if (invitedOnly && peer.inviteStatus !== 'sent') {
        return false;
      }
      if (targetGapSet.size > 0) {
        const coversTarget = peer.skills.some((s) =>
          targetGapSet.has(s.toLowerCase()),
        );
        if (!coversTarget) return false;
      }
      if (!query) return true;

      const haystack = [
        peer.name,
        peer.university,
        peer.department,
        peer.preferredDomain,
        peer.bio,
        ...peer.skills,
        ...peer.interests,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [teammates, searchQuery, domainFilter, invitedOnly, initialSkillFilter]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setDomainFilter('All');
    setInvitedOnly(false);
    if (initialSkillFilter.length > 0) {
      onClearInitialSkillFilter();
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Team Collaboration
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Find undergraduate peers with complementary technical strengths.
            Complementarity percentages use a transparent calculation based on
            missing skills from your saved and top-ranked projects.
          </p>
        </div>

        <p className="font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap">
          {teams.length} {teams.length === 1 ? 'team' : 'teams'} ·{' '}
          {teammates.filter((t) => t.inviteStatus === 'sent').length} active requests ·{' '}
          {teammates.length} peers
        </p>
      </div>

      {/* Supabase Project Teams & Membership */}
      <section aria-label="Project teams" className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <Users className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <span>Project Teams</span>
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Create or join project teams persisted in Supabase (<code className="font-mono">teams</code> &amp;{' '}
              <code className="font-mono">team_members</code>).
            </p>
          </div>
          {onCreateTeam && (
            <button
              type="button"
              onClick={() => {
                setShowCreateForm((prev) => !prev);
                setTeamError(null);
              }}
              className="inline-flex items-center gap-1.5 self-start rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showCreateForm ? 'Cancel' : 'Create Project Team'}</span>
            </button>
          )}
        </div>

        {showCreateForm && (
          <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4 border-b border-white/[0.08] pb-6">
            {teamError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200"
              >
                {teamError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="team-name-input" className="block text-xs font-medium text-zinc-300">
                  Team Name
                </label>
                <input
                  id="team-name-input"
                  type="text"
                  required
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g., Campus AI Builders"
                  className="saas-input mt-1.5 w-full px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label htmlFor="team-project-select" className="block text-xs font-medium text-zinc-300">
                  Target Project (Optional)
                </label>
                <select
                  id="team-project-select"
                  value={newTeamProjectId}
                  onChange={(e) => setNewTeamProjectId(e.target.value)}
                  className="saas-input mt-1.5 w-full px-3.5 py-2 text-sm text-white"
                >
                  <option value="">General / Undecided Project</option>
                  {projects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.title} ({proj.domain})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="team-desc-input" className="block text-xs font-medium text-zinc-300">
                Team Goals &amp; Needed Roles
              </label>
              <textarea
                id="team-desc-input"
                rows={2}
                value={newTeamDescription}
                onChange={(e) => setNewTeamDescription(e.target.value)}
                placeholder="Describe your semester goal and which skills or roles you are looking for..."
                className="saas-input mt-1.5 w-full px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={newTeamIsOpen}
                  onChange={(e) => setNewTeamIsOpen(e.target.checked)}
                  className="rounded border-white/20 bg-[#0B0B10]"
                />
                <span>Open for other students to join</span>
              </label>
              <button
                type="submit"
                disabled={isCreatingTeam}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60"
              >
                {isCreatingTeam && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{isCreatingTeam ? 'Creating Team...' : 'Save Team'}</span>
              </button>
            </div>
          </form>
        )}

        {teams.length === 0 ? (
          <p className="mt-5 text-xs text-zinc-400">
            No teams created yet. Create a team above to link a project and track members.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {teams.map((team) => {
              const isMember = team.members.some((m) => m.studentId === student.id);
              const myMember = team.members.find((m) => m.studentId === student.id);
              const isCreator = team.creatorId === student.id;
              const isBusy = pendingTeamId === team.id;

              return (
                <article
                  key={team.id}
                  className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#0B0B10] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-white">
                        {team.teamName}
                      </h3>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                          team.isOpen
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {team.isOpen ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    {team.projectTitle && (
                      <p className="mt-1 text-xs font-medium text-violet-300">
                        Project: {team.projectTitle}
                      </p>
                    )}
                    {team.description && (
                      <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                        {team.description}
                      </p>
                    )}
                    <p className="mt-3 font-mono text-[11px] text-zinc-400">
                      {team.members.length} {team.members.length === 1 ? 'member' : 'members'}
                      {isMember && myMember ? ` · Your role: ${myMember.role}` : ''}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/[0.08] pt-3">
                    {isMember ? (
                      !isCreator && onLeaveTeam ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmLeaveTeam(team)}
                          className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-60"
                        >
                          {isBusy ? 'Updating...' : 'Leave Team'}
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-emerald-300">
                          {isCreator ? 'Team Lead (Creator)' : 'Joined'}
                        </span>
                      )
                    ) : (
                      team.isOpen &&
                      onJoinTeam && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onJoinTeam(team.id)}
                          className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60"
                        >
                          {isBusy ? 'Joining...' : 'Join Team'}
                        </button>
                      )
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Incoming Team Invitations */}
      {incomingPendingInvitations.length > 0 && (
        <section
          aria-label="Incoming collaboration invitations"
          className="rounded-xl border border-violet-500/35 bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Incoming Collaboration Invitations ({incomingPendingInvitations.length})
          </h2>
          <div className="mt-4 divide-y divide-white/[0.06]">
            {incomingPendingInvitations.map((inv) => {
              const sender = teammates.find((t) => t.id === inv.senderId);
              const isBusy = pendingInvitationId === inv.id;
              return (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {sender?.name ?? `Student ${inv.senderId.slice(0, 8)}`}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {sender ? `${sender.university} · ${sender.preferredDomain}` : 'Pending collaboration request'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onAcceptInvitation && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onAcceptInvitation(inv.id)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-emerald-400 disabled:opacity-60"
                      >
                        Accept
                      </button>
                    )}
                    {onDeclineInvitation && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDeclineInvitation(inv.id)}
                        className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-60"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Suggested Complementary Team Members */}
      <section aria-label="Suggested complementary team members">
        <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
          <h2 className="font-display text-lg font-semibold text-white">
            Suggested Complementary Team Members
          </h2>
          <p className="text-xs text-zinc-400">
            Prioritizes peers covering skills you do not list yet
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {topSuggested.map((peer) => {
            const isInvited = peer.inviteStatus === 'sent';
            const isBusy = pendingTeammateId === peer.id;

            return (
              <article
                key={peer.id}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#13131A] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar name={peer.name} src={peer.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-white">
                          {peer.name}
                        </h3>
                        <p className="truncate text-xs text-zinc-400">
                          {peer.university}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-lg font-bold tabular-nums text-violet-300">
                        {peer.complementaryScore}%
                      </p>
                      <p className="text-[11px] text-zinc-400">Skill Fit</p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-zinc-400">
                    {peer.academicYear} · {peer.department}
                  </p>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                    {peer.bio}
                  </p>

                  <div className="mt-4 border-t border-white/[0.08] pt-3.5">
                    <p className="text-[11px] font-semibold text-violet-300">
                      Complementary Skills Brought
                    </p>
                    <p className="mt-1 font-mono text-xs text-zinc-200">
                      {peer.coveredGapSkills.length > 0
                        ? peer.coveredGapSkills.join(' · ')
                        : peer.skills.slice(0, 4).join(' · ')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onToggleInvite(peer.id, isInvited)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isInvited
                      ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  {isInvited ? (
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isInvited ? 'Request Sent (Click to Withdraw)' : 'Request to Collaborate'}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Find Teammates Directory */}
      <section aria-label="Find teammates directory" className="space-y-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search teammates by name, skill (e.g., PyTorch, ESP32), university, or interest..."
                aria-label="Search student teammates"
                className="saas-input w-full py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setInvitedOnly((prev) => !prev)}
              aria-pressed={invitedOnly}
              className={`rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                invitedOnly
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/[0.1] bg-[#0B0B10] text-zinc-300 hover:text-white'
              }`}
            >
              {invitedOnly ? 'Showing Invited Only' : 'Invited Only'}
            </button>
          </div>

          {/* Active Missing-Skill Filter from Project Details */}
          {initialSkillFilter.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-violet-500/35 bg-violet-500/10 px-4 py-2.5 text-xs text-violet-200">
              <span>
                Filtering peers who cover project skill gaps:{' '}
                <strong className="font-mono text-white">
                  {initialSkillFilter.join(', ')}
                </strong>
              </span>
              <button
                type="button"
                onClick={onClearInitialSkillFilter}
                className="inline-flex items-center gap-1 font-medium text-violet-200 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Skill Filter</span>
              </button>
            </div>
          )}

          {/* Domain Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => setDomainFilter('All')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                domainFilter === 'All'
                  ? 'border border-violet-500/35 bg-violet-500/15 text-white'
                  : 'bg-[#0B0B10] text-zinc-400 hover:bg-[#191922] hover:text-white'
              }`}
            >
              All Domains
            </button>
            {availableDomains.map((domain) => (
              <button
                key={domain}
                type="button"
                onClick={() => setDomainFilter(domain)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  domainFilter === domain
                    ? 'border border-violet-500/35 bg-violet-500/15 text-white'
                    : 'bg-[#0B0B10] text-zinc-400 hover:bg-[#191922] hover:text-white'
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Peer Directory Results */}
        {filteredTeammates.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-10 text-center">
            <p className="font-display text-lg font-semibold text-white">
              No student profiles match your current search
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
              Clear active skill or domain filters to view all available undergraduate
              collaborators.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200"
            >
              Reset Teammate Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#13131A]">
            {filteredTeammates.map((peer) => {
              const isInvited = peer.inviteStatus === 'sent';
              const isBusy = pendingTeammateId === peer.id;

              return (
                <article
                  key={peer.id}
                  className="p-6 transition-colors hover:bg-[#191922]/60"
                >
                  <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <Avatar name={peer.name} src={peer.avatarUrl} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <h3 className="font-display text-lg font-semibold text-white">
                            {peer.name}
                          </h3>
                          <span className="text-xs font-medium text-violet-300">
                            {peer.preferredDomain}
                          </span>
                          <span className="text-xs text-zinc-500" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-zinc-400">
                            {peer.university} ({peer.academicYear})
                          </span>
                        </div>

                        <p className="mt-0.5 text-xs text-zinc-400">
                          {peer.department} · {peer.availability}
                        </p>

                        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-300">
                          {peer.bio}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-3.5 sm:grid-cols-2">
                          <div>
                            <p className="text-[11px] font-semibold text-zinc-400">
                              Technical Skills
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                              {peer.skills.map((skill) => {
                                const isComplementary = !studentSkillSet.has(
                                  skill.toLowerCase(),
                                );
                                return (
                                  <span
                                    key={skill}
                                    className={`inline-flex items-center gap-1 ${
                                      isComplementary
                                        ? 'font-medium text-violet-300'
                                        : 'text-zinc-300'
                                    }`}
                                  >
                                    {isComplementary ? (
                                      <span aria-hidden="true">+</span>
                                    ) : (
                                      <Check className="h-3 w-3 text-zinc-500" aria-hidden="true" />
                                    )}
                                    <span>{skill}</span>
                                    <span className="sr-only">
                                      {isComplementary
                                        ? '(complementary skill)'
                                        : '(shared skill)'}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="text-[11px] font-semibold text-zinc-400">
                              Academic Interests
                            </p>
                            <p className="mt-1.5 text-xs text-zinc-300">
                              {peer.interests.join(' · ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/[0.08] pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                      <div className="text-left lg:text-right">
                        <p className="font-mono text-xl font-bold tabular-nums text-violet-300">
                          {peer.complementaryScore}%
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Skill Complementarity
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleInvite(peer.id, isInvited)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isInvited
                            ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                            : 'bg-white text-black hover:bg-zinc-200'
                        }`}
                      >
                        {isInvited ? (
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isInvited ? 'Request Sent' : 'Request to Collaborate'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmLeaveTeam)}
        title="Leave Project Team"
        description={`Are you sure you want to leave "${confirmLeaveTeam?.teamName ?? ''}"?`}
        confirmLabel="Leave Team"
        isBusy={pendingTeamId === confirmLeaveTeam?.id}
        onCancel={() => setConfirmLeaveTeam(null)}
        onConfirm={() => {
          if (confirmLeaveTeam && onLeaveTeam) {
            const id = confirmLeaveTeam.id;
            setConfirmLeaveTeam(null);
            void onLeaveTeam(id);
          }
        }}
      />
    </div>
  );
}
