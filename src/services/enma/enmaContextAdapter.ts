import type { EnmaAssistantRole } from '../aiService.ts';
import type {
  AppRoute,
  ProjectRecommendation,
  StudentProfile,
} from '../../types/index.ts';

export interface EnmaContextualPrompt {
  id: string;
  label: string;
  role: EnmaAssistantRole;
  prompt: string;
}

export interface EnmaAdaptedContext {
  routeLabel: string;
  firstName: string;
  activeProject: ProjectRecommendation | null;
  welcomeLine: string;
  suggestedPrompts: EnmaContextualPrompt[];
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  landing: 'Landing',
  auth: 'Authentication',
  dashboard: 'Dashboard',
  recommendations: 'Discover Projects',
  'project-details': 'Project Blueprint',
  uniqueness: 'Uniqueness & AI Evaluator',
  enma: 'ENMA Intelligence',
  profile: 'Student Profile',
  team: 'Team Collaboration',
};

export function buildEnmaAdaptedContext(params: {
  route: AppRoute;
  student: StudentProfile;
  selectedProject: ProjectRecommendation | null;
  topRecommendation: ProjectRecommendation | null;
}): EnmaAdaptedContext {
  const { route, student, selectedProject, topRecommendation } = params;
  const firstName = student.name?.trim().split(/\s+/)[0] || 'there';
  const activeProject =
    route === 'project-details' ? selectedProject : selectedProject ?? topRecommendation;

  const routeLabel = ROUTE_LABELS[route] ?? 'Workspace';

  if (route === 'project-details' && activeProject) {
    return {
      routeLabel,
      firstName,
      activeProject,
      welcomeLine: `Hey ${firstName}. Reviewing "${activeProject.title}"—what should we tackle next?`,
      suggestedPrompts: [
        {
          id: 'explain-project',
          label: 'Explain this project',
          role: 'advisor',
          prompt: `Explain the core objective and real-world value of "${activeProject.title}" concisely.`,
        },
        {
          id: 'improve-arch',
          label: 'Improve this architecture',
          role: 'architect',
          prompt: `Suggest concrete architecture and database improvements for "${activeProject.title}" using ${activeProject.technologies.slice(0, 4).join(', ')}.`,
        },
        {
          id: 'find-gaps',
          label: 'Find skill gaps',
          role: 'advisor',
          prompt: `Review my skills (${student.skills.join(', ') || 'none listed'}) against "${activeProject.title}" and outline a practical learning sequence.`,
        },
        {
          id: 'viva-prep',
          label: 'Prepare viva questions',
          role: 'viva_coach',
          prompt: `Give me 4 realistic technical viva questions and key talking points for "${activeProject.title}".`,
        },
      ],
    };
  }

  if (route === 'recommendations') {
    return {
      routeLabel,
      firstName,
      activeProject,
      welcomeLine: `Hey ${firstName}. Want help narrowing down the best project for your timeline?`,
      suggestedPrompts: [
        {
          id: 'explore-ideas',
          label: 'Explore project ideas',
          role: 'advisor',
          prompt: `Recommend the best project direction for a ${student.academicYear || 'student'} focused on ${student.preferredDomain || 'software engineering'} with skills: ${student.skills.slice(0, 6).join(', ') || 'beginner foundations'}.`,
        },
        {
          id: 'compare-top',
          label: 'Compare top options',
          role: 'advisor',
          prompt: activeProject
            ? `What are the main trade-offs of starting "${activeProject.title}" (${activeProject.difficulty}, ${activeProject.estimatedWeeks}w) vs. a smaller scope?`
            : 'How should I choose between a Beginner and Intermediate capstone project?',
        },
        {
          id: 'analyze-skills',
          label: 'Analyze my skills',
          role: 'advisor',
          prompt: `Analyze my current skills (${student.skills.join(', ') || 'none listed'}) and suggest 2 high-leverage skills to learn next.`,
        },
      ],
    };
  }

  if (route === 'uniqueness') {
    return {
      routeLabel,
      firstName,
      activeProject,
      welcomeLine: `Hey ${firstName}. Let's sharpen your idea's technical differentiators.`,
      suggestedPrompts: [
        {
          id: 'differentiate',
          label: 'Strengthen originality',
          role: 'architect',
          prompt: 'How can I add meaningful technical differentiation to a student project without overcomplicating the semester scope?',
        },
        {
          id: 'debug-issue',
          label: 'Debug an issue',
          role: 'debugger',
          prompt: 'I want to debug an implementation error—what details should I paste so you can diagnose it accurately?',
        },
      ],
    };
  }

  return {
    routeLabel,
    firstName,
    activeProject,
    welcomeLine: `Hey ${firstName}. What are we building today?`,
    suggestedPrompts: [
      {
        id: 'improve-project',
        label: 'Improve my project',
        role: 'architect',
        prompt: activeProject
          ? `How can I strengthen "${activeProject.title}" for my portfolio and technical interviews?`
          : 'How can I make my next academic project stand out for internships?',
      },
      {
        id: 'analyze-skills',
        label: 'Analyze my skills',
        role: 'advisor',
        prompt: `Analyze my skills (${student.skills.join(', ') || 'none listed'}) and recommend what to focus on next.`,
      },
      {
        id: 'plan-milestone',
        label: 'Plan my next milestone',
        role: 'advisor',
        prompt: activeProject
          ? `Help me break down the next milestone for "${activeProject.title}" into concrete weekly tasks.`
          : 'Help me structure a realistic 4-phase semester project roadmap.',
      },
      {
        id: 'debug-issue',
        label: 'Debug an issue',
        role: 'debugger',
        prompt: 'Explain how to systematically isolate a TypeScript or API integration error in a React + Express project.',
      },
      {
        id: 'viva-prep',
        label: 'Prepare for my viva',
        role: 'viva_coach',
        prompt: activeProject
          ? `Give me a concise 3-minute live demo script and 3 viva questions for "${activeProject.title}".`
          : 'How should I structure a concise 3-minute technical project demo?',
      },
    ],
  };
}
