import type {
  EnmaCapabilitySpec,
  EnmaWorkflowConfig,
  EnmaWorkflowId,
} from '../../types/enma.ts';

export const ENMA_WORKFLOW_CONFIGS: Record<EnmaWorkflowId, EnmaWorkflowConfig> = {
  profile_analysis: {
    id: 'profile_analysis',
    label: 'Skill Profile & Adaptive Matching',
    timeoutMs: 3_000,
    maxInputItems: 200,
    responsibility:
      'Analyzes user skill proficiency, domain strengths, career alignment, and adapts recommendations using saved/recent context.',
  },
  project_planning: {
    id: 'project_planning',
    label: 'Multi-Step Project Planner',
    timeoutMs: 25_000,
    maxInputItems: 50,
    responsibility:
      'Interprets project requirements, evaluates feasibility, optimizes scope, plans architecture, reasons about tech stack, dependencies, risks, learning path, and milestones.',
  },
  progress_readiness: {
    id: 'progress_readiness',
    label: 'Progress & Completion Readiness',
    timeoutMs: 3_000,
    maxInputItems: 100,
    responsibility:
      'Tracks active roadmap progress, predicts remaining weeks, evaluates completion readiness, and prioritizes next actions.',
  },
  intelligent_comparison: {
    id: 'intelligent_comparison',
    label: 'Intelligent Project Comparison',
    timeoutMs: 3_000,
    maxInputItems: 3,
    responsibility:
      'Compares 2–3 projects across skill readiness, prep effort, timeline, and portfolio growth trade-offs.',
  },
  custom_idea_evaluation: {
    id: 'custom_idea_evaluation',
    label: 'Custom Idea Evaluator',
    timeoutMs: 25_000,
    maxInputItems: 1,
    responsibility:
      'Runs TF-IDF catalog similarity and Gemini feasibility/originality evaluation on user-submitted ideas.',
  },
};

export const ENMA_CAPABILITIES: EnmaCapabilitySpec[] = [
  {
    id: 'cap-1',
    title: 'Multi-Step Project Planning',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Synthesizes requirements, architecture, risks, and phased execution.',
  },
  {
    id: 'cap-2',
    title: 'Context-Aware Recommendations',
    workflowId: 'profile_analysis',
    mode: 'Deterministic',
    description: 'Uses skills, domain preference, saved projects, and recent activity.',
  },
  {
    id: 'cap-3',
    title: 'User Skill Profile Analysis',
    workflowId: 'profile_analysis',
    mode: 'Deterministic',
    description: 'Audits proficiency distribution and high-impact skill gaps.',
  },
  {
    id: 'cap-4',
    title: 'Requirement Interpretation',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Translates problem statements into functional goals and constraints.',
  },
  {
    id: 'cap-5',
    title: 'Feasibility Assessment',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Evaluates semester timeline fit against missing core skills.',
  },
  {
    id: 'cap-6',
    title: 'Architecture Planning',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Maps frontend, backend, data flow, and system components.',
  },
  {
    id: 'cap-7',
    title: 'Roadmap Creation',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Structures 4-phase milestones with concrete graded deliverables.',
  },
  {
    id: 'cap-8',
    title: 'Technical Risk Identification',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Surfaces scope, integration, and learning bottlenecks with mitigations.',
  },
  {
    id: 'cap-9',
    title: 'Learning Path Generation',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Orders missing Core and Recommended skills into a study sequence.',
  },
  {
    id: 'cap-10',
    title: 'Project Progress Analysis',
    workflowId: 'progress_readiness',
    mode: 'Deterministic',
    description: 'Measures milestone completion across saved and active projects.',
  },
  {
    id: 'cap-11',
    title: 'Adaptive Recommendation Updates',
    workflowId: 'profile_analysis',
    mode: 'Deterministic',
    description: 'Re-ranks suggestions as skills, saves, and recent views evolve.',
  },
  {
    id: 'cap-12',
    title: 'Personalized Project Suggestions',
    workflowId: 'profile_analysis',
    mode: 'Deterministic',
    description: 'Tailors picks with explicit match score breakdowns.',
  },
  {
    id: 'cap-13',
    title: 'Technology Selection Reasoning',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Explains why each stack choice fits the project requirements.',
  },
  {
    id: 'cap-14',
    title: 'Project Scope Optimization',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Separates essential MVP deliverables from optional stretch goals.',
  },
  {
    id: 'cap-15',
    title: 'Dependency Analysis',
    workflowId: 'project_planning',
    mode: 'Hybrid (Deterministic + Gemini)',
    description: 'Identifies prerequisite skills, external APIs, and critical paths.',
  },
  {
    id: 'cap-16',
    title: 'Milestone Prediction',
    workflowId: 'progress_readiness',
    mode: 'Deterministic',
    description: 'Estimates remaining weeks from incomplete phase durations and prep hours.',
  },
  {
    id: 'cap-17',
    title: 'Completion Readiness',
    workflowId: 'progress_readiness',
    mode: 'Deterministic',
    description: 'Scores readiness across skill coverage and milestone completion.',
  },
  {
    id: 'cap-18',
    title: 'Intelligent Project Comparison',
    workflowId: 'intelligent_comparison',
    mode: 'Deterministic',
    description: 'Highlights trade-offs between immediate fit, growth, and speed.',
  },
  {
    id: 'cap-19',
    title: 'Career-Oriented Matching',
    workflowId: 'profile_analysis',
    mode: 'Deterministic',
    description: 'Surfaces portfolio-worthy and domain-aligned career angles.',
  },
  {
    id: 'cap-20',
    title: 'Next-Action Recommendations',
    workflowId: 'progress_readiness',
    mode: 'Deterministic',
    description: 'Pinpoints the single highest-leverage next step for your workspace.',
  },
];
