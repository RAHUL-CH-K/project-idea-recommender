export type ProjectDomain =
  | 'AI/ML'
  | 'Web Development'
  | 'Cybersecurity'
  | 'IoT'
  | 'Data Science'
  | 'Mobile Development'
  | 'Cloud & Systems';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'recommendations'
  | 'project-details'
  | 'profile'
  | 'team';

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  university: string;
  academicYear: AcademicYear;
  department: string;
  skills: string[];
  interests: string[];
  preferredDomain: ProjectDomain;
  difficultyPreference: DifficultyLevel;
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
}

export interface MissingSkillInsight {
  skill: string;
  priority: 'Core' | 'Recommended';
  studyFocus: string;
  estimatedPrepHours: number;
}

export interface MatchScoreBreakdown {
  skillOverlapScore: number;
  domainAlignmentScore: number;
  difficultyFitScore: number;
  formulaLabel: string;
}

export interface ProjectRecommendation extends ProjectIdea {
  matchScore: number;
  isDemoCalculation: true;
  matchedSkills: string[];
  missingSkills: MissingSkillInsight[];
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
  isDemoCalculation: true;
  coveredGapSkills: string[];
  sharedInterests: string[];
  inviteStatus: 'none' | 'sent';
}

export type ActivityType =
  | 'saved_project'
  | 'unsaved_project'
  | 'updated_profile'
  | 'completed_milestone'
  | 'sent_invite'
  | 'cancelled_invite'
  | 'signed_in';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  timestamp: string;
}

export interface WorkspaceSnapshot {
  student: StudentProfile;
  recommendations: ProjectRecommendation[];
  savedProjectIds: string[];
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
