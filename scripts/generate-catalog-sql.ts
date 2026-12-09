import fs from 'node:fs';
import path from 'node:path';
import { EXPANDED_PROJECTS } from '../src/data/expandedProjects.ts';

function sqlEscape(value: string): string {
  return value.replace(/'/g, "''");
}

function sqlTextArray(items: string[]): string {
  const escaped = items.map((item) => `'${sqlEscape(item)}'`).join(', ');
  return `ARRAY[${escaped}]::text[]`;
}

const lines: string[] = [
  '-- ============================================================================',
  '-- 002_expand_200_projects.sql',
  '-- Idempotent expansion of public.projects to 200+ distinct projects across 30 domains.',
  '-- Safe to re-run: inserts only rows whose normalized title does not already exist.',
  '-- Preserves existing rows, IDs, foreign keys, and RLS policies.',
  '-- ============================================================================',
  '',
  'CREATE INDEX IF NOT EXISTS idx_projects_domain ON public.projects (project_domain);',
  'CREATE INDEX IF NOT EXISTS idx_projects_difficulty ON public.projects (difficulty);',
  'CREATE INDEX IF NOT EXISTS idx_projects_title_lower ON public.projects (lower(trim(title)));',
  '',
];

for (const project of EXPANDED_PROJECTS) {
  const title = sqlEscape(project.title);
  const domain = sqlEscape(project.domain);
  const problem = sqlEscape(project.problemStatement);
  const solution = sqlEscape(project.proposedSolution);
  const description = sqlEscape(project.summary);
  const difficulty = sqlEscape(project.difficulty);
  const technologies = sqlTextArray(project.technologies);
  const requiredSkills = sqlTextArray(project.requiredSkills);

  lines.push(
    `INSERT INTO public.projects (title, project_domain, problem_statement, proposed_solution, description, difficulty, technologies, required_skills)`,
  );
  lines.push(
    `SELECT '${title}', '${domain}', '${problem}', '${solution}', '${description}', '${difficulty}', ${technologies}, ${requiredSkills}`,
  );
  lines.push(
    `WHERE NOT EXISTS (SELECT 1 FROM public.projects p WHERE lower(trim(p.title)) = lower(trim('${title}')));`,
  );
  lines.push('');
}

const outPath = path.resolve('supabase/migrations/002_expand_200_projects.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} with ${EXPANDED_PROJECTS.length} idempotent project inserts.`);
