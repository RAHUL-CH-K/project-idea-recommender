import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Save, X } from 'lucide-react';
import {
  ACADEMIC_YEARS,
  DIFFICULTY_LEVELS,
  PROJECT_DOMAINS,
  SUGGESTED_INTERESTS,
  SUGGESTED_SKILLS,
} from '../data/seedData.ts';
import type {
  AcademicYear,
  DifficultyLevel,
  ProjectDomain,
  SkillCatalogItem,
  SkillProficiency,
  StudentProfile,
} from '../types/index.ts';

interface ProfilePageProps {
  student: StudentProfile;
  skillsCatalog?: SkillCatalogItem[];
  onSaveProfile: (
    updated: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
  ) => Promise<void>;
}

const PROFICIENCY_LEVELS: SkillProficiency[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function ProfilePage({
  student,
  skillsCatalog = [],
  onSaveProfile,
}: ProfilePageProps) {
  const [name, setName] = useState(student.name);
  const [email, setEmail] = useState(student.email);
  const [university, setUniversity] = useState(student.university);
  const [academicYear, setAcademicYear] = useState<AcademicYear | ''>(
    student.academicYear,
  );
  const [department, setDepartment] = useState(student.department);
  const [preferredDomain, setPreferredDomain] = useState<ProjectDomain | ''>(
    student.preferredDomain,
  );
  const [difficultyPreference, setDifficultyPreference] = useState<DifficultyLevel | ''>(
    student.difficultyPreference,
  );
  const [openToCollaboration, setOpenToCollaboration] = useState<boolean>(
    Boolean(student.openToCollaboration),
  );
  const [bio, setBio] = useState(student.bio);
  const [skills, setSkills] = useState<string[]>(student.skills);
  const [skillProficiencies, setSkillProficiencies] = useState<
    Record<string, SkillProficiency>
  >(student.skillProficiencies ?? {});
  const [interests, setInterests] = useState<string[]>(student.interests);

  const [newSkill, setNewSkill] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] =
    useState<SkillProficiency>('Intermediate');
  const [newInterest, setNewInterest] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(student.name);
    setEmail(student.email);
    setUniversity(student.university);
    setAcademicYear(student.academicYear);
    setDepartment(student.department);
    setPreferredDomain(student.preferredDomain);
    setDifficultyPreference(student.difficultyPreference);
    setOpenToCollaboration(Boolean(student.openToCollaboration));
    setBio(student.bio);
    setSkills(student.skills);
    setSkillProficiencies(student.skillProficiencies ?? {});
    setInterests(student.interests);
  }, [student]);

  const addSkill = (raw: string, proficiency: SkillProficiency = newSkillProficiency) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const exists = skills.some((s) => s.toLowerCase() === cleaned.toLowerCase());
    if (!exists && skills.length < 25) {
      setSkills((prev) => [...prev, cleaned]);
      setSkillProficiencies((prev) => ({ ...prev, [cleaned]: proficiency }));
    }
    setNewSkill('');
  };

  const updateSkillProficiency = (target: string, proficiency: SkillProficiency) => {
    setSkillProficiencies((prev) => ({ ...prev, [target]: proficiency }));
  };

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
    setSkillProficiencies((prev) => {
      const next = { ...prev };
      delete next[target];
      return next;
    });
  };

  const addInterest = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const exists = interests.some((i) => i.toLowerCase() === cleaned.toLowerCase());
    if (!exists && interests.length < 15) {
      setInterests((prev) => [...prev, cleaned]);
    }
    setNewInterest('');
  };

  const removeInterest = (target: string) => {
    setInterests((prev) => prev.filter((i) => i !== target));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (name.trim().length < 2) {
      setValidationError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setValidationError('Please enter a valid student email address.');
      return;
    }
    if (university.trim().length < 2) {
      setValidationError('Please enter your university or institution name.');
      return;
    }
    if (department.trim().length < 2) {
      setValidationError('Please enter your academic department.');
      return;
    }

    setIsSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        email: email.trim(),
        university: university.trim(),
        academicYear,
        department: department.trim(),
        preferredDomain,
        difficultyPreference,
        openToCollaboration,
        skills,
        skillProficiencies,
        interests,
        bio: bio.trim(),
      });
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to save profile changes.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const catalogSkillNames = useMemo(
    () =>
      skillsCatalog.length > 0
        ? skillsCatalog.map((s) => s.skillName)
        : SUGGESTED_SKILLS,
    [skillsCatalog],
  );

  const availableSuggestedSkills = useMemo(() => {
    const q = newSkill.trim().toLowerCase();
    return catalogSkillNames.filter((s) => {
      if (skills.some((curr) => curr.toLowerCase() === s.toLowerCase())) {
        return false;
      }
      if (q && !s.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [catalogSkillNames, skills, newSkill]);
  const availableSuggestedInterests = SUGGESTED_INTERESTS.filter(
    (item) => !interests.some((curr) => curr.toLowerCase() === item.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E2B45] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Student Profile
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Configure your academic background, technical skills, and preferred domain.
            Saving updates Supabase and immediately recalculates all personalized
            project match scores.
          </p>
        </div>
        <p className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
          {skills.length} skills · {interests.length} interests
        </p>
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200"
        >
          {validationError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Section 1: Identity & Academic Context */}
        <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-7">
          <h2 className="font-display text-lg font-semibold text-white">
            01. Academic Identity
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Used across your workspace dashboard and shared with teammates when sending invites.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-300">
                University Email
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-university"
                className="block text-xs font-medium text-slate-300"
              >
                University
              </label>
              <input
                id="profile-university"
                type="text"
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-year"
                  className="block text-xs font-medium text-slate-300"
                >
                  Academic Year
                </label>
                <select
                  id="profile-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value as AcademicYear | '')}
                  className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select academic year</option>
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-department"
                  className="block text-xs font-medium text-slate-300"
                >
                  Department
                </label>
                <input
                  id="profile-department"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-300">
                Short Bio &amp; Capstone Goals
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your coursework focus, target semester timeline, or project goals..."
                className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Project Scope Preferences */}
        <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-7">
          <h2 className="font-display text-lg font-semibold text-white">
            02. Project Domain &amp; Difficulty Preference
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Weighted inside the recommendation engine (15% domain fit, 10% difficulty fit, 10% academic year fit).
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label
                htmlFor="profile-domain"
                className="block text-xs font-medium text-slate-300"
              >
                Preferred Project Domain
              </label>
              <select
                id="profile-domain"
                value={preferredDomain}
                onChange={(e) => setPreferredDomain(e.target.value as ProjectDomain | '')}
                className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select preferred domain</option>
                {PROJECT_DOMAINS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300">
                Difficulty Preference
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-lg border border-[#243452] bg-[#0B1221] p-1">
                {DIFFICULTY_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficultyPreference(level)}
                    className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      difficultyPreference === level
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-[#162038] hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Technical Skills & Interests */}
        <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-7">
          <h2 className="font-display text-lg font-semibold text-white">
            03. Technical Skills &amp; Academic Interests
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Skills account for 40% of each project&apos;s match score and drive Skill Gap Analysis.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Technical Skills Editor */}
            <div>
              <label
                htmlFor="skill-input"
                className="block text-xs font-medium text-slate-300"
              >
                Technical Skills ({skills.length})
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  id="skill-input"
                  type="text"
                  list="supabase-skills-list"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(newSkill, newSkillProficiency);
                    }
                  }}
                  placeholder={
                    skillsCatalog.length > 0
                      ? `Search ${skillsCatalog.length} Supabase skills or type...`
                      : 'Add a skill (e.g., PyTorch, Docker, ESP32)'
                  }
                  className="min-w-[180px] flex-1 rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <datalist id="supabase-skills-list">
                  {catalogSkillNames.map((skillName) => (
                    <option key={skillName} value={skillName} />
                  ))}
                </datalist>
                <select
                  aria-label="New skill proficiency"
                  value={newSkillProficiency}
                  onChange={(e) =>
                    setNewSkillProficiency(e.target.value as SkillProficiency)
                  }
                  className="rounded-lg border border-[#243452] bg-[#0B1221] px-2.5 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  {PROFICIENCY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => addSkill(newSkill, newSkillProficiency)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3E61] bg-[#162038] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1E2B4A] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {skills.map((skill) => {
                  const prof = skillProficiencies[skill] ?? 'Intermediate';
                  return (
                    <div
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/35 bg-blue-600/15 px-2.5 py-1 text-xs font-medium text-blue-200"
                    >
                      <span>{skill}</span>
                      <select
                        aria-label={`${skill} proficiency`}
                        value={prof}
                        onChange={(e) =>
                          updateSkillProficiency(
                            skill,
                            e.target.value as SkillProficiency,
                          )
                        }
                        className="rounded bg-[#0B1221]/80 px-1.5 py-0.5 text-[11px] text-slate-200 focus:outline-none"
                      >
                        {PROFICIENCY_LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove skill ${skill}`}
                        className="rounded p-0.5 text-blue-200 transition-colors hover:bg-red-950/50 hover:text-red-200"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
                {skills.length === 0 && (
                  <p className="text-xs text-slate-400">
                    No skills selected yet. Pick from suggestions below or type your own.
                  </p>
                )}
              </div>

              {availableSuggestedSkills.length > 0 && (
                <div className="mt-5 border-t border-[#1E2B45] pt-4">
                  <p className="text-xs text-slate-400">
                    {skillsCatalog.length > 0
                      ? `Quick-add from Supabase skills (${skillsCatalog.length} available):`
                      : 'Quick-add common academic skills:'}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {availableSuggestedSkills.slice(0, 14).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => addSkill(suggestion, newSkillProficiency)}
                        className="rounded-md border border-[#1E2B45] bg-[#0B1221] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-blue-500/40 hover:text-white"
                      >
                        + {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Interests Editor */}
            <div>
              <label
                htmlFor="interest-input"
                className="block text-xs font-medium text-slate-300"
              >
                Interests &amp; Problem Areas ({interests.length})
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="interest-input"
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addInterest(newInterest);
                    }
                  }}
                  placeholder="Add an interest (e.g., Healthcare AI)"
                  className="flex-1 rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addInterest(newInterest)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3E61] bg-[#162038] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1E2B4A] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => removeInterest(interest)}
                    aria-label={`Remove interest ${interest}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/35 bg-indigo-600/15 px-2.5 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:border-red-400/50 hover:bg-red-950/40 hover:text-red-200"
                  >
                    <span>{interest}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>

              {availableSuggestedInterests.length > 0 && (
                <div className="mt-5 border-t border-[#1E2B45] pt-4">
                  <p className="text-xs text-slate-400">Quick-add focus areas:</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {availableSuggestedInterests.slice(0, 8).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => addInterest(suggestion)}
                        className="rounded-md border border-[#1E2B45] bg-[#0B1221] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-indigo-500/40 hover:text-white"
                      >
                        + {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-7">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={openToCollaboration}
              onChange={(e) => setOpenToCollaboration(e.target.checked)}
              className="mt-1 rounded border-[#243452] bg-[#0B1221]"
            />
            <div>
              <span className="block text-sm font-semibold text-white">
                Open to team collaboration
              </span>
              <span className="mt-0.5 block text-xs text-slate-400">
                Allow verified classmates to discover your non-sensitive academic focus and
                skill names in the Team Collaboration directory.
              </span>
            </div>
          </label>
        </section>

        <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-[#1E2B45] pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-400">
            Changes save to your Supabase account and recalculate project scores immediately.
          </p>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{isSaving ? 'Saving & Recalculating...' : 'Save Student Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
