export type ProjectDomain =
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Deep Learning'
  | 'Generative AI'
  | 'AI Agents'
  | 'Natural Language Processing'
  | 'Computer Vision'
  | 'Data Science'
  | 'Data Analytics'
  | 'Web Development'
  | 'Full Stack Development'
  | 'Backend Development'
  | 'Frontend Development'
  | 'Mobile App Development'
  | 'Android Development'
  | 'Cybersecurity'
  | 'Cloud Computing'
  | 'DevOps'
  | 'Internet of Things'
  | 'Blockchain'
  | 'FinTech'
  | 'HealthTech'
  | 'EdTech'
  | 'Smart Campus'
  | 'Environmental Technology'
  | 'Robotics'
  | 'Automation'
  | 'Game Development'
  | 'AR/VR'
  | 'Social Impact Technology'
  | 'AI/ML'
  | 'IoT'
  | 'Mobile Development'
  | 'Cloud & Systems'
  | 'Research'
  | 'Education';

export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillCatalogItem {
  id: number;
  skillName: string;
  category: string;
}

export interface StudentSkillEntry {
  id?: number;
  skillId: number;
  skillName: string;
  category?: string;
  proficiency: SkillProficiency;
}

export interface ResearchPaperItem {
  id: number;
  title: string;
  authors: string;
  abstract: string;
  projectDomain: string;
  paperUrl: string;
  publishedYear: number | null;
  createdAt: string;
}

export interface TeamMemberInfo {
  id: number;
  teamId: number;
  studentId: string;
  role: string;
  joinedAt: string;
  studentName?: string;
}

export interface TeamInfo {
  id: number;
  teamName: string;
  projectId: number | null;
  projectTitle?: string;
  creatorId: string;
  description: string;
  isOpen: boolean;
  createdAt: string;
  members: TeamMemberInfo[];
}

export interface SupabaseProfileRow {
  id: string;
  full_name: string | null;
  university: string | null;
  department: string | null;
  academic_year: string | number | null;
  bio: string | null;
  created_at?: string;
}

export interface SupabaseSkillRow {
  id: number;
  skill_name: string;
  category: string | null;
}

export interface SupabaseStudentSkillRow {
  id: number;
  student_id: string;
  skill_id: number;
  proficiency: string | number | null;
}

export interface SupabaseProjectRow {
  id: number;
  title: string;
  project_domain: string;
  problem_statement: string;
  proposed_solution: string;
  description: string;
  difficulty: DifficultyLevel;
  technologies: string[] | null;
  required_skills: string[] | null;
  created_at: string;
}

export interface SupabaseProjectSkillRow {
  id: number;
  project_id: number;
  skill_id: number;
  importance: string | null;
}

export interface SupabaseSavedProjectRow {
  id: number;
  student_id: string;
  project_id: number;
  saved_at: string;
}

export interface SupabaseRecommendationRow {
  id: number;
  student_id: string;
  project_id: number;
  match_score: number;
  explanation: string | null;
  created_at: string;
}

export interface SupabaseTeamRow {
  id: number;
  team_name: string;
  project_id: number | null;
  creator_id: string;
  description: string | null;
  is_open: boolean;
  created_at: string;
}

export interface SupabaseTeamMemberRow {
  id: number;
  team_id: number;
  student_id: string;
  role: string | null;
  joined_at: string;
}

export interface SupabaseResearchPaperRow {
  id: number;
  title: string;
  authors: string | null;
  abstract: string | null;
  project_domain: string | null;
  paper_url: string | null;
  published_year: number | null;
  created_at: string;
}

export type DifficultyLevel =
  | 'Beginner'
  | 'Beginner to Intermediate'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert';

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'recommendations'
  | 'project-details'
  | 'uniqueness'
  | 'enma'
  | 'profile'
  | 'team';

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  university: string;
  academicYear: AcademicYear | '';
  department: string;
  skills: string[];
  skillProficiencies?: Record<string, SkillProficiency>;
  interests: string[];
  preferredDomain: ProjectDomain | '';
  difficultyPreference: DifficultyLevel | '';
  openToCollaboration?: boolean;
  bio: string;
  isDemoAccount?: boolean;
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  durationWeeks: number;
  objectives: string[];
  deliverables: string[];
}

export interface TeamInvitationItem {
  id: number;
  senderId: string;
  recipientId: string;
  teamId: number | null;
  projectId: number | null;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  createdAt: string;
  updatedAt: string;
}

export interface AiRoadmapPhase {
  phase: string;
  title: string;
  durationWeeks: number;
  weeklyMilestones: string[];
  objectives: string[];
  deliverables: string[];
  testingMilestones: string[];
}

export interface AiProjectGuidance {
  projectUnderstanding: {
    problemExplanation: string;
    objectives: string[];
    expectedOutcome: string;
  };
  personalizedFitSummary: string;
  skillGapPlan: {
    skill: string;
    priority: 'Core' | 'Recommended';
    actionPlan: string;
    estimatedHours: number;
  }[];
  learningPlan: {
    topics: string[];
    learningOrder: string[];
    practiceExercises: string[];
    miniProjects: string[];
  };
  technicalArchitecture: {
    frontend: string;
    backend: string;
    database: string;
    apis: string;
    aiMl: string;
    deployment: string;
  };
  tailoredRoadmap: AiRoadmapPhase[];
  presentationPrep: {
    vivaQuestions: string[];
    defenseQuestions: string[];
    expectedDemo: string;
    documentationChecklist: string[];
  };
  architectureTips: string[];
  defenseChecklist: string[];
  modelUsed: string;
  generatedAt: string;
}

