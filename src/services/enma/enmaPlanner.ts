import { postAiEndpoint } from '../aiService.ts';
import type { EnmaDeepProjectPlan } from '../../types/enma.ts';
import type { ProjectRecommendation, StudentProfile } from '../../types/index.ts';

export function buildDeterministicProjectPlan(
  project: ProjectRecommendation,
  student: StudentProfile,
): { data: EnmaDeepProjectPlan; reasoningSummary: string } {
  const orderedMissing = [...project.missingSkills].sort((a, b) =>
    a.priority === b.priority ? 0 : a.priority === 'Core' ? -1 : 1,
  );
  const coreMissing = orderedMissing.filter((m) => m.priority === 'Core');

  const feasibilityRating: 'High' | 'Moderate' | 'Stretch' =
    coreMissing.length === 0 && project.isSuitableLevel
      ? 'High'
      : coreMissing.length <= 2 && project.totalPrepHours <= 36
        ? 'Moderate'
        : 'Stretch';

  const prepWeeks = Math.ceil(project.totalPrepHours / 15);
  const estimatedTotalWeeks = project.estimatedWeeks + prepWeeks;

  const techReasoning = project.technologies.slice(0, 6).map((tech) => {
    const known = student.skills.some(
      (s) => s.trim().toLowerCase() === tech.trim().toLowerCase(),
    );
    return {
      technology: tech,
      role: project.requiredSkills.includes(tech) ? 'Core Stack' : 'Supporting Tooling',
      rationale: known
        ? `Already in your skill profile—reduces ramp-up time during ${project.roadmap[0]?.phase ?? 'Phase 01'}.`
        : `Required by the blueprint architecture; plan focused prototype practice before integration.`,
    };
  });

  const technicalRisks: EnmaDeepProjectPlan['technicalRisks'] = [
    ...(coreMissing.length > 0
      ? [
          {
            risk: `Missing ${coreMissing.length} Core prerequisite${coreMissing.length > 1 ? 's' : ''} (${coreMissing.map((c) => c.skill).join(', ')})`,
            severity: (coreMissing.length >= 2 ? 'High' : 'Medium') as 'High' | 'Medium',
            mitigation:
              'Complete a focused 1–2 day warm-up prototype for each core skill or pair with a teammate covering those gaps.',
          },
        ]
      : []),
    {
      risk: `Scope expansion beyond ${project.estimatedWeeks}-week semester timeline`,
      severity: 'Medium',
      mitigation:
        'Ship Phase 01–03 MVP deliverables first and gate extra features behind milestone completion.',
    },
    {
      risk: 'End-to-end integration & verification delays',
      severity: 'Low',
      mitigation:
        'Add automated unit/API checks alongside each phase deliverable instead of deferring testing to the final week.',
    },
  ];

  const learningPath = orderedMissing.map((gap, index) => ({
    step: index + 1,
    topic: gap.skill,
    focus: gap.studyFocus,
    estimatedHours: gap.estimatedPrepHours,
  }));

  const mvpScope = project.roadmap
    .slice(0, 2)
    .flatMap((phase) => phase.deliverables.slice(0, 2));
  const stretchGoals = project.roadmap
    .slice(2)
    .flatMap((phase) => phase.deliverables.slice(0, 2));

  const data: EnmaDeepProjectPlan = {
    projectId: project.id,
    projectTitle: project.title,
    requirementInterpretation: {
      coreGoal: project.summary,
      functionalRequirements: project.roadmap.flatMap((p) => p.objectives.slice(0, 1)),
      constraints: [
        `Target difficulty: ${project.difficulty}`,
        `Estimated build window: ${project.estimatedWeeks} weeks (${project.teamSize})`,
      ],
    },
    feasibilityAssessment: {
      rating: feasibilityRating,
      summary:
        feasibilityRating === 'High'
          ? `Strong alignment with your current ${student.skills.length} skills and ${project.difficulty} scope.`
          : feasibilityRating === 'Moderate'
            ? `Achievable within ${estimatedTotalWeeks} weeks with ~${project.totalPrepHours}h of targeted prerequisite prep.`
            : `Ambitious stretch—consider narrowing to MVP deliverables or collaborating with teammates.`,
      estimatedTotalWeeks,
    },
    scopeOptimization: {
      mvpScope: mvpScope.length > 0 ? mvpScope : ['Core working prototype & documentation'],
      stretchGoals:
        stretchGoals.length > 0 ? stretchGoals : ['Extended evaluation & deployment'],
    },
    architecturePlan: {
      overview: project.proposedSolution,
      components: project.technologies.slice(0, 5),
      dataFlow: project.uniqueSolution,
    },
    technologyReasoning: techReasoning,
    dependencyAnalysis: {
      corePrerequisites: project.requiredSkills.slice(0, 4),
      externalDependencies: project.recommendedTechnologies.slice(0, 4),
      criticalPathNote:
        coreMissing.length > 0
          ? `Unblock ${coreMissing[0].skill} first before starting ${project.roadmap[1]?.phase ?? 'Phase 02'}.`
          : 'No missing core prerequisites—you can begin Phase 01 immediately.',
    },
    technicalRisks,
    learningPath,
    roadmapMilestones: project.roadmap.map((m) => ({
      phase: m.phase,
      title: m.title,
      durationWeeks: m.durationWeeks,
      keyDeliverable: m.deliverables[0] ?? m.objectives[0] ?? m.title,
    })),
  };

  return {
    data,
    reasoningSummary: `Evaluated "${project.title}" against your ${student.skills.length} profile skills: ${feasibilityRating} feasibility (~${estimatedTotalWeeks}w total including ${project.totalPrepHours}h prep).`,
  };
}

