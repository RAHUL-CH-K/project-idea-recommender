import type {
  EnmaComparisonInsight,
  EnmaProgressReadinessReport,
  EnmaSkillProfileAnalysis,
} from '../../types/enma.ts';
import type {
  ProjectDomain,
  ProjectRecommendation,
  StudentProfile,
} from '../../types/index.ts';

const DOMAIN_CAREER_ANGLES: Partial<Record<ProjectDomain, string>> = {
  'AI/ML': 'Applied ML Engineer / AI Systems Builder',
  'Web Development': 'Full-Stack Product Engineer',
  Cybersecurity: 'Application & Security Engineer',
  IoT: 'Embedded & Edge Systems Engineer',
  'Data Science': 'Data & Analytics Engineer',
  'Mobile Development': 'Cross-Platform Mobile Engineer',
  'Cloud & Systems': 'Cloud Infrastructure & Backend Engineer',
  Research: 'Applied Research & Prototyping Specialist',
  Education: 'EdTech & Interactive Learning Builder',
};

export function analyzeStudentSkillProfile(
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
  recentProjectIds: string[] = [],
): { data: EnmaSkillProfileAnalysis; reasoningSummary: string } {
  const proficiencyBreakdown: Record<'Beginner' | 'Intermediate' | 'Advanced', number> = {
    Beginner: 0,
    Intermediate: 0,
    Advanced: 0,
  };

  for (const skill of student.skills) {
    const prof = student.skillProficiencies?.[skill] ?? 'Intermediate';
    proficiencyBreakdown[prof] += 1;
  }

  // Determine strongest domain by average match score across top projects in each domain
  const domainTotals = new Map<ProjectDomain, { sum: number; count: number }>();
  for (const proj of recommendations) {
    const curr = domainTotals.get(proj.domain) ?? { sum: 0, count: 0 };
    curr.sum += proj.matchScore;
    curr.count += 1;
    domainTotals.set(proj.domain, curr);
  }

  let strongestDomain: ProjectDomain | 'General' = student.preferredDomain || 'General';
  let bestAvg = -1;
  for (const [domain, stats] of domainTotals.entries()) {
    const avg = stats.sum / Math.max(1, stats.count);
    if (avg > bestAvg) {
      bestAvg = avg;
      strongestDomain = domain;
    }
  }

  // Aggregate top missing skills across top 8 recommended projects
  const gapMap = new Map<string, { skill: string; frequency: number; totalHours: number }>();
  for (const proj of recommendations.slice(0, 8)) {
    for (const gap of proj.missingSkills) {
      const key = gap.skill.trim().toLowerCase();
      const curr = gapMap.get(key) ?? {
        skill: gap.skill,
        frequency: 0,
        totalHours: 0,
      };
      curr.frequency += 1;
      curr.totalHours += gap.estimatedPrepHours;
      gapMap.set(key, curr);
    }
  }

  const topSkillGapsAcrossCatalog = Array.from(gapMap.values())
    .sort((a, b) => b.frequency - a.frequency || a.totalHours - b.totalHours)
    .slice(0, 5)
    .map((g) => ({
      skill: g.skill,
      frequency: g.frequency,
      avgPrepHours: Math.round(g.totalHours / Math.max(1, g.frequency)),
    }));

  // Context-aware adaptive boost using saved domains & recently viewed projects
  const activeDomains = new Set<ProjectDomain>();
  for (const proj of recommendations) {
    if (proj.isSaved || recentProjectIds.includes(proj.id)) {
      activeDomains.add(proj.domain);
    }
  }

  const careerAlignedProjects = [...recommendations]
    .map((proj) => {
      const inContextDomain = activeDomains.has(proj.domain);
      const isPortfolio = proj.discoveryTags.includes('portfolio_worthy');
      const adaptiveScore =
        proj.matchScore + (inContextDomain ? 6 : 0) + (isPortfolio ? 4 : 0);
      const adaptiveBoostReason = inContextDomain
        ? `Aligned with your saved/recent ${proj.domain} exploration`
        : isPortfolio
          ? 'Strong multi-stack portfolio scope'
          : `Matches ${proj.matchedSkills.length}/${proj.requiredSkills.length} required skills`;

      return {
        project: proj,
        careerAngle: DOMAIN_CAREER_ANGLES[proj.domain] ?? 'Software Engineer',
        adaptiveBoostReason,
        _sortScore: adaptiveScore,
      };
    })
    .sort((a, b) => b._sortScore - a._sortScore)
    .slice(0, 4)
    .map(({ project, careerAngle, adaptiveBoostReason }) => ({
      project,
      careerAngle,
      adaptiveBoostReason,
    }));

  const nextBestAction =
    student.skills.length === 0
      ? 'Add at least 3 technical skills in Student Profile to unlock accurate matching.'
      : topSkillGapsAcrossCatalog.length > 0
        ? `Learning ${topSkillGapsAcrossCatalog[0].skill} (~${topSkillGapsAcrossCatalog[0].avgPrepHours}h) unlocks ${topSkillGapsAcrossCatalog[0].frequency} top-matched blueprints.`
        : 'Your skills align well—open your top blueprint and start Phase 01.';

  const reasoningSummary =
    student.skills.length === 0
      ? 'Your profile currently lists 0 technical skills, so ENMA ranked projects by domain and academic year fit.'
      : `Evaluated ${student.skills.length} skills (${proficiencyBreakdown.Advanced} Advanced, ${proficiencyBreakdown.Intermediate} Intermediate, ${proficiencyBreakdown.Beginner} Beginner) across ${recommendations.length} blueprints; strongest fit is ${strongestDomain}.`;

  return {
    data: {
      totalSkills: student.skills.length,
      strongestDomain,
      proficiencyBreakdown,
      topSkillGapsAcrossCatalog,
      careerAlignedProjects,
      nextBestAction,
    },
    reasoningSummary,
  };
}

