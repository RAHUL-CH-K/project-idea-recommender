import type { User } from '@supabase/supabase-js';
import { ACADEMIC_YEARS } from '../data/seedData.ts';
import type {
  AcademicYear,
  ActivityItem,
  ActivityType,
  DifficultyLevel,
  ProjectDomain,
  ProjectIdea,
  ProjectRecommendation,
  ResearchPaperItem,
  RoadmapMilestone,
  SkillCatalogItem,
  SkillProficiency,
  StudentProfile,
  StudentSkillEntry,
  SupabaseProfileRow,
  SupabaseProjectRow,
  SupabaseProjectSkillRow,
  SupabaseRecommendationRow,
  SupabaseResearchPaperRow,
  SupabaseSavedProjectRow,
  SupabaseSkillRow,
  SupabaseStudentSkillRow,
  SupabaseTeamMemberRow,
  SupabaseTeamRow,
  TeamInfo,
  TeamInvitationItem,
  TeamMemberInfo,
  TeammateProfile,
} from '../types/index.ts';
import { mapSupabaseUserToStudentProfile } from './authService.ts';
import { getSupabaseClient, isSupabaseConfigured, supabase } from './supabaseClient.ts';

const VALID_DOMAINS = new Set<ProjectDomain>([
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Generative AI',
  'AI Agents',
  'Natural Language Processing',
  'Computer Vision',
  'Data Science',
  'Data Analytics',
  'Web Development',
  'Full Stack Development',
  'Backend Development',
  'Frontend Development',
  'Mobile App Development',
  'Android Development',
  'Cybersecurity',
  'Cloud Computing',
  'DevOps',
  'Internet of Things',
  'Blockchain',
  'FinTech',
  'HealthTech',
  'EdTech',
  'Smart Campus',
  'Environmental Technology',
  'Robotics',
  'Automation',
  'Game Development',
  'AR/VR',
  'Social Impact Technology',
  'AI/ML',
  'IoT',
  'Mobile Development',
  'Cloud & Systems',
  'Research',
  'Education',
]);

const VALID_DIFFICULTIES = new Set<DifficultyLevel>([
  'Beginner',
  'Beginner to Intermediate',
  'Intermediate',
  'Advanced',
  'Expert',
]);

const DEFAULT_WEEKS_BY_DIFFICULTY: Record<DifficultyLevel, number> = {
  Beginner: 6,
  'Beginner to Intermediate': 8,
  Intermediate: 10,
  Advanced: 12,
  Expert: 16,
};

function normalizeDomain(raw: string): ProjectDomain {
  if (VALID_DOMAINS.has(raw as ProjectDomain)) {
    return raw as ProjectDomain;
  }
  return 'AI/ML';
}

function normalizeDifficulty(raw: string): DifficultyLevel {
  if (VALID_DIFFICULTIES.has(raw as DifficultyLevel)) {
    return raw as DifficultyLevel;
  }
  return 'Intermediate';
}

export function normalizeAcademicYearFromDb(
  raw: string | number | null | undefined,
  fallback: AcademicYear | '' = '',
): AcademicYear | '' {
  if (typeof raw === 'number') {
    if (raw === 1) return '1st Year';
    if (raw === 2) return '2nd Year';
    if (raw === 3) return '3rd Year';
    if (raw === 4) return '4th Year';
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if ((ACADEMIC_YEARS as readonly string[]).includes(trimmed)) {
      return trimmed as AcademicYear;
    }
    if (trimmed === '1') return '1st Year';
    if (trimmed === '2') return '2nd Year';
    if (trimmed === '3') return '3rd Year';
    if (trimmed === '4') return '4th Year';
  }
  return fallback;
}

function academicYearToNumeric(year: AcademicYear | ''): number | null {
  if (!year) return null;
  const idx = ACADEMIC_YEARS.indexOf(year);
  return idx >= 0 ? idx + 1 : null;
}

export function normalizeProficiencyFromDb(
  raw: string | number | null | undefined,
): SkillProficiency {
  if (typeof raw === 'number') {
    if (raw <= 1) return 'Beginner';
    if (raw >= 3) return 'Advanced';
    return 'Intermediate';
  }
  if (typeof raw === 'string') {
    const lower = raw.trim().toLowerCase();
    if (lower === 'beginner' || lower === '1') return 'Beginner';
    if (lower === 'advanced' || lower === 'expert' || lower === '3' || lower === '5') {
      return 'Advanced';
    }
  }
  return 'Intermediate';
}

function proficiencyToNumeric(proficiency: SkillProficiency): number {
  if (proficiency === 'Beginner') return 1;
  if (proficiency === 'Advanced') return 3;
  return 2;
}

