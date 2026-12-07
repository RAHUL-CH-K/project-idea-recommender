import { describe, expect, it } from 'vitest';
import {
  mapSupabaseProjectToProjectIdea,
  normalizeAcademicYearFromDb,
  normalizeProficiencyFromDb,
} from './supabaseDataService.ts';

describe('supabaseDataService', () => {
  it('normalizes academic years from numeric and string database values', () => {
    expect(normalizeAcademicYearFromDb(1)).toBe('1st Year');
    expect(normalizeAcademicYearFromDb('3')).toBe('3rd Year');
    expect(normalizeAcademicYearFromDb('4th Year')).toBe('4th Year');
    expect(normalizeAcademicYearFromDb(null, '')).toBe('');
  });

  it('normalizes skill proficiencies from numeric and string database values', () => {
    expect(normalizeProficiencyFromDb(1)).toBe('Beginner');
    expect(normalizeProficiencyFromDb('expert')).toBe('Advanced');
    expect(normalizeProficiencyFromDb('2')).toBe('Intermediate');
  });

  it('maps Supabase project rows to domain ProjectIdea with 4-phase roadmap', () => {
    const mapped = mapSupabaseProjectToProjectIdea({
      id: 7,
      title: 'Campus Transit Router',
      project_domain: 'Web Development',
      problem_statement: 'Students need accessible campus routing.',
      proposed_solution: 'Build a graph-based route planner.',
      description: 'Accessible campus transit planner.',
      difficulty: 'Intermediate',
      technologies: ['React', 'TypeScript'],
      required_skills: ['React', 'Graph Algorithms'],
      created_at: '2026-01-01T00:00:00Z',
    });

    expect(mapped.id).toBe('7');
    expect(mapped.domain).toBe('Web Development');
    expect(mapped.estimatedWeeks).toBe(10);
    expect(mapped.roadmap).toHaveLength(4);
  });
});
