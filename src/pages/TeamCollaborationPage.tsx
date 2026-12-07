import { useMemo, useState } from 'react';
import { Check, Search, UserCheck, UserPlus, X } from 'lucide-react';
import { Avatar } from '../components/Avatar.tsx';
import type {
  ComplementaryTeammate,
  ProjectDomain,
  StudentProfile,
} from '../types/index.ts';

interface TeamCollaborationPageProps {
  student: StudentProfile;
  teammates: ComplementaryTeammate[];
  initialSkillFilter: string[];
  pendingTeammateId: string | null;
  onClearInitialSkillFilter: () => void;
  onToggleInvite: (teammateId: string, currentlyInvited: boolean) => Promise<void>;
}

type DomainFilter = 'All' | ProjectDomain;

export function TeamCollaborationPage({
  student,
  teammates,
  initialSkillFilter,
  pendingTeammateId,
  onClearInitialSkillFilter,
  onToggleInvite,
}: TeamCollaborationPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [invitedOnly, setInvitedOnly] = useState(false);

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
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Team Collaboration
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Find undergraduate peers with complementary technical strengths.
            Complementarity percentages use a transparent DEMO calculation based on
            missing skills from your saved and top-ranked projects.
          </p>
        </div>

        <p className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
          {teammates.filter((t) => t.inviteStatus === 'sent').length} active requests ·{' '}
          {teammates.length} peers
        </p>
      </div>

      {/* Suggested Complementary Team Members */}
      <section aria-label="Suggested complementary team members">
        <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
          <h2 className="font-display text-lg font-semibold text-white">
            Suggested Complementary Team Members
          </h2>
          <p className="text-xs text-slate-400">
            DEMO Ranking · Prioritizes peers covering skills you do not list yet
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {topSuggested.map((peer) => {
            const isInvited = peer.inviteStatus === 'sent';
            const isBusy = pendingTeammateId === peer.id;

            return (
              <article
                key={peer.id}
                className="flex flex-col justify-between rounded-xl border border-[#1E2B45] bg-[#11192B] p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar name={peer.name} src={peer.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-white">
                          {peer.name}
                        </h3>
                        <p className="truncate text-xs text-slate-400">
                          {peer.university}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-lg font-bold tabular-nums text-indigo-300">
                        {peer.complementaryScore}%
                      </p>
                      <p className="text-[11px] text-slate-400">DEMO Fit</p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    {peer.academicYear} · {peer.department}
                  </p>

                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    {peer.bio}
                  </p>

                  <div className="mt-4 border-t border-[#1E2B45] pt-3.5">
                    <p className="text-[11px] font-semibold text-indigo-300">
                      Complementary Skills Brought
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-200">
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
                      ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                      : 'bg-blue-600 text-white hover:bg-blue-500'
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
        <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-5 space-y-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search teammates by name, skill (e.g., PyTorch, ESP32), university, or interest..."
                aria-label="Search student teammates"
                className="w-full rounded-lg border border-[#243452] bg-[#0B1221] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setInvitedOnly((prev) => !prev)}
              aria-pressed={invitedOnly}
              className={`rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                invitedOnly
                  ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                  : 'border-[#243452] bg-[#0B1221] text-slate-300 hover:text-white'
              }`}
            >
              {invitedOnly ? 'Showing Invited Only' : 'Invited Only'}
            </button>
          </div>

          {/* Active Missing-Skill Filter from Project Details */}
          {initialSkillFilter.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-500/35 bg-indigo-950/30 px-4 py-2.5 text-xs text-indigo-200">
              <span>
                Filtering peers who cover project skill gaps:{' '}
                <strong className="font-mono text-white">
                  {initialSkillFilter.join(', ')}
                </strong>
              </span>
              <button
                type="button"
                onClick={onClearInitialSkillFilter}
                className="inline-flex items-center gap-1 font-medium text-indigo-200 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Skill Filter</span>
              </button>
            </div>
          )}

          {/* Domain Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1E2B45] pt-4">
            <button
              type="button"
              onClick={() => setDomainFilter('All')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                domainFilter === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0B1221] text-slate-300 hover:bg-[#162038] hover:text-white'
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
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#0B1221] text-slate-300 hover:bg-[#162038] hover:text-white'
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Peer Directory Results */}
        {filteredTeammates.length === 0 ? (
          <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-10 text-center">
            <p className="font-display text-lg font-semibold text-white">
              No student profiles match your current search
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Clear active skill or domain filters to view all available undergraduate
              collaborators.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              Reset Teammate Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#1E2B45] rounded-xl border border-[#1E2B45] bg-[#11192B]">
            {filteredTeammates.map((peer) => {
              const isInvited = peer.inviteStatus === 'sent';
              const isBusy = pendingTeammateId === peer.id;

              return (
                <article
                  key={peer.id}
                  className="p-6 transition-colors hover:bg-[#141E33]"
                >
                  <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <Avatar name={peer.name} src={peer.avatarUrl} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <h3 className="font-display text-lg font-semibold text-white">
                            {peer.name}
                          </h3>
                          <span className="text-xs font-medium text-blue-300">
                            {peer.preferredDomain}
                          </span>
                          <span className="text-xs text-slate-500" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-slate-400">
                            {peer.university} ({peer.academicYear})
                          </span>
                        </div>

                        <p className="mt-0.5 text-xs text-slate-400">
                          {peer.department} · {peer.availability}
                        </p>

                        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
                          {peer.bio}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#1E2B45] pt-3.5 sm:grid-cols-2">
                          <div>
                            <p className="text-[11px] font-semibold text-slate-400">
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
                                        ? 'text-indigo-300 font-medium'
                                        : 'text-slate-300'
                                    }`}
                                  >
                                    {isComplementary ? (
                                      <span aria-hidden="true">+</span>
                                    ) : (
                                      <Check className="h-3 w-3 text-slate-500" aria-hidden="true" />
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
                            <p className="text-[11px] font-semibold text-slate-400">
                              Academic Interests
                            </p>
                            <p className="mt-1.5 text-xs text-slate-300">
                              {peer.interests.join(' · ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#1E2B45] pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                      <div className="text-left lg:text-right">
                        <p className="font-mono text-xl font-bold tabular-nums text-indigo-300">
                          {peer.complementaryScore}%
                        </p>
                        <p className="text-[11px] text-slate-400">
                          DEMO Complementarity
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleInvite(peer.id, isInvited)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isInvited
                            ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                            : 'bg-blue-600 text-white hover:bg-blue-500'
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
    </div>
  );
}