function buildDefaultRoadmap(
  row: SupabaseProjectRow,
  totalWeeks: number,
): RoadmapMilestone[] {
  const projectKey = `sb-${row.id}`;
  const phaseWeeks = Math.max(2, Math.floor(totalWeeks / 4));
  const primarySkill = row.required_skills?.[0] ?? 'core stack';
  const primaryTech = row.technologies?.[0] ?? 'selected architecture';

  return [
    {
      id: `${projectKey}-p1`,
      phase: 'Phase 01',
      title: 'Requirements & Environment Setup',
      durationWeeks: phaseWeeks,
      objectives: [
        `Scope problem statement and architecture for ${row.title}`,
        `Set up ${primaryTech} development environment and repository structure`,
      ],
      deliverables: [
        'System architecture diagram and schema draft',
        'Working baseline project skeleton',
      ],
    },
    {
      id: `${projectKey}-p2`,
      phase: 'Phase 02',
      title: 'Core Pipeline & Data Integration',
      durationWeeks: phaseWeeks,
      objectives: [
        `Implement primary ${primarySkill} workflow and backend logic`,
        'Validate core data flow with unit tests',
      ],
      deliverables: [
        'Functional core module / API endpoints',
        'Sample test dataset and verification script',
      ],
    },
    {
      id: `${projectKey}-p3`,
      phase: 'Phase 03',
      title: 'Interface & End-to-End Integration',
      durationWeeks: phaseWeeks,
      objectives: [
        'Connect user-facing interface and error handling',
        'Optimize performance and edge-case behavior',
      ],
      deliverables: [
        'Integrated end-to-end prototype',
        'Usability and integration test checklist',
      ],
    },
    {
      id: `${projectKey}-p4`,
      phase: 'Phase 04',
      title: 'Evaluation & Final Presentation',
      durationWeeks: Math.max(1, totalWeeks - phaseWeeks * 3),
      objectives: [
        'Benchmark accuracy, latency, or reliability metrics',
        'Prepare academic report and demonstration',
      ],
      deliverables: [
        'Evaluation summary and documentation',
        'Final defense presentation',
      ],
    },
  ];
}

export function mapSupabaseProjectToProjectIdea(row: SupabaseProjectRow): ProjectIdea {
  const domain = normalizeDomain(row.project_domain);
  const difficulty = normalizeDifficulty(row.difficulty);
  const estimatedWeeks = DEFAULT_WEEKS_BY_DIFFICULTY[difficulty];
  const requiredSkills = Array.isArray(row.required_skills) ? row.required_skills : [];
  const technologies = Array.isArray(row.technologies) ? row.technologies : [];
  const stackHighlight =
    technologies.length > 0 ? technologies.slice(0, 3).join(', ') : domain;

  return {
    id: String(row.id),
    title: row.title,
    domain,
    difficulty,
    estimatedWeeks,
    teamSize: difficulty === 'Beginner' ? 'Team of 2' : 'Team of 2–3',
    summary: row.description,
    problemStatement: row.problem_statement,
    proposedSolution: row.proposed_solution,
    uniqueSolution: `Applies ${stackHighlight} to solve ${domain} challenges across ${requiredSkills.length} core technical competencies.`,
    requiredSkills,
    technologies,
    roadmap: buildDefaultRoadmap(row, estimatedWeeks),
    academicFit: `Recommended for ${difficulty.toLowerCase()} ${domain} semester or capstone projects.`,
  };
}

// ============================================================================
// 1. Projects & Project Skills
// ============================================================================

