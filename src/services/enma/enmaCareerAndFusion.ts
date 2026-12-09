import type { ProjectRecommendation, StudentProfile } from '../../types/index.ts';

export interface JobDescriptionMatchResult {
  extractedSkills: string[];
  matchedUserSkills: string[];
  missingCompetencies: string[];
  recommendedProjects: {
    project: ProjectRecommendation;
    jdOverlapCount: number;
    matchedTerms: string[];
  }[];
  internshipReadinessNote: string;
}

export interface ProjectFusionProposal {
  projectA: ProjectRecommendation;
  projectB: ProjectRecommendation;
  sharedTechnologies: string[];
  unifiedTitle: string;
  unifiedObjective: string;
  proposedArchitecture: string;
  integrationRisks: string[];
  complexityLabel: 'Moderate' | 'High';
  recommendedMilestones: string[];
}

export function matchJobDescriptionToProjects(
  jobDescription: string,
  student: StudentProfile,
  recommendations: ProjectRecommendation[],
): JobDescriptionMatchResult {
  const cleaned = jobDescription.trim();
  const jdLower = cleaned.toLowerCase();

  // Extract known catalog skills/technologies that appear in the pasted JD
  const catalogTerms = new Map<string, string>();
  for (const proj of recommendations) {
    for (const term of [...proj.requiredSkills, ...proj.technologies]) {
      const norm = term.trim().toLowerCase();
      if (norm.length >= 2 && !catalogTerms.has(norm)) {
        catalogTerms.set(norm, term.trim());
      }
    }
  }

  const extractedSkills: string[] = [];
  for (const [norm, label] of catalogTerms.entries()) {
    const escaped = norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(jdLower)) {
      extractedSkills.push(label);
    }
  }

  const userSkillSet = new Set(student.skills.map((s) => s.trim().toLowerCase()));
  const matchedUserSkills = extractedSkills.filter((s) =>
    userSkillSet.has(s.toLowerCase()),
  );
  const missingCompetencies = extractedSkills.filter(
    (s) => !userSkillSet.has(s.toLowerCase()),
  );

  const recommendedProjects = recommendations
    .map((project) => {
      const projectTerms = [...project.requiredSkills, ...project.technologies];
      const matchedTerms = extractedSkills.filter((jdSkill) =>
        projectTerms.some(
          (pt) => pt.trim().toLowerCase() === jdSkill.trim().toLowerCase(),
        ),
      );
      return {
        project,
        jdOverlapCount: matchedTerms.length,
        matchedTerms,
      };
    })
    .filter((item) => item.jdOverlapCount > 0)
    .sort(
      (a, b) =>
        b.jdOverlapCount - a.jdOverlapCount ||
        b.project.matchScore - a.project.matchScore,
    )
    .slice(0, 4);

  const coverageRatio =
    extractedSkills.length > 0
      ? Math.round((matchedUserSkills.length / extractedSkills.length) * 100)
      : 0;

  const internshipReadinessNote =
    extractedSkills.length === 0
      ? 'No recognized catalog technologies matched the pasted text. Try including specific frameworks, languages, or tools.'
      : `Your profile currently covers ${matchedUserSkills.length} of ${extractedSkills.length} recognized JD skills (${coverageRatio}%). Building one of the matched projects below closes ${missingCompetencies.length > 0 ? 'remaining stack gaps' : 'your portfolio proof'}.`;

  return {
    extractedSkills,
    matchedUserSkills,
    missingCompetencies,
    recommendedProjects,
    internshipReadinessNote,
  };
}

export function generateVerifiedResumeSummary(
  project: ProjectRecommendation,
): string {
  const completedCount = project.completedMilestoneIds.length;
  const totalCount = project.roadmap.length;
  const statusPhrase =
    completedCount >= totalCount && totalCount > 0
      ? 'Completed full 4-phase implementation'
      : completedCount > 0
        ? `Completed ${completedCount}/${totalCount} planned development phases`
        : 'Designed architecture and phased implementation plan';

  return [
    `${project.title} (${project.domain})`,
    `• ${statusPhrase}: ${project.summary}`,
    `• Architecture & Stack: ${project.technologies.join(', ')}.`,
    `• Key Engineering Focus: ${project.uniqueSolution}`,
  ].join('\n');
}

export function generateProjectFusion(
  projectA: ProjectRecommendation,
  projectB: ProjectRecommendation,
): ProjectFusionProposal {
  const techB = new Set(projectB.technologies.map((t) => t.trim().toLowerCase()));
  const sharedTechnologies = projectA.technologies.filter((t) =>
    techB.has(t.trim().toLowerCase()),
  );

  const unifiedTitle = `${projectA.title.split(':')[0].trim()} × ${projectB.domain} Integration`;
  const unifiedObjective = `Combine "${projectA.title}" (${projectA.domain}) with "${projectB.title}" (${projectB.domain}) to deliver an end-to-end system sharing ${sharedTechnologies.length > 0 ? sharedTechnologies.join(', ') : 'a unified API and data layer'}.`;
  const proposedArchitecture = `Unified ${projectA.domain} + ${projectB.domain} pipeline: ${projectA.proposedSolution} Extended with ${projectB.proposedSolution}`;

  const integrationRisks: string[] = [
    `Cross-domain data contract mismatch between ${projectA.domain} and ${projectB.domain} modules.`,
    `Combined timeline exceeds single-project scope (${Math.max(projectA.estimatedWeeks, projectB.estimatedWeeks) + 2} weeks recommended).`,
    ...(sharedTechnologies.length === 0
      ? ['No overlapping technologies detected—introduce a clean REST/JSON boundary between modules.']
      : []),
  ];

  const complexityLabel: 'Moderate' | 'High' =
    projectA.difficulty === 'Advanced' || projectB.difficulty === 'Advanced'
      ? 'High'
      : 'Moderate';

  const recommendedMilestones = [
    `Phase 01: Define shared API & data schema bridging ${projectA.domain} and ${projectB.domain}.`,
    `Phase 02: Implement core ${projectA.title} pipeline.`,
    `Phase 03: Integrate ${projectB.title} capabilities over the shared interface.`,
    'Phase 04: End-to-end integration testing, scope verification, and live demo.',
  ];

  return {
    projectA,
    projectB,
    sharedTechnologies,
    unifiedTitle,
    unifiedObjective,
    proposedArchitecture,
    integrationRisks,
    complexityLabel,
    recommendedMilestones,
  };
}
