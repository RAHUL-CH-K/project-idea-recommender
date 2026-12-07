import type {
  ProjectIdea,
  SimilarProjectMatch,
  UniquenessAnalysisResult,
  UniquenessSubmission,
} from '../types/index.ts';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'for', 'from', 'has',
  'have', 'how', 'in', 'into', 'is', 'it', 'its', 'of', 'on', 'or', 'our',
  'system', 'that', 'the', 'their', 'them', 'this', 'to', 'use', 'used', 'using',
  'via', 'we', 'which', 'with', 'will', 'students', 'student', 'project', 'build',
  'platform', 'application', 'based', 'data', 'user', 'users', 'help', 'helps',
]);

export function normalizeAndTokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function extractTopKeywords(text: string, limit = 12): string[] {
  const tokens = normalizeAndTokenize(text);
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word);
}

function buildTfIdfVectors(docsTokens: string[][]): Map<string, number>[] {
  const numDocs = docsTokens.length;
  const docFreq = new Map<string, number>();

  for (const tokens of docsTokens) {
    const unique = new Set(tokens);
    for (const term of unique) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  return docsTokens.map((tokens) => {
    const tf = new Map<string, number>();
    for (const term of tokens) {
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    const total = Math.max(1, tokens.length);
    for (const [term, count] of tf.entries()) {
      const df = docFreq.get(term) ?? 1;
      const idf = Math.log((numDocs + 1) / (df + 1)) + 1;
      vec.set(term, (count / total) * idf);
    }
    return vec;
  });
}

function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>,
): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const val of a.values()) normA += val * val;
  for (const val of b.values()) normB += val * val;

  if (normA === 0 || normB === 0) return 0;

  for (const [term, valA] of a.entries()) {
    const valB = b.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }

  return Math.min(1, Math.max(0, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

export function analyzeProjectUniqueness(
  submission: UniquenessSubmission,
  catalog: ProjectIdea[],
): UniquenessAnalysisResult {
  const submittedFullText = [
    submission.title,
    submission.problemStatement,
    submission.proposedSolution,
    submission.domain,
    ...submission.technologies,
    ...submission.keyFeatures,
  ].join(' ');

  const submittedFullTokens = normalizeAndTokenize(submittedFullText);
  const submittedProblemTokens = normalizeAndTokenize(submission.problemStatement);

  const catalogFullDocs = catalog.map((p) =>
    normalizeAndTokenize(
      [
        p.title,
        p.summary,
        p.problemStatement,
        p.proposedSolution,
        p.domain,
        ...p.technologies,
        ...p.requiredSkills,
      ].join(' '),
    ),
  );

  const catalogProblemDocs = catalog.map((p) =>
    normalizeAndTokenize(p.problemStatement),
  );

  const fullVectors = buildTfIdfVectors([submittedFullTokens, ...catalogFullDocs]);
  const problemVectors = buildTfIdfVectors([
    submittedProblemTokens,
    ...catalogProblemDocs,
  ]);

  const submittedFullVec = fullVectors[0];
  const submittedProblemVec = problemVectors[0];
  const submittedTechSet = new Set(
    submission.technologies.map((t) => t.trim().toLowerCase()).filter(Boolean),
  );
  const submittedKeywordSet = new Set(submittedFullTokens);

  const matches: SimilarProjectMatch[] = catalog.map((project, idx) => {
    const textCosine = cosineSimilarity(submittedFullVec, fullVectors[idx + 1]);
    const problemCosine = cosineSimilarity(
      submittedProblemVec,
      problemVectors[idx + 1],
    );

    const projectTechs = Array.from(
      new Set([...project.technologies, ...project.requiredSkills]),
    );
    const matchingTechnologies = projectTechs.filter((tech) =>
      submittedTechSet.has(tech.trim().toLowerCase()),
    );

    const unionTechCount = new Set([
      ...submittedTechSet,
      ...projectTechs.map((t) => t.trim().toLowerCase()),
    ]).size;

    const techOverlapRatio =
      unionTechCount > 0 ? matchingTechnologies.length / unionTechCount : 0;

    const domainBonus =
      submission.domain && project.domain === submission.domain ? 0.08 : 0;

    const combined =
      textCosine * 0.55 +
      problemCosine * 0.25 +
      techOverlapRatio * 0.15 +
      domainBonus;

    const overallSimilarity = Math.min(100, Math.round(combined * 100));
    const problemSimilarity = Math.min(100, Math.round(problemCosine * 100));
    const techOverlapPercent = Math.min(100, Math.round(techOverlapRatio * 100));

    const projectTokenSet = new Set(catalogFullDocs[idx]);
    const matchedKeywords = Array.from(submittedKeywordSet)
      .filter((kw) => projectTokenSet.has(kw))
      .slice(0, 6);

    return {
      projectId: project.id,
      title: project.title,
      domain: project.domain,
      difficulty: project.difficulty,
      overallSimilarity,
      problemSimilarity,
      techOverlapPercent,
      matchingTechnologies,
      matchedKeywords,
    };
  });

  matches.sort((a, b) => b.overallSimilarity - a.overallSimilarity);
  const topMatches = matches.slice(0, 5);
  const topScore = topMatches[0]?.overallSimilarity ?? 0;
  const uniquenessScorePercent = Math.max(0, 100 - topScore);

  const verdict: UniquenessAnalysisResult['verdict'] =
    topScore >= 60
      ? 'High Overlap'
      : topScore >= 35
        ? 'Moderately Unique'
        : 'Highly Original';

  const topMatchKeywordSet = new Set(
    topMatches.flatMap((m) => m.matchedKeywords),
  );
  const uniqueKeywords = extractTopKeywords(submittedFullText, 14).filter(
    (kw) => !topMatchKeywordSet.has(kw),
  );

  const uniqueAspects: string[] = [];
  if (uniqueKeywords.length > 0) {
    uniqueAspects.push(
      `Distinctive problem/solution terms not shared by top catalog matches: ${uniqueKeywords.slice(0, 6).join(', ')}`,
    );
  }
  const topMatchTechs = new Set(
    topMatches.flatMap((m) => m.matchingTechnologies.map((t) => t.toLowerCase())),
  );
  const uniqueTechs = submission.technologies.filter(
    (t) => !topMatchTechs.has(t.trim().toLowerCase()),
  );
  if (uniqueTechs.length > 0) {
    uniqueAspects.push(`Distinct technology choices: ${uniqueTechs.join(', ')}`);
  }
  if (submission.keyFeatures.length > 0) {
    uniqueAspects.push(
      `Proposed feature focus: ${submission.keyFeatures.slice(0, 3).join(' · ')}`,
    );
  }

  const matchingTechnologies = Array.from(
    new Set(topMatches.flatMap((m) => m.matchingTechnologies)),
  );

  const originalitySuggestions: string[] = [];
  if (topScore >= 50 && topMatches[0]) {
    originalitySuggestions.push(
      `Differentiate clearly from "${topMatches[0].title}" by narrowing your target user group or evaluation metric.`,
    );
  }
  if (submission.keyFeatures.length < 3) {
    originalitySuggestions.push(
      'Specify 3+ concrete, measurable differentiator features (e.g., offline sync, explainability overlays, or real-time alerts).',
    );
  }
  if ((topMatches[0]?.problemSimilarity ?? 0) >= 40) {
    originalitySuggestions.push(
      'Refine your problem statement to highlight an underserved edge case or domain constraint not addressed by existing projects.',
    );
  }
  if (originalitySuggestions.length === 0) {
    originalitySuggestions.push(
      'Your concept shows strong differentiation; define quantitative benchmarks early to validate your unique contribution.',
    );
  }

  return {
    overallSimilarityPercent: topScore,
    uniquenessScorePercent,
    verdict,
    similarProjects: topMatches,
    matchingTechnologies,
    uniqueAspects,
    originalitySuggestions,
  };
}
