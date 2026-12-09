import { SKILL_STUDY_GUIDES } from '../data/seedData.ts';
import type {
  AcademicYear,
  ComplementaryTeammate,
  DifficultyLevel,
  DiscoveryTag,
  MissingSkillInsight,
  ProjectIdea,
  ProjectRecommendation,
  SkillProficiency,
  StudentProfile,
  TeammateProfile,
} from '../types/index.ts';

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  Beginner: 1,
  'Beginner to Intermediate': 1.5,
  Intermediate: 2,
  Advanced: 3,
  Expert: 4,
};

const SKILL_ALIASES: Record<string, string[]> = {
  'natural language processing': ['nlp'],
  nlp: ['natural language processing'],
  'machine learning': ['ml'],
  ml: ['machine learning'],
  'scikit-learn': ['sklearn'],
  sklearn: ['scikit-learn'],
  postgresql: ['postgres', 'sql'],
  postgres: ['postgresql'],
  'react.js': ['react'],
  react: ['react.js'],
  'node.js': ['nodejs'],
  nodejs: ['node.js'],
  javascript: ['js'],
  typescript: ['ts'],
};

const PROFICIENCY_MULTIPLIER: Record<SkillProficiency, number> = {
  Beginner: 0.75,
  Intermediate: 1.0,
  Advanced: 1.15,
};

