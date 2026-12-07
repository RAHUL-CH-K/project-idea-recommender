import { describe, expect, it } from 'vitest';
import { rankResearchPapersForProject } from './researchPaperMatcher.ts';
import type { ProjectIdea, ResearchPaperItem } from '../types/index.ts';

const project: ProjectIdea = {
  id: 'p1',
  title: 'Knowledge Tracing Adaptive Tutor',
  domain: 'Education',
  difficulty: 'Intermediate',
  estimatedWeeks: 10,
  teamSize: 'Team of 2',
  summary: 'Track student mastery using knowledge tracing and RAG.',
  problemStatement: 'Learners need adaptive question sequencing.',
  proposedSolution: 'Combine deep knowledge tracing with LLM retrieval grounding.',
  uniqueSolution: 'Explainable mastery trajectories.',
  requiredSkills: ['Python', 'PyTorch'],
  technologies: ['PyTorch', 'FastAPI'],
  roadmap: [],
  academicFit: 'Education AI',
};

const papers: ResearchPaperItem[] = [
  {
    id: 1,
    title: 'A Survey of Knowledge Tracing: Models, Variants, and Applications',
    authors: 'Shuanghong Shen et al.',
    abstract: 'Comprehensive survey of knowledge tracing for adaptive learning.',
    projectDomain: 'Education',
    paperUrl: 'https://arxiv.org/abs/2105.15106',
    publishedYear: 2024,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    title: 'Benchmarking TinyML Systems',
    authors: 'Colby R. Banbury et al.',
    abstract: 'Embedded microcontroller inference benchmarks.',
    projectDomain: 'IoT',
    paperUrl: 'https://arxiv.org/abs/2003.04821',
    publishedYear: 2020,
    createdAt: '2026-01-01T00:00:00Z',
  },
];

describe('researchPaperMatcher', () => {
  it('scores domain-aligned and keyword-matching papers higher', () => {
    const ranked = rankResearchPapersForProject(papers, project).sort(
      (a, b) => b.relevanceScore - a.relevanceScore,
    );
    expect(ranked[0].id).toBe(1);
    expect(ranked[0].relevanceScore).toBeGreaterThan(ranked[1].relevanceScore);
    expect(ranked[0].supportedComponent).toContain('Personalization');
    expect(ranked[1].supportedComponent).toContain('Edge inference');
  });

  it('handles empty paper list', () => {
    expect(rankResearchPapersForProject([], project)).toEqual([]);
  });
});