export interface UniquenessSubmission {
  title: string;
  problemStatement: string;
  proposedSolution: string;
  domain: ProjectDomain | '';
  technologies: string[];
  keyFeatures: string[];
}

export interface SimilarProjectMatch {
  projectId: string;
  title: string;
  domain: ProjectDomain;
  difficulty: DifficultyLevel;
  overallSimilarity: number;
  problemSimilarity: number;
  techOverlapPercent: number;
  matchingTechnologies: string[];
  matchedKeywords: string[];
}

export interface UniquenessAnalysisResult {
  overallSimilarityPercent: number;
  uniquenessScorePercent: number;
  verdict: 'Highly Original' | 'Moderately Unique' | 'High Overlap';
  similarProjects: SimilarProjectMatch[];
  matchingTechnologies: string[];
  uniqueAspects: string[];
  originalitySuggestions: string[];
}

export interface AiUniquenessInsights {
  overlapExplanation: string;
  differentiators: string[];
  originalityImprovements: string[];
  feasibility?: string;
  complexity?: string;
  learningValue?: string;
  originalityPotential?: string;
  practicalUsefulness?: string;
  recommendedTechnologies?: string[];
  modelUsed: string;
  generatedAt: string;
}

export interface ProjectIdea {
  id: string;
  title: string;
  domain: ProjectDomain;
  difficulty: DifficultyLevel;
  estimatedWeeks: number;
  teamSize: string;
  summary: string;
  problemStatement: string;
  proposedSolution: string;
  uniqueSolution: string;
  requiredSkills: string[];
  technologies: string[];
  roadmap: RoadmapMilestone[];
  academicFit: string;
  coreFeatures?: string[];
  optionalAdvancedFeatures?: string[];
  learningOutcomes?: string[];
  realWorldApplications?: string[];
  datasetRequirements?: string;
  apiRequirements?: string;
  expectedDeliverables?: string[];
  potentialChallenges?: string[];
  futureEnhancements?: string[];
  portfolioValue?: number;
  suitableSkillLevels?: string[];
}

export interface MissingSkillInsight {
  skill: string;
  priority: 'Core' | 'Recommended';
  studyFocus: string;
  estimatedPrepHours: number;
}

export interface MatchScoreBreakdown {
  skillOverlapScore: number;
  interestAlignmentScore: number;
  domainAlignmentScore: number;
  difficultyFitScore: number;
  academicYearFitScore: number;
  technologyAlignmentScore: number;
  formulaLabel: string;
}

export type DiscoveryTag =
  | 'ready_now'
  | 'growth_stretch'
  | 'portfolio_worthy'
  | 'beginner_friendly'
  | 'skill_unlock';

export interface ProjectTaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ProjectRecommendation extends ProjectIdea {
  matchScore: number;
  isDemoCalculation?: boolean;
  isSuitableLevel: boolean;
  discoveryTags: DiscoveryTag[];
  matchReason: string;
  matchedSkills: string[];
  missingSkills: MissingSkillInsight[];
  recommendedTechnologies: string[];
  totalPrepHours: number;
  scoreBreakdown: MatchScoreBreakdown;
  isSaved: boolean;
  completedMilestoneIds: string[];
}

export interface TeammateProfile {
  id: string;
  name: string;
  university: string;
  academicYear: AcademicYear;
  department: string;
  preferredDomain: ProjectDomain;
  skills: string[];
  interests: string[];
  availability: string;
  bio: string;
  avatarUrl?: string;
}

export interface ComplementaryTeammate extends TeammateProfile {
  complementaryScore: number;
  isDemoCalculation?: boolean;
  coveredGapSkills: string[];
  sharedInterests: string[];
  inviteStatus: 'none' | 'sent';
}

export type ActivityType =
  | 'saved_project'
  | 'unsaved_project'
  | 'viewed_project'
  | 'updated_profile'
  | 'completed_milestone'
  | 'created_team'
  | 'joined_team'
  | 'left_team'
  | 'sent_invite'
  | 'accepted_invite'
  | 'declined_invite'
  | 'cancelled_invite'
  | 'generated_ai_guidance'
  | 'checked_uniqueness'
  | 'signed_in';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  timestamp: string;
}

export interface ProjectActionMeta {
  title?: string;
  domain?: string;
  difficulty?: string;
  phase?: string;
  milestoneTitle?: string;
}

export interface WorkspaceSnapshot {
  student: StudentProfile;
  recommendations: ProjectRecommendation[];
  savedProjectIds: string[];
  completedMilestoneMap?: Record<string, string[]>;
  teammates: ComplementaryTeammate[];
  activity: ActivityItem[];
  apiMetadata: {
    runtime: string;
    apiVersion: string;
    demoMode: true;
    fastApiCompatible: true;
  };
}

export interface AuthSessionResponse {
  token: string;
  student: StudentProfile;
  authMode: 'demo';
  notice: string;
}