export async function fetchPublicProjectsFromSupabase(): Promise<ProjectIdea[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, title, project_domain, problem_statement, proposed_solution, description, difficulty, technologies, required_skills, created_at',
    )
    .order('id', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch projects from Supabase: ${error.message}`);
  }

  return ((data ?? []) as SupabaseProjectRow[]).map(mapSupabaseProjectToProjectIdea);
}

export async function fetchProjectSkillsMapFromSupabase(
  skillsCatalog: SkillCatalogItem[],
): Promise<Map<string, Map<string, 'Core' | 'Recommended'>>> {
  const result = new Map<string, Map<string, 'Core' | 'Recommended'>>();
  if (!isSupabaseConfigured || !supabase) {
    return result;
  }

  const { data, error } = await supabase
    .from('project_skills')
    .select('id, project_id, skill_id, importance');

  if (error || !data) {
    return result;
  }

  const skillNameById = new Map<number, string>(
    skillsCatalog.map((s) => [s.id, s.skillName.trim().toLowerCase()]),
  );

  for (const row of data as SupabaseProjectSkillRow[]) {
    const skillName = skillNameById.get(row.skill_id);
    if (!skillName) continue;
    const projId = String(row.project_id);
    let inner = result.get(projId);
    if (!inner) {
      inner = new Map<string, 'Core' | 'Recommended'>();
      result.set(projId, inner);
    }
    const imp = (row.importance ?? '').toLowerCase();
    const priority: 'Core' | 'Recommended' =
      imp.includes('core') || imp.includes('required') || imp.includes('high')
        ? 'Core'
        : 'Recommended';
    inner.set(skillName, priority);
  }

  return result;
}

export interface SupabaseCatalogStatus {
  connected: boolean;
  projectsCount: number;
  skillsCount: number;
  skillsAccessible: boolean;
  notes: string[];
}

export async function checkSupabaseCatalogAccess(): Promise<SupabaseCatalogStatus> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      connected: false,
      projectsCount: 0,
      skillsCount: 0,
      skillsAccessible: false,
      notes: ['Supabase environment variables are not configured.'],
    };
  }

  const notes: string[] = [];

  const [projectsRes, skillsRes] = await Promise.all([
    supabase.from('projects').select('id', { count: 'exact', head: true }),
    supabase.from('skills').select('id', { count: 'exact', head: true }),
  ]);

  if (projectsRes.error) {
    notes.push(`projects query error: ${projectsRes.error.message}`);
  }
  if (skillsRes.error) {
    notes.push(`skills query error: ${skillsRes.error.message}`);
  }

  return {
    connected: !projectsRes.error,
    projectsCount: projectsRes.count ?? 0,
    skillsCount: skillsRes.count ?? 0,
    skillsAccessible: !skillsRes.error && (skillsRes.count ?? 0) > 0,
    notes,
  };
}

// ============================================================================
// 2. Skills & Student Skills
// ============================================================================

export async function fetchSkillsCatalogFromSupabase(): Promise<SkillCatalogItem[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('skills')
    .select('id, skill_name, category')
    .order('skill_name', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch skills catalog: ${error.message}`);
  }

  return ((data ?? []) as SupabaseSkillRow[]).map((row) => ({
    id: row.id,
    skillName: row.skill_name,
    category: row.category ?? 'General',
  }));
}

export async function fetchStudentSkillsFromSupabase(
  studentId: string,
  skillsCatalog: SkillCatalogItem[],
): Promise<StudentSkillEntry[]> {
  if (!isSupabaseConfigured || !supabase || !studentId) {
    return [];
  }

  const { data, error } = await supabase
    .from('student_skills')
    .select('id, student_id, skill_id, proficiency')
    .eq('student_id', studentId);

  if (error) {
    throw new Error(`Failed to fetch student skills: ${error.message}`);
  }

  const skillById = new Map<number, SkillCatalogItem>(
    skillsCatalog.map((s) => [s.id, s]),
  );

  return ((data ?? []) as SupabaseStudentSkillRow[])
    .map((row): StudentSkillEntry | null => {
      const catalogItem = skillById.get(row.skill_id);
      if (!catalogItem) return null;
      return {
        id: row.id,
        skillId: row.skill_id,
        skillName: catalogItem.skillName,
        category: catalogItem.category,
        proficiency: normalizeProficiencyFromDb(row.proficiency),
      };
    })
    .filter((item): item is StudentSkillEntry => item !== null);
}

export async function syncStudentSkillsInSupabase(
  studentId: string,
  skillNames: string[],
  proficiencies: Record<string, SkillProficiency>,
  skillsCatalog: SkillCatalogItem[],
): Promise<void> {
  if (!isSupabaseConfigured || !studentId || skillsCatalog.length === 0) {
    return;
  }

  const client = getSupabaseClient();
  const catalogByLowerName = new Map<string, SkillCatalogItem>(
    skillsCatalog.map((s) => [s.skillName.trim().toLowerCase(), s]),
  );

  // Build desired map of catalog skill_id -> proficiency
  const desiredBySkillId = new Map<number, SkillProficiency>();
  for (const name of skillNames) {
    const match = catalogByLowerName.get(name.trim().toLowerCase());
    if (match) {
      const prof = proficiencies[name] ?? proficiencies[match.skillName] ?? 'Intermediate';
      desiredBySkillId.set(match.id, prof);
    }
  }

  const { data: existingRows, error: fetchError } = await client
    .from('student_skills')
    .select('id, student_id, skill_id, proficiency')
    .eq('student_id', studentId);

  if (fetchError) {
    throw new Error(`Unable to read existing student skills: ${fetchError.message}`);
  }

  const existing = (existingRows ?? []) as SupabaseStudentSkillRow[];
  const existingBySkillId = new Map<number, SupabaseStudentSkillRow>(
    existing.map((r) => [r.skill_id, r]),
  );

  // Delete removed skills
  const idsToDelete = existing
    .filter((r) => !desiredBySkillId.has(r.skill_id))
    .map((r) => r.id);

  if (idsToDelete.length > 0) {
    const { error: delError } = await client
      .from('student_skills')
      .delete()
      .eq('student_id', studentId)
      .in('id', idsToDelete);
    if (delError) {
      throw new Error(`Unable to remove skills: ${delError.message}`);
    }
  }

  // Update changed proficiencies
  for (const [skillId, prof] of desiredBySkillId.entries()) {
    const current = existingBySkillId.get(skillId);
    if (current) {
      const currentProf = normalizeProficiencyFromDb(current.proficiency);
      if (currentProf !== prof) {
        const { error: updErr } = await client
          .from('student_skills')
          .update({ proficiency: prof })
          .eq('id', current.id)
          .eq('student_id', studentId);

        if (updErr && updErr.code === '22P02') {
          await client
            .from('student_skills')
            .update({ proficiency: proficiencyToNumeric(prof) })
            .eq('id', current.id)
            .eq('student_id', studentId);
        } else if (updErr) {
          throw new Error(`Unable to update skill proficiency: ${updErr.message}`);
        }
      }
    }
  }

  // Insert newly added skills
  const toInsert = Array.from(desiredBySkillId.entries())
    .filter(([skillId]) => !existingBySkillId.has(skillId))
    .map(([skillId, prof]) => ({
      student_id: studentId,
      skill_id: skillId,
      proficiency: prof,
    }));

  if (toInsert.length > 0) {
    const { error: insErr } = await client.from('student_skills').insert(toInsert);
    if (insErr && insErr.code === '22P02') {
      const numericInsert = toInsert.map((row) => ({
        ...row,
        proficiency: proficiencyToNumeric(row.proficiency as SkillProficiency),
      }));
      const { error: retryErr } = await client
        .from('student_skills')
        .insert(numericInsert);
      if (retryErr) {
        throw new Error(`Unable to save skills: ${retryErr.message}`);
      }
    } else if (insErr) {
      throw new Error(`Unable to save skills: ${insErr.message}`);
    }
  }
}

