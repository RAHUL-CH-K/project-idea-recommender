import type { ProjectDomain, ProjectRecommendation } from './index.ts';

export type EnmaWorkflowId =
  | 'profile_analysis'
  | 'project_planning'
  | 'progress_readiness'
  | 'intelligent_comparison'
  | 'custom_idea_evaluation';

export type EnmaExecutionStatus = 'success' | 'error';

export interface EnmaCapabilitySpec {
  id: string;
  title: string;
  workflowId: EnmaWorkflowId;
  mode: 'Deterministic' | 'Hybrid (Deterministic + Gemini)';
  description: string;
}

export interface EnmaWorkflowConfig {
  id: EnmaWorkflowId;
  label: string;
  timeoutMs: number;
  maxInputItems: number;
  responsibility: string;
}

export interface EnmaExecutionResult<T> {
  workflowId: EnmaWorkflowId;
  status: EnmaExecutionStatus;
  data: T | null;
  reasoningSummary: string;
  source: 'deterministic' | 'gemini';
  durationMs: number;
  executedAt: string;
  error?: string;
}

export interface EnmaSkillProfileAnalysis {
  totalSkills: number;
  strongestDomain: ProjectDomain | 'General';
  proficiencyBreakdown: Record<'Beginner' | 'Intermediate' | 'Advanced', number>;
  topSkillGapsAcrossCatalog: { skill: string; frequency: number; avgPrepHours: number }[];
  careerAlignedProjects: {
    project: ProjectRecommendation;
    careerAngle: string;
    adaptiveBoostReason: string;
  }[];
  nextBestAction: string;
}

export interface EnmaProgressReadinessReport {
  overallReadinessPercent: number;
  activeProjectsCount: number;
  completedMilestonesTotal: number;
  totalMilestonesAcrossActive: number;
  predictedRemainingWeeks: number;
  projectReadinessItems: {
    projectId: string;
    title: string;
    domain: string;
    milestonePercent: number;
    skillReadinessPercent: number;
    remainingPrepHours: number;
    predictedWeeksToFinish: number;
    readinessLabel: 'Ready Now' | 'In Progress' | 'Prep Needed' | 'Completed';
    nextAction: string;
  }[];
  prioritizedNextActions: string[];
}

export interface EnmaComparisonInsight {
  comparedProjects: ProjectRecommendation[];
  bestImmediateFitId: string | null;
  bestGrowthStretchId: string | null;
  fastestToShipId: string | null;
  tradeoffHighlights: string[];
}

export interface EnmaDeepProjectPlan {
  projectId: string;
  projectTitle: string;
  requirementInterpretation: {
    coreGoal: string;
    functionalRequirements: string[];
    constraints: string[];
  };
  feasibilityAssessment: {
    rating: 'High' | 'Moderate' | 'Stretch';
    summary: string;
    estimatedTotalWeeks: number;
  };
  scopeOptimization: {
    mvpScope: string[];
    stretchGoals: string[];
  };
  architecturePlan: {
    overview: string;
    components: string[];
    dataFlow: string;
  };
  technologyReasoning: {
    technology: string;
    role: string;
    rationale: string;
  }[];
  dependencyAnalysis: {
    corePrerequisites: string[];
    externalDependencies: string[];
    criticalPathNote: string;
  };
  technicalRisks: {
    risk: string;
    severity: 'High' | 'Medium' | 'Low';
    mitigation: string;
  }[];
  learningPath: {
    step: number;
    topic: string;
    focus: string;
    estimatedHours: number;
  }[];
  roadmapMilestones: {
    phase: string;
    title: string;
    durationWeeks: number;
    keyDeliverable: string;
  }[];
  modelUsed?: string;
}

export interface EnmaActivityRecord {
  id: string;
  workflowId: EnmaWorkflowId;
  summary: string;
  source: 'deterministic' | 'gemini';
  status: EnmaExecutionStatus;
  timestamp: string;
}