export function analyzeProgressAndReadiness(
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
): { data: EnmaProgressReadinessReport; reasoningSummary: string } {
  const focusProjects = recommendations.filter(
    (p) => p.isSaved || p.completedMilestoneIds.length > 0,
  );
  const targetList =
    focusProjects.length > 0 ? focusProjects : recommendations.slice(0, 3);

  let completedMilestonesTotal = 0;
  let totalMilestonesAcrossActive = 0;
  let predictedRemainingWeeks = 0;

  const projectReadinessItems = targetList.map((proj) => {
    const totalMilestones = Math.max(1, proj.roadmap.length);
    const completedCount = proj.completedMilestoneIds.length;
    completedMilestonesTotal += completedCount;
    totalMilestonesAcrossActive += proj.roadmap.length;

    const milestonePercent = Math.round((completedCount / totalMilestones) * 100);
    const skillReadinessPercent =
      proj.requiredSkills.length > 0
        ? Math.round((proj.matchedSkills.length / proj.requiredSkills.length) * 100)
        : 100;

    const remainingWeeks = proj.roadmap
      .filter((m) => !proj.completedMilestoneIds.includes(m.id))
      .reduce((sum, m) => sum + m.durationWeeks, 0);
    const prepWeeks = Math.ceil(proj.totalPrepHours / 15);
    const predictedWeeksToFinish = remainingWeeks + (completedCount === 0 ? prepWeeks : 0);
    predictedRemainingWeeks = Math.max(predictedRemainingWeeks, predictedWeeksToFinish);

    const coreMissing = proj.missingSkills.filter((m) => m.priority === 'Core');
    const readinessLabel:
      | 'Ready Now'
      | 'In Progress'
      | 'Prep Needed'
      | 'Completed' =
      completedCount >= proj.roadmap.length && proj.roadmap.length > 0
        ? 'Completed'
        : completedCount > 0
          ? 'In Progress'
          : coreMissing.length === 0 && student.skills.length > 0
            ? 'Ready Now'
            : 'Prep Needed';

    const nextMilestone = proj.roadmap.find(
      (m) => !proj.completedMilestoneIds.includes(m.id),
    );
    const nextAction =
      readinessLabel === 'Completed'
        ? 'Prepare live demo & defense documentation'
        : coreMissing.length > 0 && completedCount === 0
          ? `Prep ${coreMissing[0].skill} (~${coreMissing[0].estimatedPrepHours}h)`
          : nextMilestone
            ? `Complete ${nextMilestone.phase}: ${nextMilestone.title}`
            : 'Review project blueprint';

    return {
      projectId: proj.id,
      title: proj.title,
      domain: proj.domain,
      milestonePercent,
      skillReadinessPercent,
      remainingPrepHours: proj.totalPrepHours,
      predictedWeeksToFinish,
      readinessLabel,
      nextAction,
    };
  });

  const avgSkillReadiness =
    projectReadinessItems.length > 0
      ? projectReadinessItems.reduce((s, item) => s + item.skillReadinessPercent, 0) /
        projectReadinessItems.length
      : 0;
  const milestoneRatio =
    totalMilestonesAcrossActive > 0
      ? (completedMilestonesTotal / totalMilestonesAcrossActive) * 100
      : 0;

  const overallReadinessPercent = Math.round(
    focusProjects.length > 0
      ? avgSkillReadiness * 0.6 + milestoneRatio * 0.4
      : avgSkillReadiness,
  );

  const prioritizedNextActions = projectReadinessItems
    .slice(0, 3)
    .map((item) => `${item.title}: ${item.nextAction}`);

  const reasoningSummary =
    focusProjects.length > 0
      ? `Tracked ${focusProjects.length} active/saved projects (${completedMilestonesTotal}/${totalMilestonesAcrossActive} roadmap phases done) to estimate ${predictedRemainingWeeks}w remaining.`
      : `No saved or started projects yet, so ENMA evaluated readiness on your top ${targetList.length} recommended matches.`;

  return {
    data: {
      overallReadinessPercent,
      activeProjectsCount: focusProjects.length,
      completedMilestonesTotal,
      totalMilestonesAcrossActive,
      predictedRemainingWeeks,
      projectReadinessItems,
      prioritizedNextActions,
    },
    reasoningSummary,
  };
}

