import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, SEED_PROJECTS } from '../src/data/seedData.ts';

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const item of a) {
    if (b.has(item)) inter += 1;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function auditCatalog(): void {
  const seenIds = new Set<string>();
  const seenTitles = new Map<string, string>();
  const errors: string[] = [];
  const domainCounts = new Map<string, number>();
  const difficultyCounts = new Map<string, number>();

  for (const domain of PROJECT_DOMAINS) {
    domainCounts.set(domain, 0);
  }
  for (const diff of DIFFICULTY_LEVELS) {
    difficultyCounts.set(diff, 0);
  }

  for (const project of SEED_PROJECTS) {
    if (seenIds.has(project.id)) {
      errors.push(`Duplicate project id: ${project.id}`);
    }
    seenIds.add(project.id);

    const norm = normalizeTitle(project.title);
    if (!norm) {
      errors.push(`Empty title for project ${project.id}`);
    } else if (seenTitles.has(norm)) {
      errors.push(`Duplicate normalized title "${project.title}" (conflicts with ${seenTitles.get(norm)})`);
    } else {
      seenTitles.set(norm, project.id);
    }

    if (!project.summary?.trim() || !project.problemStatement?.trim() || !project.proposedSolution?.trim()) {
      errors.push(`Missing narrative metadata on ${project.id}`);
    }
    if (!Array.isArray(project.requiredSkills) || project.requiredSkills.length === 0) {
      errors.push(`Missing requiredSkills on ${project.id}`);
    }
    if (!Array.isArray(project.technologies) || project.technologies.length === 0) {
      errors.push(`Missing technologies on ${project.id}`);
    }
    if (!Array.isArray(project.roadmap) || project.roadmap.length < 3) {
      errors.push(`Incomplete roadmap on ${project.id}`);
    }

    domainCounts.set(project.domain, (domainCounts.get(project.domain) ?? 0) + 1);
    difficultyCounts.set(project.difficulty, (difficultyCounts.get(project.difficulty) ?? 0) + 1);
  }

  // Pairwise near-duplicate title check
  const titleTokens = SEED_PROJECTS.map((p) => ({
    id: p.id,
    title: p.title,
    tokens: tokenize(p.title),
  }));
  const nearDuplicates: string[] = [];
  for (let i = 0; i < titleTokens.length; i += 1) {
    for (let j = i + 1; j < titleTokens.length; j += 1) {
      const sim = jaccard(titleTokens[i].tokens, titleTokens[j].tokens);
      if (sim >= 0.85) {
        nearDuplicates.push(
          `${titleTokens[i].id} ("${titleTokens[i].title}") <-> ${titleTokens[j].id} ("${titleTokens[j].title}") [${Math.round(sim * 100)}%]`,
        );
      }
    }
  }

  console.log(`Total Projects: ${SEED_PROJECTS.length}`);
  console.log(`Unique Normalized Titles: ${seenTitles.size}`);
  console.log(`Domains Covered (non-zero): ${Array.from(domainCounts.values()).filter((c) => c > 0).length}`);
  console.log('\nDifficulty Breakdown:');
  for (const [diff, count] of difficultyCounts.entries()) {
    console.log(`  - ${diff}: ${count}`);
  }
  console.log('\nDomain Breakdown:');
  for (const [domain, count] of domainCounts.entries()) {
    console.log(`  - ${domain}: ${count}`);
  }

  if (nearDuplicates.length > 0) {
    console.warn('\nNear-duplicate titles (>=85% token overlap):');
    for (const nd of nearDuplicates) console.warn(`  ! ${nd}`);
  }

  if (SEED_PROJECTS.length < 200) {
    errors.push(`Catalog has ${SEED_PROJECTS.length} projects; minimum required is 200.`);
  }

  if (errors.length > 0) {
    console.error('\nCatalog Audit FAILED:');
    for (const err of errors) console.error(`  x ${err}`);
    process.exit(1);
  }

  console.log('\nCatalog Audit PASSED.');
}

auditCatalog();
