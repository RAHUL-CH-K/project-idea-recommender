import type { ProjectRecommendation, StudentProfile } from '../../types/index.ts';

export interface ProjectDnaAxis {
  key: string;
  label: string;
  score: number;
  basis: string;
}

export interface ProjectDnaProfile {
  projectId: string;
  maturityTier: 'Foundation' | 'Intermediate System' | 'Advanced Architecture';
  axes: ProjectDnaAxis[];
  summaryNote: string;
}

export interface ProjectEvolutionStage {
  stage: number;
  label: string;
  pathway: 'Core Progression' | 'Industry Track' | 'Research Track';
  addedCapabilities: string[];
  architectureShift: string;
  addedTech: string[];
  estimatedWeeks: number;
  verificationTarget: string;
  upgradeBenefit: string;
}

export interface ProjectFeasibilitySimulation {
  weeklyHours: number;
  bestCaseWeeks: number;
  expectedWeeks: number;
  conservativeWeeks: number;
  fitsSemester: boolean;
  realityWarnings: string[];
  mvpScopeNote: string;
  assumptionsNote: string;
}

export interface ProjectInnovationIdea {
  category: 'Problem Reframing' | 'Architecture Upgrade' | 'Domain Crossover' | 'Evaluation Rigor';
  title: string;
  detail: string;
}

export interface ProjectQualityAndRiskReport {
  readinessScore: number;
  checklist: { label: string; met: boolean; note: string }[];
  risks: { area: string; severity: 'High' | 'Medium' | 'Low'; mitigation: string }[];
}

export function computeProjectDna(
  project: ProjectRecommendation,
  student: StudentProfile,
): ProjectDnaProfile {
  const skillAlignment =
    project.requiredSkills.length > 0
      ? Math.round((project.matchedSkills.length / project.requiredSkills.length) * 100)
      : 100;

  const archScope = Math.min(
    100,
    Math.round(project.technologies.length * 14 + project.roadmap.length * 8),
  );

  const learningValue = Math.min(
    100,
    Math.round(
      35 + project.missingSkills.length * 14 + project.recommendedTechnologies.length * 8,
    ),
  );

  const careerRelevance = Math.min(
    100,
    Math.round(
      45 +
        (project.discoveryTags.includes('portfolio_worthy') ? 25 : 10) +
        (project.domain === student.preferredDomain ? 20 : 8),
    ),
  );

  const originalityScope = Math.min(
    100,
    Math.round(
      50 +
        (project.uniqueSolution.length > 80 ? 25 : 12) +
        (project.difficulty === 'Advanced' ? 20 : project.difficulty === 'Intermediate' ? 14 : 8),
    ),
  );

  const completedRatio =
    project.roadmap.length > 0
      ? project.completedMilestoneIds.length / project.roadmap.length
      : 0;
  const executionReadiness = Math.min(
    100,
    Math.round(skillAlignment * 0.65 + completedRatio * 35),
  );

  const maturityTier =
    project.difficulty === 'Advanced'
      ? 'Advanced Architecture'
      : project.difficulty === 'Intermediate'
        ? 'Intermediate System'
        : 'Foundation';

  return {
    projectId: project.id,
    maturityTier,
    axes: [
      {
        key: 'skill',
        label: 'Skill Fit',
        score: skillAlignment,
        basis: `${project.matchedSkills.length}/${project.requiredSkills.length} required skills matched`,
      },
      {
        key: 'arch',
        label: 'Arch Scope',
        score: archScope,
        basis: `${project.technologies.length} stack technologies across ${project.roadmap.length} phases`,
      },
      {
        key: 'learning',
        label: 'Learning Gain',
        score: learningValue,
        basis: `${project.missingSkills.length} new prerequisite skills unlocked`,
      },
      {
        key: 'career',
        label: 'Career Value',
        score: careerRelevance,
        basis: `${project.domain} alignment & portfolio depth`,
      },
      {
        key: 'originality',
        label: 'Innovation',
        score: originalityScope,
        basis: 'Derived from differentiator scope & tier heuristic',
      },
      {
        key: 'readiness',
        label: 'Readiness',
        score: executionReadiness,
        basis: `${project.completedMilestoneIds.length}/${project.roadmap.length} milestones complete`,
      },
    ],
    summaryNote:
      'DNA scores are transparent heuristics computed from your profile overlap, stack breadth, and roadmap progress.',
  };
}