// ============================================================================
// 3. Profiles
// ============================================================================

export async function fetchOrCreateStudentProfile(
  user: User,
  studentSkills: StudentSkillEntry[],
): Promise<StudentProfile> {
  const baseProfile = mapSupabaseUserToStudentProfile(user);
  if (!isSupabaseConfigured) {
    return baseProfile;
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, university, department, academic_year, bio, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load student profile: ${error.message}`);
  }

  let profileRow = data as SupabaseProfileRow | null;

  if (!profileRow) {
    const insertPayload = {
      id: user.id,
      full_name: baseProfile.name,
      university: baseProfile.university,
      department: baseProfile.department,
      academic_year: baseProfile.academicYear || null,
      bio: baseProfile.bio,
    };

    const { data: created, error: insertErr } = await client
      .from('profiles')
      .upsert(insertPayload, { onConflict: 'id' })
      .select('id, full_name, university, department, academic_year, bio, created_at')
      .single();

    if (insertErr && insertErr.code === '22P02') {
      const { data: createdNumeric, error: retryErr } = await client
        .from('profiles')
        .upsert(
          {
            ...insertPayload,
            academic_year: academicYearToNumeric(baseProfile.academicYear),
          },
          { onConflict: 'id' },
        )
        .select('id, full_name, university, department, academic_year, bio, created_at')
        .single();
      if (retryErr) {
        throw new Error(`Unable to create student profile: ${retryErr.message}`);
      }
      profileRow = createdNumeric as SupabaseProfileRow;
    } else if (insertErr) {
      throw new Error(`Unable to create student profile: ${insertErr.message}`);
    } else {
      profileRow = created as SupabaseProfileRow;
    }
  }

  // Attempt to read optional additive columns if migration 001 has been run
  interface ExtProfileRow {
    preferred_domain?: string | null;
    difficulty_preference?: string | null;
    interests?: string[] | null;
    open_to_collaboration?: boolean | null;
  }
  let extRow: ExtProfileRow | null = null;

  const { data: extData, error: extReadErr } = await client
    .from('profiles')
    .select('preferred_domain, difficulty_preference, interests, open_to_collaboration')
    .eq('id', user.id)
    .maybeSingle();

  if (!extReadErr && extData) {
    extRow = extData as ExtProfileRow;
  }

  const skillNamesFromDb = studentSkills.map((s) => s.skillName);
  const profMap: Record<string, SkillProficiency> = {};
  for (const entry of studentSkills) {
    profMap[entry.skillName] = entry.proficiency;
  }

  const mergedSkills =
    skillNamesFromDb.length > 0
      ? Array.from(
          new Set([
            ...skillNamesFromDb,
            ...baseProfile.skills.filter(
              (s) =>
                !skillNamesFromDb.some(
                  (dbSkill) => dbSkill.toLowerCase() === s.toLowerCase(),
                ),
            ),
          ]),
        )
      : baseProfile.skills;

  const resolvedDomain =
    extRow?.preferred_domain && VALID_DOMAINS.has(extRow.preferred_domain as ProjectDomain)
      ? (extRow.preferred_domain as ProjectDomain)
      : baseProfile.preferredDomain;

  const resolvedDifficulty =
    extRow?.difficulty_preference &&
    VALID_DIFFICULTIES.has(extRow.difficulty_preference as DifficultyLevel)
      ? (extRow.difficulty_preference as DifficultyLevel)
      : baseProfile.difficultyPreference;

  const resolvedInterests =
    Array.isArray(extRow?.interests) && extRow.interests.length > 0
      ? extRow.interests
      : baseProfile.interests;

  return {
    ...baseProfile,
    name: profileRow.full_name?.trim() || baseProfile.name,
    university: profileRow.university?.trim() ?? baseProfile.university,
    department: profileRow.department?.trim() ?? baseProfile.department,
    academicYear: normalizeAcademicYearFromDb(
      profileRow.academic_year,
      baseProfile.academicYear,
    ),
    preferredDomain: resolvedDomain,
    difficultyPreference: resolvedDifficulty,
    interests: resolvedInterests,
    openToCollaboration:
      typeof extRow?.open_to_collaboration === 'boolean'
        ? extRow.open_to_collaboration
        : baseProfile.openToCollaboration,
    bio: profileRow.bio?.trim() ?? baseProfile.bio,
    skills: mergedSkills,
    skillProficiencies: {
      ...baseProfile.skillProficiencies,
      ...profMap,
    },
  };
}

export async function updateStudentProfileInSupabase(
  userId: string,
  profile: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
): Promise<void> {
  const client = getSupabaseClient();
  const payload = {
    id: userId,
    full_name: profile.name,
    university: profile.university,
    department: profile.department,
    academic_year: profile.academicYear || null,
    bio: profile.bio,
  };

  const { error } = await client
    .from('profiles')
    .upsert(payload, { onConflict: 'id' });

  if (error && error.code === '22P02') {
    const { error: retryErr } = await client.from('profiles').upsert(
      {
        ...payload,
        academic_year: academicYearToNumeric(profile.academicYear),
      },
      { onConflict: 'id' },
    );
    if (retryErr) {
      throw new Error(`Unable to update profile in Supabase: ${retryErr.message}`);
    }
  } else if (error) {
    throw new Error(`Unable to update profile in Supabase: ${error.message}`);
  }

  // Optionally sync additive profile columns if the Phase 5 SQL migration has been applied.
  const { error: extErr } = await client
    .from('profiles')
    .update({
      preferred_domain: profile.preferredDomain || null,
      difficulty_preference: profile.difficultyPreference || null,
      interests: profile.interests,
      open_to_collaboration: Boolean(profile.openToCollaboration),
    })
    .eq('id', userId);

  if (extErr && extErr.code !== '42703' && extErr.code !== 'PGRST204') {
    console.warn('Optional profile preferences update skipped:', extErr.message);
  }
}

// ============================================================================
// 4. Saved Projects
// ============================================================================

export async function fetchSavedProjectIdsFromSupabase(
  studentId: string,
): Promise<string[]> {
  if (!isSupabaseConfigured || !studentId) {
    return [];
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('saved_projects')
    .select('id, student_id, project_id, saved_at')
    .eq('student_id', studentId)
    .order('saved_at', { ascending: false });

  if (error) {
    throw new Error(`Unable to load saved projects: ${error.message}`);
  }

  const seen = new Set<string>();
  const ids: string[] = [];
  for (const row of (data ?? []) as SupabaseSavedProjectRow[]) {
    const idStr = String(row.project_id);
    if (!seen.has(idStr)) {
      seen.add(idStr);
      ids.push(idStr);
    }
  }
  return ids;
}

export async function saveProjectInSupabase(
  studentId: string,
  projectId: string,
): Promise<void> {
  const numericId = Number(projectId);
  if (!Number.isFinite(numericId)) {
    throw new Error(`Invalid project id: ${projectId}`);
  }

  const client = getSupabaseClient();
  const { data: existing, error: checkErr } = await client
    .from('saved_projects')
    .select('id')
    .eq('student_id', studentId)
    .eq('project_id', numericId)
    .limit(1);

  if (checkErr) {
    throw new Error(`Unable to verify saved project: ${checkErr.message}`);
  }

  if (existing && existing.length > 0) {
    return;
  }

  const { error } = await client.from('saved_projects').insert({
    student_id: studentId,
    project_id: numericId,
  });

  if (error) {
    throw new Error(`Unable to save project: ${error.message}`);
  }
}

export async function unsaveProjectInSupabase(
  studentId: string,
  projectId: string,
): Promise<void> {
  const numericId = Number(projectId);
  if (!Number.isFinite(numericId)) {
    throw new Error(`Invalid project id: ${projectId}`);
  }

  const client = getSupabaseClient();
  const { error } = await client
    .from('saved_projects')
    .delete()
    .eq('student_id', studentId)
    .eq('project_id', numericId);

  if (error) {
    throw new Error(`Unable to remove saved project: ${error.message}`);
  }
}

// ============================================================================
// 5. Recommendations Persistence
// ============================================================================

export async function syncRecommendationsInSupabase(
  studentId: string,
  recommendations: ProjectRecommendation[],
): Promise<void> {
  if (!isSupabaseConfigured || !studentId || recommendations.length === 0) {
    return;
  }

  const client = getSupabaseClient();
  const topToPersist = recommendations.slice(0, 15);

  const { data: existingRows, error: fetchErr } = await client
    .from('recommendations')
    .select('id, student_id, project_id, match_score, explanation, created_at')
    .eq('student_id', studentId);

  if (fetchErr) {
    throw new Error(`Unable to read recommendations: ${fetchErr.message}`);
  }

  const existingByProjectId = new Map<number, SupabaseRecommendationRow>(
    ((existingRows ?? []) as SupabaseRecommendationRow[]).map((r) => [r.project_id, r]),
  );

  const toInsert: {
    student_id: string;
    project_id: number;
    match_score: number;
    explanation: string;
  }[] = [];

  for (const rec of topToPersist) {
    const projectIdNum = Number(rec.id);
    if (!Number.isFinite(projectIdNum)) continue;

    const matchedText =
      rec.matchedSkills.length > 0
        ? `Matched skills: ${rec.matchedSkills.slice(0, 4).join(', ')}`
        : 'Opportunity to build new core skills';
    const explanation = `${rec.matchScore}% match (${rec.domain} · ${rec.difficulty}). ${matchedText}.`;

    const existing = existingByProjectId.get(projectIdNum);
    if (existing) {
      if (
        existing.match_score !== rec.matchScore ||
        existing.explanation !== explanation
      ) {
        await client
          .from('recommendations')
          .update({
            match_score: rec.matchScore,
            explanation,
          })
          .eq('id', existing.id)
          .eq('student_id', studentId);
      }
    } else {
      toInsert.push({
        student_id: studentId,
        project_id: projectIdNum,
        match_score: rec.matchScore,
        explanation,
      });
    }
  }

  if (toInsert.length > 0) {
    const { error: insertErr } = await client
      .from('recommendations')
      .insert(toInsert);
    if (insertErr) {
      throw new Error(`Unable to store recommendations: ${insertErr.message}`);
    }
  }
}

// ============================================================================
// 6. Teams & Team Members
// ============================================================================

export async function fetchTeamsFromSupabase(
  projects: ProjectIdea[],
): Promise<TeamInfo[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const [teamsRes, membersRes] = await Promise.all([
    supabase
      .from('teams')
      .select('id, team_name, project_id, creator_id, description, is_open, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('team_members')
      .select('id, team_id, student_id, role, joined_at')
      .order('joined_at', { ascending: true }),
  ]);

  if (teamsRes.error) {
    throw new Error(`Unable to load teams: ${teamsRes.error.message}`);
  }
  if (membersRes.error) {
    throw new Error(`Unable to load team members: ${membersRes.error.message}`);
  }

  const projectTitleById = new Map<number, string>(
    projects.map((p) => [Number(p.id), p.title]),
  );

  const membersByTeamId = new Map<number, TeamMemberInfo[]>();
  for (const row of (membersRes.data ?? []) as SupabaseTeamMemberRow[]) {
    const entry: TeamMemberInfo = {
      id: row.id,
      teamId: row.team_id,
      studentId: row.student_id,
      role: row.role ?? 'Member',
      joinedAt: row.joined_at,
    };
    const list = membersByTeamId.get(row.team_id) ?? [];
    list.push(entry);
    membersByTeamId.set(row.team_id, list);
  }

  return ((teamsRes.data ?? []) as SupabaseTeamRow[]).map((row) => ({
    id: row.id,
    teamName: row.team_name,
    projectId: row.project_id,
    projectTitle: row.project_id ? projectTitleById.get(row.project_id) : undefined,
    creatorId: row.creator_id,
    description: row.description ?? '',
    isOpen: row.is_open,
    createdAt: row.created_at,
    members: membersByTeamId.get(row.id) ?? [],
  }));
}

export async function createTeamInSupabase(payload: {
  teamName: string;
  projectId: number | null;
  creatorId: string;
  description: string;
  isOpen: boolean;
}): Promise<number> {
  const client = getSupabaseClient();
  const { data: teamData, error: teamErr } = await client
    .from('teams')
    .insert({
      team_name: payload.teamName.trim(),
      project_id: payload.projectId,
      creator_id: payload.creatorId,
      description: payload.description.trim(),
      is_open: payload.isOpen,
    })
    .select('id')
    .single();

  if (teamErr || !teamData) {
    throw new Error(
      `Unable to create team: ${teamErr?.message ?? 'Unknown error'}`,
    );
  }

  const teamId = (teamData as { id: number }).id;

  const { error: memberErr } = await client.from('team_members').insert({
    team_id: teamId,
    student_id: payload.creatorId,
    role: 'Team Lead',
  });

  if (memberErr) {
    throw new Error(
      `Team created, but failed to add creator membership: ${memberErr.message}`,
    );
  }

  return teamId;
}

export async function joinTeamInSupabase(
  teamId: number,
  studentId: string,
  role = 'Member',
): Promise<void> {
  const client = getSupabaseClient();
  const { data: existing, error: checkErr } = await client
    .from('team_members')
    .select('id')
    .eq('team_id', teamId)
    .eq('student_id', studentId)
    .limit(1);

  if (checkErr) {
    throw new Error(`Unable to check team membership: ${checkErr.message}`);
  }
  if (existing && existing.length > 0) {
    return;
  }

  const { error } = await client.from('team_members').insert({
    team_id: teamId,
    student_id: studentId,
    role,
  });

  if (error) {
    throw new Error(`Unable to join team: ${error.message}`);
  }
}

export async function leaveTeamInSupabase(
  teamId: number,
  studentId: string,
): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('student_id', studentId);

  if (error) {
    throw new Error(`Unable to leave team: ${error.message}`);
  }
}

// ============================================================================
// 7. Research Papers
// ============================================================================

export async function fetchResearchPapersFromSupabase(): Promise<ResearchPaperItem[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('research_papers')
    .select(
      'id, title, authors, abstract, project_domain, paper_url, published_year, created_at',
    )
    .order('published_year', { ascending: false });

  if (error) {
    throw new Error(`Unable to load research papers: ${error.message}`);
  }

  return ((data ?? []) as SupabaseResearchPaperRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    authors: row.authors ?? 'Unknown authors',
    abstract: row.abstract ?? '',
    projectDomain: row.project_domain ?? 'Research',
    paperUrl: row.paper_url ?? '',
    publishedYear: row.published_year,
    createdAt: row.created_at,
  }));
}

// ============================================================================
// 8. Roadmap Progress (Additive Table: `roadmap_progress`)
// ============================================================================

function isMissingTableOrRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    (error.message?.includes('Could not find the') ?? false)
  );
}

export async function fetchRoadmapProgressFromSupabase(
  studentId: string,
): Promise<{ available: boolean; map: Record<string, string[]> }> {
  if (!isSupabaseConfigured || !studentId) {
    return { available: false, map: {} };
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('roadmap_progress')
    .select('project_id, milestone_id')
    .eq('student_id', studentId);

  if (error) {
    if (isMissingTableOrRpcError(error)) {
      return { available: false, map: {} };
    }
    throw new Error(`Unable to load roadmap progress: ${error.message}`);
  }

  const map: Record<string, string[]> = {};
  for (const row of (data ?? []) as { project_id: number; milestone_id: string }[]) {
    const pid = String(row.project_id);
    const list = map[pid] ?? [];
    if (!list.includes(row.milestone_id)) {
      list.push(row.milestone_id);
    }
    map[pid] = list;
  }

  return { available: true, map };
}

export async function toggleRoadmapProgressInSupabase(
  studentId: string,
  projectId: string,
  milestoneId: string,
  currentlyCompleted: boolean,
): Promise<boolean> {
  const numericProjectId = Number(projectId);
  if (!Number.isFinite(numericProjectId)) {
    return false;
  }

  const client = getSupabaseClient();
  if (currentlyCompleted) {
    const { error } = await client
      .from('roadmap_progress')
      .delete()
      .eq('student_id', studentId)
      .eq('project_id', numericProjectId)
      .eq('milestone_id', milestoneId);

    if (error) {
      if (isMissingTableOrRpcError(error)) return false;
      throw new Error(`Unable to update roadmap milestone: ${error.message}`);
    }
    return true;
  }

  const { error } = await client.from('roadmap_progress').insert({
    student_id: studentId,
    project_id: numericProjectId,
    milestone_id: milestoneId,
  });

  if (error) {
    if (isMissingTableOrRpcError(error)) return false;
    if (error.code === '23505') return true;
    throw new Error(`Unable to save roadmap milestone: ${error.message}`);
  }
  return true;
}

// ============================================================================
// 9. Team Invitations (Additive Table: `team_invitations`)
// ============================================================================

export async function fetchTeamInvitationsFromSupabase(
  studentId: string,
): Promise<{ available: boolean; invitations: TeamInvitationItem[] }> {
  if (!isSupabaseConfigured || !studentId) {
    return { available: false, invitations: [] };
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('team_invitations')
    .select(
      'id, sender_id, recipient_id, team_id, project_id, status, created_at, updated_at',
    )
    .or(`sender_id.eq.${studentId},recipient_id.eq.${studentId}`)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableOrRpcError(error)) {
      return { available: false, invitations: [] };
    }
    throw new Error(`Unable to load team invitations: ${error.message}`);
  }

  const invitations: TeamInvitationItem[] = (
    (data ?? []) as {
      id: number;
      sender_id: string;
      recipient_id: string;
      team_id: number | null;
      project_id: number | null;
      status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
      created_at: string;
      updated_at: string;
    }[]
  ).map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    teamId: row.team_id,
    projectId: row.project_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  return { available: true, invitations };
}

export async function sendTeamInvitationInSupabase(payload: {
  senderId: string;
  recipientId: string;
  teamId?: number | null;
  projectId?: number | null;
}): Promise<{ available: boolean }> {
  const client = getSupabaseClient();
  const { error } = await client.from('team_invitations').insert({
    sender_id: payload.senderId,
    recipient_id: payload.recipientId,
    team_id: payload.teamId ?? null,
    project_id: payload.projectId ?? null,
    status: 'pending',
  });

  if (error) {
    if (isMissingTableOrRpcError(error)) return { available: false };
    throw new Error(`Unable to send team invitation: ${error.message}`);
  }
  return { available: true };
}

export async function updateTeamInvitationStatusInSupabase(
  invitationId: number,
  status: 'accepted' | 'declined' | 'withdrawn',
): Promise<{ available: boolean }> {
  const client = getSupabaseClient();
  const { error } = await client
    .from('team_invitations')
    .update({ status })
    .eq('id', invitationId);

  if (error) {
    if (isMissingTableOrRpcError(error)) return { available: false };
    throw new Error(`Unable to update invitation status: ${error.message}`);
  }
  return { available: true };
}

// ============================================================================
// 10. Activity Logs (Additive Table: `activity_logs`)
// ============================================================================

export async function fetchActivityLogsFromSupabase(
  studentId: string,
): Promise<{ available: boolean; activity: ActivityItem[] }> {
  if (!isSupabaseConfigured || !studentId) {
    return { available: false, activity: [] };
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('activity_logs')
    .select('id, activity_type, title, detail, created_at')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    if (isMissingTableOrRpcError(error)) {
      return { available: false, activity: [] };
    }
    throw new Error(`Unable to load activity logs: ${error.message}`);
  }

  const activity: ActivityItem[] = (
    (data ?? []) as {
      id: number;
      activity_type: ActivityType;
      title: string;
      detail: string;
      created_at: string;
    }[]
  ).map((row) => ({
    id: String(row.id),
    type: row.activity_type,
    title: row.title,
    detail: row.detail,
    timestamp: row.created_at,
  }));

  return { available: true, activity };
}

export async function logActivityInSupabase(
  studentId: string,
  type: ActivityType,
  title: string,
  detail: string,
): Promise<boolean> {
  if (!isSupabaseConfigured || !studentId) return false;
  const client = getSupabaseClient();
  const { error } = await client.from('activity_logs').insert({
    student_id: studentId,
    activity_type: type,
    title,
    detail,
  });

  if (error) {
    if (isMissingTableOrRpcError(error)) return false;
    return false;
  }
  return true;
}

// ============================================================================
// 11. Opt-In Teammate Directory RPC (`get_teammate_directory`)
// ============================================================================

export async function fetchTeammateDirectoryFromSupabase(): Promise<{
  available: boolean;
  teammates: TeammateProfile[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { available: false, teammates: [] };
  }

  const { data, error } = await supabase.rpc('get_teammate_directory');
  if (error) {
    if (isMissingTableOrRpcError(error)) {
      return { available: false, teammates: [] };
    }
    return { available: false, teammates: [] };
  }

  const teammates: TeammateProfile[] = (
    (data ?? []) as {
      student_id: string;
      full_name: string | null;
      university: string | null;
      department: string | null;
      academic_year: string | null;
      preferred_domain: string | null;
      interests: string[] | null;
      skill_names: string[] | null;
    }[]
  ).map((row) => ({
    id: row.student_id,
    name: row.full_name?.trim() || 'Student Peer',
    university: row.university?.trim() || 'University',
    academicYear: normalizeAcademicYearFromDb(row.academic_year) || '3rd Year',
    department: row.department?.trim() || 'Computer Science',
    preferredDomain: normalizeDomain(row.preferred_domain ?? 'AI/ML'),
    skills: Array.isArray(row.skill_names) ? row.skill_names : [],
    interests: Array.isArray(row.interests) ? row.interests : [],
    availability: 'Open to collaboration',
    bio: `${normalizeAcademicYearFromDb(row.academic_year) || 'Undergraduate'} ${row.department?.trim() || 'CS'} student at ${row.university?.trim() || 'University'}.`,
  }));

  return { available: true, teammates };
}
