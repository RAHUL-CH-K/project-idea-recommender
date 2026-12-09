import { describe, expect, it } from 'vitest';
import { SEED_PROJECTS } from '../../data/seedData.ts';
import { computeProjectRecommendations } from '../matchingEngine.ts';
import type { StudentProfile } from '../../types/index.ts';
import {
  generateProjectFusion,
  generateVerifiedResumeSummary,
  matchJobDescriptionToProjects,
} from './enmaCareerAndFusion.ts';
import {
  runEnmaComparison,
  runEnmaDeterministicPlan,
  runEnmaProfileAnalysis,
  runEnmaProgressReadiness,
} from './enmaOrchestrator.ts';

const SAMPLE_STUDENT: StudentProfile = {
  id: 'student-1',
  name: 'Alex Rivera',
  email: 'alex@university.edu',
  university: 'State University',
  academicYear: '3rd Year',
  department: 'Computer Science',
  preferredDomain: 'AI/ML',
  difficultyPreference: 'Intermediate',
  skills: ['Python', 'React', 'TypeScript'],
  skillProficiencies: {
    Python: 'Intermediate',
    React: 'Intermediate',
    TypeScript: 'Beginner',
  },
  interests: ['Machine Learning', 'Education'],
  bio: 'Building practical AI and web tools.',
};

describe('ENMA Orchestration & Intelligence Engines', () => {
  const recommendations = computeProjectRecommendations(
    SEED_PROJECTS.slice(0, 6),
    SAMPLE_STUDENT,
    [SEED_PROJECTS[0].id],
    { [SEED_PROJECTS[0].id]: [SEED_PROJECTS[0].roadmap[0].id] },
  );

  it('runs profile analysis with valid reasoning summary and skill gaps', () => {
    const result = runEnmaProfileAnalysis(SAMPLE_STUDENT, recommendations, [
      SEED_PROJECTS[1].id,
    ]);
    expect(result.status).toBe('success');
    expect(result.data?.totalSkills).toBe(3);
    expect(result.data?.careerAlignedProjects.length).toBeGreaterThan(0);
    expect(result.reasoningSummary).toContain('Evaluated 3 skills');
  });

  it('tracks progress readiness and predicts remaining weeks', () => {
    const result = runEnmaProgressReadiness(SAMPLE_STUDENT, recommendations);
    expect(result.status).toBe('success');
    expect(result.data?.activeProjectsCount).toBe(1);
    expect(result.data?.completedMilestonesTotal).toBe(1);
    expect(result.data?.predictedRemainingWeeks).toBeGreaterThan(0);
  });

  it('builds a deterministic multi-step project plan with risks and learning path', () => {
    const result = runEnmaDeterministicPlan(recommendations[0], SAMPLE_STUDENT);
    expect(result.status).toBe('success');
    expect(result.data?.feasibilityAssessment.rating).toMatch(/High|Moderate|Stretch/);
    expect(result.data?.technicalRisks.length).toBeGreaterThan(0);
    expect(result.data?.roadmapMilestones.length).toBeGreaterThan(0);
  });

  it('validates comparison input limits and returns structured error for < 2 projects', () => {
    const bad = runEnmaComparison([recommendations[0]]);
    expect(bad.status).toBe('error');
    expect(bad.error).toContain('at least 2 projects');

    const good = runEnmaComparison(recommendations.slice(0, 3));
    expect(good.status).toBe('success');
    expect(good.data?.tradeoffHighlights.length).toBeGreaterThan(0);
  });

  it('matches job descriptions, generates verified resume bullets, and synthesizes project fusion', () => {
    const jd = matchJobDescriptionToProjects(
      'Seeking intern with Python, FastAPI, React, and PostgreSQL experience.',
      SAMPLE_STUDENT,
      recommendations,
    );
    expect(jd.extractedSkills.length).toBeGreaterThan(0);
    expect(jd.recommendedProjects.length).toBeGreaterThan(0);

    const bullet = generateVerifiedResumeSummary(recommendations[0]);
    expect(bullet).toContain(recommendations[0].title);
    expect(bullet).toContain('Completed 1/');

    const fusion = generateProjectFusion(recommendations[0], recommendations[1]);
    expect(fusion.recommendedMilestones).toHaveLength(4);
  });
});