export function computeProjectEvolution(
  project: ProjectRecommendation,
): ProjectEvolutionStage[] {
  const coreTech = project.technologies.slice(0, 2);
  const fullTech = project.technologies.slice(2, 5);

  return [
    {
      stage: 1,
      label: 'Beginner Prototype',
      pathway: 'Core Progression',
      addedCapabilities: [
        'Minimal local prototype validating core algorithm or UI flow',
        'Sample fixture dataset without external integrations',
      ],
      architectureShift: `Single-process script or static UI using ${coreTech.join(' + ') || 'core stack'}`,
      addedTech: coreTech,
      estimatedWeeks: Math.max(2, Math.round(project.estimatedWeeks * 0.25)),
      verificationTarget: 'Smoke tests on core happy path',
      upgradeBenefit: 'Validates core feasibility early with minimal setup overhead.',
    },
    {
      stage: 2,
      label: 'Intermediate MVP',
      pathway: 'Core Progression',
      addedCapabilities: [
        project.roadmap[0]?.deliverables[0] ?? 'Core user workflow',
        project.roadmap[1]?.deliverables[0] ?? 'Persistent storage & validation',
      ],
      architectureShift: 'Client-server separation with validated API contracts and database persistence',
      addedTech: fullTech.slice(0, 2),
      estimatedWeeks: Math.max(4, Math.round(project.estimatedWeeks * 0.55)),
      verificationTarget: 'Unit + API integration test suite',
      upgradeBenefit: 'Establishes a working end-to-end demo suitable for mid-semester review.',
    },
    {
      stage: 3,
      label: 'Full-Stack System',
      pathway: 'Core Progression',
      addedCapabilities: [
        project.uniqueSolution,
        'Authentication, role-scoped permissions, and responsive mobile layout',
      ],
      architectureShift: 'Modular service layer with RLS/auth boundaries and error recovery',
      addedTech: project.recommendedTechnologies.slice(0, 2),
      estimatedWeeks: project.estimatedWeeks,
      verificationTarget: 'End-to-end browser tests + accessibility checks',
      upgradeBenefit: 'Meets full capstone engineering expectations with security & UX polish.',
    },
    {
      stage: 4,
      label: 'Industry-Ready System',
      pathway: 'Industry Track',
      addedCapabilities: [
        'Automated CI checks, structured health telemetry, and deployment runbook',
        'Benchmarking & documented architectural trade-offs',
      ],
      architectureShift: 'Hardened serverless/container deployment with rate limits & observability',
      addedTech: ['CI/CD', 'Monitoring'],
      estimatedWeeks: project.estimatedWeeks + 2,
      verificationTarget: 'Production build + security audit + live demo',
      upgradeBenefit: 'Demonstrates production reliability and DevOps readiness to recruiters.',
    },
    {
      stage: 5,
      label: 'Research-Oriented Variant',
      pathway: 'Research Track',
      addedCapabilities: [
        'Baseline vs. ablation comparison methodology & reproducible experiment fixtures',
        'Error analysis, limitations section, and literature review grounding',
      ],
      architectureShift: 'Deterministic evaluation harness paired with documented dataset/model provenance',
      addedTech: ['Evaluation Harness', 'Reproducible Benchmarks'],
      estimatedWeeks: project.estimatedWeeks + 3,
      verificationTarget: 'Reproducible evaluation script + documented limitations',
      upgradeBenefit: 'Positions the project for undergraduate research papers or thesis defense.',
    },
  ];
}