export function compareProjectsIntelligently(
  projects: ProjectRecommendation[],
): { data: EnmaComparisonInsight; reasoningSummary: string } {
  const compared = projects.slice(0, 3);
  if (compared.length === 0) {
    return {
      data: {
        comparedProjects: [],
        bestImmediateFitId: null,
        bestGrowthStretchId: null,
        fastestToShipId: null,
        tradeoffHighlights: ['Select at least 2 projects to compare trade-offs.'],
      },
      reasoningSummary: 'No projects were provided for comparison.',
    };
  }

  const bestImmediate = [...compared].sort(
    (a, b) => b.matchScore - a.matchScore || a.totalPrepHours - b.totalPrepHours,
  )[0];
  const bestGrowth = [...compared].sort(
    (a, b) =>
      b.missingSkills.length - a.missingSkills.length || b.matchScore - a.matchScore,
  )[0];
  const fastest = [...compared].sort(
    (a, b) => a.estimatedWeeks - b.estimatedWeeks || a.totalPrepHours - b.totalPrepHours,
  )[0];

  const tradeoffHighlights: string[] = [
    `Highest immediate fit: "${bestImmediate.title}" (${bestImmediate.matchScore}% match, ~${bestImmediate.totalPrepHours}h prep).`,
    `Fastest timeline: "${fastest.title}" (${fastest.estimatedWeeks} weeks, ${fastest.difficulty}).`,
  ];
  if (bestGrowth.id !== bestImmediate.id) {
    tradeoffHighlights.push(
      `Strongest skill expansion: "${bestGrowth.title}" introduces ${bestGrowth.missingSkills.length} new skills.`,
    );
  }

  return {
    data: {
      comparedProjects: compared,
      bestImmediateFitId: bestImmediate.id,
      bestGrowthStretchId: bestGrowth.id,
      fastestToShipId: fastest.id,
      tradeoffHighlights,
    },
    reasoningSummary: `Compared ${compared.length} projects across match score, missing-skill prep hours, and estimated build weeks.`,
  };
}
