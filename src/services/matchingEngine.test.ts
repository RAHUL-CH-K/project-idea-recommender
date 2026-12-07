import { describe, expect, it } from 'vitest';
import {
  computeComplementaryTeammates,
  computeProjectRecommendation,
  computeProjectRecommendations,
  isProjectSuitableForYear,
} from './matchingEngine.ts';
import type { ProjectIdea, StudentProfile, TeammateProfile } from '../types/index.ts';

const baseProject: ProjectIdea = {
  id: 'proj-1',
  title: 'Adaptive Concept Graph Tutor',
  domain: 'AI/ML',
  difficulty: 'Intermediate',
  estimatedWeeks: 10,
  teamSize: 'Team of 2–3',
  summary: 'Build an adaptive concept graph tutor using NLP and FastAPI.',
  problemStatement: 'Students struggle to map prerequisite concepts across lectures.',
  proposedSolution: 'Extract entities with NLP and render interactive knowledge graphs.',
  uniqueSolution: 'Combines FastAPI with citation-linked concept graphs.',
  requiredSkills: ['Python', 'Machine Learning', 'FastAPI', 'React'],
  technologies: ['Python', 'FastAPI', 'React'],
  roadmap: [],
  academicFit: '3rd Year AI/ML capstone',
};

const baseStudent: StudentProfile = {
  id: 'user-1',
  name: 'Test Student',
  email: 'student@university.edu',
  university: 'Test University',
  academicYear: '3rd Year',
  department: 'Computer Science',
  skills: ['Python', 'ML', 'React'],
  skillProficiencies: {
    Python: 'Advanced',
    ML: 'Intermediate',
    React: 'Beginner',
  },
  interests: ['NLP', 'Knowledge Graphs'],
  preferredDomain: 'AI/ML',
  difficultyPreference: 'Intermediate',
  bio: 'CS undergraduate',
  openToCollaboration: true,
};

describe('matchingEngine', () => {
  it('evaluates academic year suitability accurately', () => {
    expect(isProjectSuitableForYear('Beginner', '1st Year')).toBe(true);
    expect(isProjectSuitableForYear('Advanced', '1st Year')).toBe(false);
    expect(isProjectSuitableForYear('Intermediate', '2nd Year')).toBe(true);
    expect(isProjectSuitableForYear('Advanced', '4th Year')).toBe(true);
    expect(isProjectSuitableForYear('Advanced', '')).toBe(true);
  });

  it('computes weighted score with skill aliases and missing skill gaps', () => {
    const rec = computeProjectRecommendation(baseProject, baseStudent, ['proj-1'], {
      'proj-1': ['m1'],
    });

    expect(rec.matchedSkills).toEqual(['Python', 'Machine Learning', 'React']);
    expect(rec.missingSkills.map((m) => m.skill)).toEqual(['FastAPI']);
    expect(rec.isSuitableLevel).toBe(true);
    expect(rec.isSaved).toBe(true);
    expect(rec.completedMilestoneIds).toEqual(['m1']);
    expect(rec.scoreBreakdown.domainAlignmentScore).toBe(15);
    expect(rec.scoreBreakdown.difficultyFitScore).toBe(10);
    expect(rec.scoreBreakdown.academicYearFitScore).toBe(10);
    expect(rec.matchScore).toBeGreaterThan(70);
    expect(rec.matchScore).toBeLessThanOrEqual(100);
  });

  it('handles students with zero skills gracefully', () => {
    const emptyStudent: StudentProfile = {
      ...baseStudent,
      skills: [],
      interests: [],
      preferredDomain: '',
      difficultyPreference: '',
      academicYear: '',
    };
    const rec = computeProjectRecommendation(baseProject, emptyStudent, [], {});
    expect(rec.matchedSkills).toEqual([]);
    expect(rec.missingSkills.length).toBe(4);
    expect(rec.scoreBreakdown.skillOverlapScore).toBe(0);
    expect(rec.matchReason).toContain('Add your technical skills');
  });

  it('sorts suitable projects ahead of unsuitable ones', () => {
    const advancedProj: ProjectIdea = {
      ...baseProject,
      id: 'proj-adv',
      difficulty: 'Advanced',
    };
    const firstYearStudent: StudentProfile = {
      ...baseStudent,
      academicYear: '1st Year',
      difficultyPreference: 'Beginner',
    };
    const recs = computeProjectRecommendations(
      [advancedProj, { ...baseProject, difficulty: 'Beginner' }],
      firstYearStudent,
      [],
      {},
    );
    expect(recs[0].id).toBe('proj-1');
    expect(recs[0].isSuitableLevel).toBe(true);
    expect(recs[1].isSuitableLevel).toBe(false);
  });

  it('ranks complementary teammates by gap coverage', () => {
    const rec = computeProjectRecommendation(baseProject, baseStudent, ['proj-1'], {});
    const peers: TeammateProfile[] = [
      {
        id: 'peer-1',
        name: 'FastAPI Peer',
        university: 'Uni A',
        academicYear: '3rd Year',
        department: 'CS',
        preferredDomain: 'AI/ML',
        skills: ['FastAPI', 'Docker'],
        interests: ['NLP'],
        availability: '10 hrs/week',
        bio: 'Backend builder',
      },
      {
        id: 'peer-2',
        name: 'Same Skills Peer',
        university: 'Uni B',
        academicYear: '3rd Year',
        department: 'CS',
        preferredDomain: 'Web Development',
        skills: ['Python', 'React'],
        interests: [],
        availability: '5 hrs/week',
        bio: 'Frontend builder',
      },
    ];

    const ranked = computeComplementaryTeammates(peers, baseStudent, [rec], ['proj-1'], ['peer-1']);
    expect(ranked[0].id).toBe('peer-1');
    expect(ranked[0].coveredGapSkills).toContain('FastAPI');
    expect(ranked[0].inviteStatus).toBe('sent');
    expect(ranked[0].isDemoCalculation).toBe(false);
  });
});