export function simulateProjectFeasibility(
  project: ProjectRecommendation,
  weeklyHours: number,
): ProjectFeasibilitySimulation {
  const safeHours = Math.max(5, Math.min(40, weeklyHours));
  const baseEffortHours = project.estimatedWeeks * 10 + project.totalPrepHours;
  const expectedWeeks = Math.ceil(baseEffortHours / safeHours);
  const bestCaseWeeks = Math.max(2, Math.ceil((baseEffortHours * 0.8) / safeHours));
  const conservativeWeeks = Math.ceil((baseEffortHours * 1.35) / safeHours);
  const fitsSemester = expectedWeeks <= 12;

  const coreMissing = project.missingSkills.filter((m) => m.priority === 'Core');
  const realityWarnings: string[] = [];
  if (expectedWeeks > 12) {
    realityWarnings.push(
      `Expected timeline (~${expectedWeeks}w at ${safeHours}h/wk) exceeds a 12-week semester.`,
    );
  }
  if (coreMissing.length >= 2) {
    realityWarnings.push(
      `${coreMissing.length} Core prerequisites missing (${coreMissing.map((c) => c.skill).join(', ')})—front-load learning or team up.`,
    );
  }
  if (project.technologies.length >= 6) {
    realityWarnings.push(
      `Broad stack (${project.technologies.length} technologies) increases integration overhead.`,
    );
  }

  const mvpScopeNote = fitsSemester
    ? 'Full 4-phase scope is realistic at this weekly pace.'
    : 'Recommended MVP: ship Phases 01–02 first and defer stretch integrations.';

  return {
    weeklyHours: safeHours,
    bestCaseWeeks,
    expectedWeeks,
    conservativeWeeks,
    fitsSemester,
    realityWarnings,
    mvpScopeNote,
    assumptionsNote:
      'Estimates assume ~10h effort per catalog week plus missing-skill prep hours; actual pace varies with prior experience.',
  };
}

export function computeProjectInnovations(
  project: ProjectRecommendation,
): ProjectInnovationIdea[] {
  return [
    {
      category: 'Problem Reframing',
      title: 'Target an underserved constraint',
      detail: `Narrow "${project.title}" to offline-first or low-bandwidth academic workflows to differentiate from generic ${project.domain} demos.`,
    },
    {
      category: 'Architecture Upgrade',
      title: 'Explainable pipeline & audit trail',
      detail: `Expose transparent intermediate scoring or decision logs for ${project.technologies[0] ?? 'your core engine'} instead of opaque black-box outputs.`,
    },
    {
      category: 'Domain Crossover',
      title: 'Bridge adjacent tooling',
      detail: `Connect ${project.domain} outputs to exportable Markdown/JSON reports or collaborative team workflows.`,
    },
    {
      category: 'Evaluation Rigor',
      title: 'Reproducible validation suite',
      detail:
        'Include deterministic edge-case fixtures, latency measurements, and failure-recovery tests for viva defense.',
    },
  ];
}

export function computeProjectQualityAndRisks(
  project: ProjectRecommendation,
  student: StudentProfile,
): ProjectQualityAndRiskReport {
  const coreMissing = project.missingSkills.filter((m) => m.priority === 'Core');
  const checklist = [
    {
      label: 'Core prerequisites covered',
      met: coreMissing.length === 0 && student.skills.length > 0,
      note:
        coreMissing.length === 0
          ? 'All core skills matched'
          : `Missing: ${coreMissing.map((m) => m.skill).join(', ')}`,
    },
    {
      label: 'Clear 4-phase roadmap defined',
      met: project.roadmap.length >= 4,
      note: `${project.roadmap.length} structured phases`,
    },
    {
      label: 'Progress started',
      met: project.completedMilestoneIds.length > 0,
      note: `${project.completedMilestoneIds.length}/${project.roadmap.length} phases checked off`,
    },
    {
      label: 'Scoped for academic year',
      met: project.isSuitableLevel,
      note: `${project.difficulty} tier (${project.estimatedWeeks}w)`,
    },
  ];

  const metCount = checklist.filter((c) => c.met).length;
  const readinessScore = Math.round((metCount / checklist.length) * 100);

  const risks: ProjectQualityAndRiskReport['risks'] = [
    ...(coreMissing.length > 0
      ? [
          {
            area: 'Prerequisite Skill Gap',
            severity: (coreMissing.length >= 2 ? 'High' : 'Medium') as 'High' | 'Medium',
            mitigation: `Allocate ~${project.totalPrepHours}h upfront or pair with a teammate covering ${coreMissing[0].skill}.`,
          },
        ]
      : []),
    {
      area: 'Scope Creep',
      severity: 'Medium',
      mitigation: `Lock MVP deliverables to Phases 01–02 before adding ${project.recommendedTechnologies[0] ?? 'stretch'} enhancements.`,
    },
    {
      area: 'Integration & Testing',
      severity: 'Low',
      mitigation: 'Verify API contracts and UI error states at the end of each phase.',
    },
  ];

  return { readinessScore, checklist, risks };
}
