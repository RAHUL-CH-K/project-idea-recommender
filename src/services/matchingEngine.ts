import { SKILL_STUDY_GUIDES } from '../data/seedData.ts';
import type {
  ComplementaryTeammate,
  DifficultyLevel,
  MissingSkillInsight,
  ProjectIdea,
  ProjectRecommendation,
  StudentProfile,
  TeammateProfile,
} from '../types/index.ts';

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

export function computeProjectRecommendation(
  project: ProjectIdea,
  student: StudentProfile,
  savedProjectIds: string[],
  completedMilestoneMap: Record<string, string[]>,
): ProjectRecommendation {
  const studentSkillSet = new Set(student.skills.map(normalizeToken));
  const studentInterestTokens = student.interests.map(normalizeToken);

  const matchedSkills: string[] = [];
  const missingSkills: MissingSkillInsight[] = [];

  project.requiredSkills.forEach((skill, idx) => {
    if (studentSkillSet.has(normalizeToken(skill))) {
      matchedSkills.push(skill);
    } else {
      const guide = SKILL_STUDY_GUIDES[skill] ?? {
        studyFocus: `Core concepts, official documentation walkthrough, and a small prototype exercise for ${skill}.`,
        estimatedPrepHours: 10,
      };
      missingSkills.push({
        skill,
        priority: idx < 3 ? 'Core' : 'Recommended',
        studyFocus: guide.studyFocus,
        estimatedPrepHours: guide.estimatedPrepHours,
      });
    }
  });

  // 1. Skill overlap component (0..55)
  const skillRatio =
    project.requiredSkills.length > 0
      ? matchedSkills.length / project.requiredSkills.length
      : 0;
  const skillOverlapScore = Math.round(skillRatio * 55);

  // 2. Domain & interest alignment component (0..25)
  let domainAlignmentScore = 8;
  if (project.domain === student.preferredDomain) {
    domainAlignmentScore = 25;
  } else {
    const projectText = `${project.title} ${project.summary} ${project.domain}`.toLowerCase();
    const interestMatches = studentInterestTokens.filter((interest) =>
      interest.split(/\s+/).some((word) => word.length > 4 && projectText.includes(word)),
    ).length;
    domainAlignmentScore = Math.min(20, 8 + interestMatches * 5);
  }

  // 3. Difficulty fit component (0..20)
  const diffGap = Math.abs(
    DIFFICULTY_RANK[project.difficulty] - DIFFICULTY_RANK[student.difficultyPreference],
  );
  const difficultyFitScore = diffGap === 0 ? 20 : diffGap === 1 ? 12 : 5;

  const matchScore = Math.min(
    99,
    Math.max(18, skillOverlapScore + domainAlignmentScore + difficultyFitScore),
  );

  return {
    ...project,
    matchScore,
    isDemoCalculation: true,
    matchedSkills,
    missingSkills,
    scoreBreakdown: {
      skillOverlapScore,
      domainAlignmentScore,
      difficultyFitScore,
      formulaLabel: 'DEMO Formula: 55% Skill Overlap + 25% Domain Fit + 20% Difficulty Fit',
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
): ProjectRecommendation[] {
  return projects
    .map((project) =>
      computeProjectRecommendation(
        project,
        student,
        savedProjectIds,
        completedMilestoneMap,
      ),
    )
    .sort((a, b) => b.matchScore - a.matchScore);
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

  // Target missing skills from saved projects, or fallback to top 3 recommended projects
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
          ? Math.min(55, Math.round((directProjectGapHits.length / Math.max(1, Math.min(4, neededSkillMap.size))) * 55))
          : Math.min(45, coveredGapSkills.length * 10);

      const distinctContributionPoints = Math.min(
        20,
        peer.skills.filter((s) => !studentSkillSet.has(normalizeToken(s))).length * 5,
      );

      const domainBonus = peer.preferredDomain === student.preferredDomain ? 15 : 6;
      const interestBonus = Math.min(10, sharedInterests.length * 5);

      const complementaryScore = Math.min(
        98,
        Math.max(25, gapCoveragePoints + distinctContributionPoints + domainBonus + interestBonus),
      );

      return {
        ...peer,
        complementaryScore,
        isDemoCalculation: true as const,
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
