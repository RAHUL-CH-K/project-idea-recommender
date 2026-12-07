import type { ProjectIdea, ResearchPaperItem } from '../types/index.ts';
import { normalizeAndTokenize } from './uniquenessEngine.ts';

export interface RankedResearchPaper extends ResearchPaperItem {
  relevanceScore: number;
  whyRelevant: string;
  supportedComponent: string;
  keyConcepts: string[];
}

export function rankResearchPapersForProject(
  papers: ResearchPaperItem[],
  project: ProjectIdea,
): RankedResearchPaper[] {
  const projectTokens = new Set(
    normalizeAndTokenize(
      [
        project.title,
        project.summary,
        project.problemStatement,
        project.proposedSolution,
        ...project.technologies,
        ...project.requiredSkills,
      ].join(' '),
    ),
  );

  const techLower = project.technologies.map((t) => t.toLowerCase());

  return papers.map((paper) => {
    const paperTokens = normalizeAndTokenize(
      `${paper.title} ${paper.abstract} ${paper.projectDomain}`,
    );
    const sharedTokens = Array.from(new Set(paperTokens)).filter((t) =>
      projectTokens.has(t),
    );

    const exactDomainMatch =
      paper.projectDomain.trim().toLowerCase() === project.domain.trim().toLowerCase();

    const domainPoints = exactDomainMatch ? 45 : 10;
    const keywordPoints = Math.min(45, sharedTokens.length * 9);
    const recencyPoints =
      paper.publishedYear && paper.publishedYear >= 2022
        ? 10
        : paper.publishedYear && paper.publishedYear >= 2019
          ? 6
          : 3;

    const relevanceScore = Math.min(100, domainPoints + keywordPoints + recencyPoints);

    const whyRelevant = exactDomainMatch
      ? sharedTokens.length > 0
        ? `Directly aligned with ${project.domain} and shares concepts (${sharedTokens.slice(0, 4).join(', ')}).`
        : `Foundational ${project.domain} literature for framing your methodology and evaluation.`
      : sharedTokens.length > 0
        ? `Cross-domain methodological reference sharing ${sharedTokens.slice(0, 4).join(', ')}.`
        : `Provides broader academic context in ${paper.projectDomain}.`;

    const lowerPaper = `${paper.title} ${paper.abstract}`.toLowerCase();
    let supportedComponent = 'Problem framing & evaluation methodology';
    if (lowerPaper.includes('retrieval') || lowerPaper.includes('rag') || lowerPaper.includes('llm')) {
      supportedComponent = 'AI/NLP pipeline & retrieval grounding';
    } else if (lowerPaper.includes('knowledge tracing') || lowerPaper.includes('learning path')) {
      supportedComponent = 'Personalization, learner modeling & recommendation logic';
    } else if (lowerPaper.includes('tinyml') || lowerPaper.includes('microcontroller')) {
      supportedComponent = 'Edge inference & embedded deployment';
    } else if (lowerPaper.includes('accessibility') || lowerPaper.includes('pwa')) {
      supportedComponent = 'Frontend accessibility & mobile UX';
    } else if (techLower.some((t) => lowerPaper.includes(t))) {
      supportedComponent = 'Core technical stack & architecture design';
    }

    const keyConcepts =
      sharedTokens.length > 0
        ? sharedTokens.slice(0, 4)
        : normalizeAndTokenize(paper.title).slice(0, 4);

    return {
      ...paper,
      relevanceScore,
      whyRelevant,
      supportedComponent,
      keyConcepts,
    };
  });
}
