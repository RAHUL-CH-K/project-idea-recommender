import { describe, expect, it } from 'vitest';
import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, SEED_PROJECTS } from './seedData.ts';

describe('Expanded Project Catalog Integrity (200+ Projects)', () => {
  it('contains at least 200 unique projects with zero duplicate normalized titles', () => {
    expect(SEED_PROJECTS.length).toBeGreaterThanOrEqual(200);

    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();

    for (const project of SEED_PROJECTS) {
      expect(seenIds.has(project.id)).toBe(false);
      seenIds.add(project.id);

      const normalizedTitle = project.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      expect(normalizedTitle.length).toBeGreaterThan(3);
      expect(seenTitles.has(normalizedTitle)).toBe(false);
      seenTitles.add(normalizedTitle);
    }
  });

  it('covers all 30 target domains and all 5 difficulty tiers with complete metadata', () => {
    const domainCounts = new Map<string, number>();
    const difficultyCounts = new Map<string, number>();

    for (const project of SEED_PROJECTS) {
      domainCounts.set(project.domain, (domainCounts.get(project.domain) ?? 0) + 1);
      difficultyCounts.set(project.difficulty, (difficultyCounts.get(project.difficulty) ?? 0) + 1);

      expect(project.summary.trim().length).toBeGreaterThan(10);
      expect(project.problemStatement.trim().length).toBeGreaterThan(10);
      expect(project.proposedSolution.trim().length).toBeGreaterThan(10);
      expect(project.requiredSkills.length).toBeGreaterThan(0);
      expect(project.technologies.length).toBeGreaterThan(0);
      expect(project.roadmap.length).toBeGreaterThanOrEqual(3);
    }

    for (const domain of PROJECT_DOMAINS) {
      expect(domainCounts.get(domain) ?? 0).toBeGreaterThanOrEqual(6);
    }
    for (const difficulty of DIFFICULTY_LEVELS) {
      expect(difficultyCounts.get(difficulty) ?? 0).toBeGreaterThan(0);
    }
  });
});