const YEAR_SUITABILITY_MATRIX: Record<AcademicYear, Record<DifficultyLevel, number>> = {
  '1st Year': {
    Beginner: 10,
    'Beginner to Intermediate': 8,
    Intermediate: 4,
    Advanced: 0,
    Expert: 0,
  },
  '2nd Year': {
    Beginner: 9,
    'Beginner to Intermediate': 10,
    Intermediate: 10,
    Advanced: 2,
    Expert: 0,
  },
  '3rd Year': {
    Beginner: 5,
    'Beginner to Intermediate': 8,
    Intermediate: 10,
    Advanced: 8,
    Expert: 5,
  },
  '4th Year': {
    Beginner: 3,
    'Beginner to Intermediate': 5,
    Intermediate: 8,
    Advanced: 10,
    Expert: 10,
  },
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function buildExpandedSkillMap(student: StudentProfile): Map<string, number> {
  const map = new Map<string, number>();
  for (const rawSkill of student.skills) {
    const norm = normalizeToken(rawSkill);
    if (!norm) continue;
    const prof = student.skillProficiencies?.[rawSkill] ?? 'Intermediate';
    const mult = PROFICIENCY_MULTIPLIER[prof];
    map.set(norm, Math.max(map.get(norm) ?? 0, mult));

    const aliases = SKILL_ALIASES[norm] ?? [];
    for (const alias of aliases) {
      map.set(alias, Math.max(map.get(alias) ?? 0, mult * 0.95));
    }
  }
  return map;
}

export function isProjectSuitableForYear(
  difficulty: DifficultyLevel,
  year: AcademicYear | '',
): boolean {
  if (!year) return true;
  if (year === '1st Year') {
    return difficulty === 'Beginner' || difficulty === 'Beginner to Intermediate';
  }
  if (year === '2nd Year') {
    return (
      difficulty === 'Beginner' ||
      difficulty === 'Beginner to Intermediate' ||
      difficulty === 'Intermediate'
    );
  }
  if (year === '3rd Year') {
    return (
      difficulty === 'Beginner to Intermediate' ||
      difficulty === 'Intermediate' ||
      difficulty === 'Advanced'
    );
  }
  return true;
}

export function computeProjectRecommendation(
  project: ProjectIdea,
  student: StudentProfile,
  savedProjectIds: string[],
  completedMilestoneMap: Record<string, string[]>,
  projectSkillImportance?: Map<string, 'Core' | 'Recommended'>,
): ProjectRecommendation {
  const studentSkillMap = buildExpandedSkillMap(student);
  const studentInterestTokens = student.interests
    .flatMap((interest) => normalizeToken(interest).split(/[\s,/&]+/))
    .filter((token) => token.length > 2);

  const matchedSkills: string[] = [];
  const missingSkills: MissingSkillInsight[] = [];

  let totalSkillWeight = 0;
  let earnedSkillWeight = 0;

  project.requiredSkills.forEach((skill, idx) => {
    const normSkill = normalizeToken(skill);
    const priority: 'Core' | 'Recommended' =
      projectSkillImportance?.get(normSkill) ?? (idx < 3 ? 'Core' : 'Recommended');
    const weight = priority === 'Core' ? 1.5 : 1.0;
    totalSkillWeight += weight;

    const matchStrength = studentSkillMap.get(normSkill);
    if (matchStrength !== undefined) {
      matchedSkills.push(skill);
      earnedSkillWeight += weight * Math.min(1.0, matchStrength);
    } else {
      const guide = SKILL_STUDY_GUIDES[skill] ?? {
        studyFocus: `Core concepts, official documentation walkthrough, and a focused prototype exercise for ${skill}.`,
        estimatedPrepHours: priority === 'Core' ? 12 : 8,
      };
      missingSkills.push({
        skill,
        priority,
        studyFocus: guide.studyFocus,
        estimatedPrepHours: guide.estimatedPrepHours,
      });
    }
  });

  // 1. Skill overlap (0..40)
  const skillRatio = totalSkillWeight > 0 ? earnedSkillWeight / totalSkillWeight : 0;
  const skillOverlapScore = Math.round(Math.min(1, skillRatio) * 40);

  // 2. Interest alignment (0..20)
  const projectSearchText = [
    project.title,
    project.summary,
    project.problemStatement,
    project.proposedSolution,
    project.domain,
    ...project.requiredSkills,
    ...project.technologies,
  ]
    .join(' ')
    .toLowerCase();

  let interestAlignmentScore = 0;
  if (studentInterestTokens.length > 0) {
    const uniqueTokens = Array.from(new Set(studentInterestTokens));
    const hits = uniqueTokens.filter((token) => projectSearchText.includes(token)).length;
    const hitRatio = hits / Math.min(uniqueTokens.length, 4);
    interestAlignmentScore = Math.round(Math.min(1, hitRatio) * 20);
  }

  // 3. Domain preference (0..15)
  let domainAlignmentScore = 2;
  if (!student.preferredDomain) {
    domainAlignmentScore = 7;
  } else if (project.domain === student.preferredDomain) {
    domainAlignmentScore = 15;
  } else if (
    studentInterestTokens.some((t) => project.domain.toLowerCase().includes(t))
  ) {
    domainAlignmentScore = 8;
  }

  // 4. Difficulty suitability (0..10)
  let difficultyFitScore = 5;
  if (student.difficultyPreference) {
    const diffGap = Math.abs(
      DIFFICULTY_RANK[project.difficulty] - DIFFICULTY_RANK[student.difficultyPreference],
    );
    difficultyFitScore = diffGap === 0 ? 10 : diffGap === 1 ? 5 : 0;
  }

  // 5. Academic year suitability (0..10)
  const academicYearFitScore = student.academicYear
    ? YEAR_SUITABILITY_MATRIX[student.academicYear][project.difficulty]
    : 5;

  // 6. Technology alignment (0..5)
  const recommendedTechnologies: string[] = [];
  let matchedTechCount = 0;
  for (const tech of project.technologies) {
    if (studentSkillMap.has(normalizeToken(tech))) {
      matchedTechCount += 1;
    } else {
      recommendedTechnologies.push(tech);
    }
  }
  const technologyAlignmentScore =
    project.technologies.length > 0
      ? Math.round((matchedTechCount / project.technologies.length) * 5)
      : 0;

  const isSuitableLevel =
    !(student.difficultyPreference === 'Beginner' && project.difficulty === 'Advanced') &&
    !(student.academicYear === '1st Year' && project.difficulty === 'Advanced');

  const rawScore =
    skillOverlapScore +
    interestAlignmentScore +
    domainAlignmentScore +
    difficultyFitScore +
    academicYearFitScore +
    technologyAlignmentScore;

  const matchScore = Math.min(100, Math.max(0, rawScore));
  const totalPrepHours = missingSkills.reduce(
    (sum, item) => sum + item.estimatedPrepHours,
    0,
  );

  // Build deterministic personalized explanation
  const reasonParts: string[] = [];
  if (student.skills.length === 0) {
    reasonParts.push(
      'Add your technical skills in Student Profile to unlock skill-overlap scoring',
    );
  } else if (matchedSkills.length > 0) {
    reasonParts.push(
      `Matches ${matchedSkills.length}/${project.requiredSkills.length} required skills (${matchedSkills.slice(0, 3).join(', ')})`,
    );
  } else {
    reasonParts.push('Introduces a new technical stack to expand your current skills');
  }

  if (student.preferredDomain && project.domain === student.preferredDomain) {
    reasonParts.push(`aligns with your ${student.preferredDomain} domain focus`);
  }
  if (interestAlignmentScore >= 10) {
    reasonParts.push('connects strongly to your listed interests');
  }
  if (student.academicYear && academicYearFitScore >= 8) {
    reasonParts.push(`well-scoped for ${student.academicYear}`);
  } else if (!isSuitableLevel) {
    reasonParts.push(`challenging ${project.difficulty} tier—consider building core prerequisites first`);
  }

  const matchReason =
    reasonParts.length > 0
      ? `${reasonParts.join('; ')}.`
      : 'Evaluated against your academic year, domain, and technical preferences.';

  const coreMissingCount = missingSkills.filter((m) => m.priority === 'Core').length;
  const discoveryTags: DiscoveryTag[] = [];
  if (student.skills.length > 0 && coreMissingCount === 0 && isSuitableLevel) {
    discoveryTags.push('ready_now');
  }
  if (missingSkills.length >= 1 && missingSkills.length <= 3 && totalPrepHours <= 36) {
    discoveryTags.push('growth_stretch');
  }
  if (project.difficulty === 'Beginner') {
    discoveryTags.push('beginner_friendly');
  }
  if (
    (project.difficulty === 'Intermediate' || project.difficulty === 'Advanced') &&
    project.estimatedWeeks >= 8 &&
    project.technologies.length >= 4
  ) {
    discoveryTags.push('portfolio_worthy');
  }
  if (missingSkills.length > 0 && recommendedTechnologies.length > 0) {
    discoveryTags.push('skill_unlock');
  }

  return {
    ...project,
    matchScore,
    isDemoCalculation: false,
    isSuitableLevel,
    discoveryTags,
    matchReason,
    matchedSkills,
    missingSkills,
    recommendedTechnologies,
    totalPrepHours,
    scoreBreakdown: {
      skillOverlapScore,
      interestAlignmentScore,
      domainAlignmentScore,
      difficultyFitScore,
      academicYearFitScore,
      technologyAlignmentScore,
      formulaLabel:
        '40% Skills + 20% Interests + 15% Domain + 10% Difficulty + 10% Academic Year + 5% Tech',
    },
    isSaved: savedProjectIds.includes(project.id),
    completedMilestoneIds: completedMilestoneMap[project.id] ?? [],
  };
}

export function computeProjectRecommendations(
  projects: ProjectIdea[],
  student: StudentProfile,
  savedProjectIds: string[],
  completedMilestoneMap: Record<string, string[]>,
  projectSkillsMap?: Map<string, Map<string, 'Core' | 'Recommended'>>,
): ProjectRecommendation[] {
  return projects
    .map((project) =>
      computeProjectRecommendation(
        project,
        student,
        savedProjectIds,
        completedMilestoneMap,
        projectSkillsMap?.get(project.id),
      ),
    )
    .sort((a, b) => {
      if (a.isSuitableLevel !== b.isSuitableLevel) {
        return a.isSuitableLevel ? -1 : 1;
      }
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      return a.id.localeCompare(b.id);
    });
}

export function computeComplementaryTeammates(
  teammates: TeammateProfile[],
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
  savedProjectIds: string[],
  invitedTeammateIds: string[],
): ComplementaryTeammate[] {
  const studentSkillSet = new Set(student.skills.map(normalizeToken));
  const studentInterestSet = new Set(student.interests.map(normalizeToken));

  const targetProjects =
    savedProjectIds.length > 0
      ? recommendations.filter((p) => savedProjectIds.includes(p.id))
      : recommendations.slice(0, 3);

  const neededSkillMap = new Map<string, string>();
  targetProjects.forEach((proj) => {
    proj.missingSkills.forEach((gap) => {
      neededSkillMap.set(normalizeToken(gap.skill), gap.skill);
    });
  });

  return teammates
    .map((peer) => {
      const coveredGapSkills = peer.skills.filter((skill) => {
        const norm = normalizeToken(skill);
        return neededSkillMap.has(norm) || !studentSkillSet.has(norm);
      });

      const directProjectGapHits = peer.skills.filter((skill) =>
        neededSkillMap.has(normalizeToken(skill)),
      );

      const sharedInterests = peer.interests.filter((interest) =>
        studentInterestSet.has(normalizeToken(interest)),
      );

      const gapCoveragePoints =
        neededSkillMap.size > 0
          ? Math.min(
              55,
              Math.round(
                (directProjectGapHits.length /
                  Math.max(1, Math.min(4, neededSkillMap.size))) *
                  55,
              ),
            )
          : Math.min(45, coveredGapSkills.length * 10);

      const distinctContributionPoints = Math.min(
        20,
        peer.skills.filter((s) => !studentSkillSet.has(normalizeToken(s))).length * 5,
      );

      const domainBonus =
        student.preferredDomain && peer.preferredDomain === student.preferredDomain
          ? 15
          : 6;
      const interestBonus = Math.min(10, sharedInterests.length * 5);

      const complementaryScore = Math.min(
        98,
        Math.max(
          25,
          gapCoveragePoints + distinctContributionPoints + domainBonus + interestBonus,
        ),
      );

      return {
        ...peer,
        complementaryScore,
        isDemoCalculation: false,
        coveredGapSkills:
          directProjectGapHits.length > 0
            ? directProjectGapHits
            : coveredGapSkills.slice(0, 4),
        sharedInterests,
        inviteStatus: invitedTeammateIds.includes(peer.id)
          ? ('sent' as const)
          : ('none' as const),
      };
    })
    .sort((a, b) => b.complementaryScore - a.complementaryScore);
}
