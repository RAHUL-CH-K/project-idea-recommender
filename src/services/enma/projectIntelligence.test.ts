import { describe, expect, it } from 'vitest';
import { SEED_PROJECTS } from '../../data/seedData.ts';
import { computeProjectRecommendation } from '../matchingEngine.ts';
import type { StudentProfile } from '../../types/index.ts';
import {
  computeProjectDna,
  computeProjectEvolution,
  computeProjectInnovations,
  computeProjectQualityAndRisks,
  simulateProjectFeasibility,
} from './projectIntelligence.ts';

const STUDENT: StudentProfile = {
  id: 'stu-dna-1',
  name: 'Maya Chen',
  email: 'maya@university.edu',
  university: 'Tech Institute',
  academicYear: '3rd Year',
  department: 'Computer Science',
  preferredDomain: 'AI/ML',
  difficultyPreference: 'Intermediate',
  skills: ['Python', 'FastAPI', 'React'],
  interests: ['AI/ML'],
  bio: 'Testing project intelligence.',
};

describe('Project Intelligence Engines (DNA, Evolution, Innovation, Quality)', () => {
  const rec = computeProjectRecommendation(SEED_PROJECTS[0], STUDENT, [], {});

  it('computes a 6-axis transparent Project DNA profile', () => {
    const dna = computeProjectDna(rec, STUDENT);
    expect(dna.axes).toHaveLength(6);
    for (const axis of dna.axes) {
      expect(axis.score).toBeGreaterThanOrEqual(0);
      expect(axis.score).toBeLessThanOrEqual(100);
      expect(axis.basis.length).toBeGreaterThan(0);
    }
  });

  it('generates 5 progressive evolution stages including Industry & Research tracks', () => {
    const stages = computeProjectEvolution(rec);
    expect(stages).toHaveLength(5);
    expect(stages[0].estimatedWeeks).toBeLessThanOrEqual(stages[2].estimatedWeeks);
    expect(stages[3].pathway).toBe('Industry Track');
    expect(stages[4].pathway).toBe('Research Track');
    expect(stages[4].upgradeBenefit.length).toBeGreaterThan(0);
  });

  it('simulates project feasibility with Best/Expected/Conservative weeks and reality warnings', () => {
    const sim = simulateProjectFeasibility(rec, 8);
    expect(sim.weeklyHours).toBe(8);
    expect(sim.bestCaseWeeks).toBeLessThanOrEqual(sim.expectedWeeks);
    expect(sim.expectedWeeks).toBeLessThanOrEqual(sim.conservativeWeeks);
    expect(sim.realityWarnings.length).toBeGreaterThanOrEqual(1);
    expect(sim.mvpScopeNote.length).toBeGreaterThan(0);
  });

  it('generates non-generic innovation angles and quality/risk checklist', () => {
    const innovations = computeProjectInnovations(rec);
    expect(innovations.length).toBeGreaterThanOrEqual(4);

    const quality = computeProjectQualityAndRisks(rec, STUDENT);
    expect(quality.readinessScore).toBeGreaterThanOrEqual(0);
    expect(quality.checklist.length).toBe(4);
    expect(quality.risks.length).toBeGreaterThanOrEqual(2);
  });
});
