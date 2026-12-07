import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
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
  StudentProfile,
} from '../types/index.ts';
import { SAAS_EASE } from '../utils/motionTokens.ts';
import { SelectableChip, SelectionCard } from './SelectionControls.tsx';

interface GuidedOnboardingProps {
  student: StudentProfile;
  onSaveProfile: (
    updated: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
  ) => Promise<void>;
  onCancel?: () => void;
}

const TOTAL_STEPS = 4;

export function GuidedOnboarding({
  student,
  onSaveProfile,
  onCancel,
}: GuidedOnboardingProps) {
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>(student.interests);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    student.difficultyPreference || 'Intermediate',
  );
  const [academicYear, setAcademicYear] = useState<AcademicYear | ''>(
    student.academicYear,
  );
  const [preferredDomain, setPreferredDomain] = useState<ProjectDomain>(
    student.preferredDomain || 'AI/ML',
  );
  const [skills, setSkills] = useState<string[]>(student.skills);
  const [goalNote, setGoalNote] = useState(student.bio);
  const [isSaving, setIsSaving] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  const toggleSkill = (item: string) => {
    setSkills((prev) =>
      prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item],
    );
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      const nextSkills = skills.length > 0 ? skills : ['Python', 'Git'];
      const nextProfs = { ...(student.skillProficiencies ?? {}) };
      for (const s of nextSkills) {
        if (!nextProfs[s]) nextProfs[s] = 'Intermediate';
      }
      await onSaveProfile({
        name: student.name,
        email: student.email,
        university: student.university || 'University',
        department: student.department || 'Computer Science',
        academicYear: academicYear || '3rd Year',
        preferredDomain,
        difficultyPreference: difficulty,
        skills: nextSkills,
        skillProficiencies: nextProfs,
        interests,
        openToCollaboration: Boolean(student.openToCollaboration),
        bio: goalNote.trim() || student.bio,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const progressPercent = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  return (
    <section
      aria-label="Guided workspace setup"
      className="saas-card mx-auto max-w-2xl p-6 sm:p-8"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-xs text-violet-400">
          Step {step + 1} of {TOTAL_STEPS}
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-zinc-400 hover:text-white"
          >
            Skip setup
          </button>
        )}
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3, ease: SAAS_EASE }}
          className="h-full rounded-full bg-violet-500"
        />
      </div>

      <div className="mt-6 min-h-[260px]">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step-0"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2, ease: SAAS_EASE }}
            >
              <h2 className="font-display text-xl font-bold text-white">
                What topics interest you most?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Select one or more focus areas—or skip if you want to explore broadly.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SUGGESTED_INTERESTS.map((item) => (
                  <SelectableChip
                    key={item}
                    label={item}
                    selected={interests.includes(item)}
                    onClick={() => toggleInterest(item)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2, ease: SAAS_EASE }}
            >
              <h2 className="font-display text-xl font-bold text-white">
                How experienced are you &amp; how much time do you have?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                We match project complexity and timeline to your experience level.
              </p>
              <div role="radiogroup" aria-label="Experience level" className="mt-5 space-y-2.5">
                {DIFFICULTY_LEVELS.map((level) => (
                  <SelectionCard
                    key={level}
                    selected={difficulty === level}
                    title={level}
                    description={
                      level === 'Beginner'
                        ? 'Focused scope · ~8 weeks · Ideal for first builds'
                        : level === 'Intermediate'
                          ? 'Full-stack or applied ML · ~10 weeks · Semester project'
                          : 'Research-grade architecture · ~12 weeks · Final capstone'
                    }
                    onSelect={() => setDifficulty(level)}
                  />
                ))}
              </div>

              <div className="mt-5">
                <label htmlFor="onboard-year" className="block text-xs font-medium text-zinc-300">
                  Academic Year (optional)
                </label>
                <select
                  id="onboard-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value as AcademicYear | '')}
                  className="saas-input mt-1.5 w-full px-3.5 py-2 text-sm"
                >
                  <option value="">Prefer not to say</option>
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2, ease: SAAS_EASE }}
            >
              <h2 className="font-display text-xl font-bold text-white">
                Which domain excites you most?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Choose your primary track. You can still browse all domains anytime.
              </p>
              <div
                role="radiogroup"
                aria-label="Preferred domain"
                className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
              >
                {PROJECT_DOMAINS.map((dom) => (
                  <SelectionCard
                    key={dom}
                    selected={preferredDomain === dom}
                    title={dom}
                    onSelect={() => setPreferredDomain(dom)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2, ease: SAAS_EASE }}
            >
              <h2 className="font-display text-xl font-bold text-white">
                Which tools or languages do you already know?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Optional: select any familiar technologies and share your goal.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SUGGESTED_SKILLS.map((skill) => (
                  <SelectableChip
                    key={skill}
                    label={skill}
                    selected={skills.includes(skill)}
                    onClick={() => toggleSkill(skill)}
                  />
                ))}
              </div>

              <div className="mt-5">
                <label htmlFor="onboard-goal" className="block text-xs font-medium text-zinc-300">
                  What do you want to achieve? (optional)
                </label>
                <input
                  id="onboard-goal"
                  type="text"
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  placeholder="e.g. Build a portfolio-ready AI capstone with a teammate"
                  className="saas-input mt-1.5 w-full px-3.5 py-2 text-sm placeholder:text-zinc-600"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || isSaving}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.2] hover:text-white disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>

        {step < TOTAL_STEPS - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98]"
          >
            <span>Continue</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={isSaving}
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>See My Matches</span>
          </button>
        )}
      </div>
    </section>
  );
}