export async function buildHybridGeminiProjectPlan(
  project: ProjectRecommendation,
  student: StudentProfile,
  signal?: AbortSignal,
): Promise<{ data: EnmaDeepProjectPlan; reasoningSummary: string }> {
  const parsed = await postAiEndpoint<{
    plan?: Partial<EnmaDeepProjectPlan>;
    modelUsed?: string;
    reasoningSummary?: string;
  }>(
    '/ai/enma-plan',
    {
      project: {
        id: project.id,
        title: project.title,
        domain: project.domain,
        difficulty: project.difficulty,
        estimatedWeeks: project.estimatedWeeks,
        teamSize: project.teamSize,
        problemStatement: project.problemStatement,
        proposedSolution: project.proposedSolution,
        uniqueSolution: project.uniqueSolution,
        requiredSkills: project.requiredSkills,
        technologies: project.technologies,
        missingSkills: project.missingSkills,
        roadmap: project.roadmap.map((r) => ({
          phase: r.phase,
          title: r.title,
          durationWeeks: r.durationWeeks,
          deliverables: r.deliverables,
        })),
      },
      student: {
        academicYear: student.academicYear,
        department: student.department,
        preferredDomain: student.preferredDomain,
        difficultyPreference: student.difficultyPreference,
        skills: student.skills,
        interests: student.interests,
      },
    },
    { signal },
  );

  const baseline = buildDeterministicProjectPlan(project, student).data;
  const geminiPlan = (parsed?.plan ?? {}) as Partial<EnmaDeepProjectPlan>;
  const merged: EnmaDeepProjectPlan = {
    ...baseline,
    ...geminiPlan,
    projectId: project.id,
    projectTitle: project.title,
    modelUsed: typeof parsed?.modelUsed === 'string' ? parsed.modelUsed : undefined,
  };

  const summary =
    typeof parsed?.reasoningSummary === 'string' && parsed.reasoningSummary.trim()
      ? parsed.reasoningSummary.trim()
      : `Generated a structured Gemini architectural and risk plan for "${project.title}".`;

  return { data: merged, reasoningSummary: summary };
}
