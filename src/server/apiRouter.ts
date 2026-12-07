import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response, type Router } from 'express';
import { SEED_PROJECTS } from '../data/seedData.ts';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const aiRateBuckets = new Map<string, RateLimitBucket>();
const AI_RATE_WINDOW_MS = 60_000;
const AI_RATE_MAX_REQUESTS = 20;
const AI_RATE_MAX_BUCKETS = 5_000;

function pruneExpiredRateBuckets(now: number): void {
  if (aiRateBuckets.size < AI_RATE_MAX_BUCKETS) return;
  for (const [bucketKey, bucket] of aiRateBuckets.entries()) {
    if (now >= bucket.resetAt) {
      aiRateBuckets.delete(bucketKey);
    }
  }
}

function checkAiRateLimit(
  key: string,
  res: Response,
): boolean {
  const now = Date.now();
  pruneExpiredRateBuckets(now);
  const bucket = aiRateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    aiRateBuckets.set(key, { count: 1, resetAt: now + AI_RATE_WINDOW_MS });
    res.setHeader('X-RateLimit-Limit', String(AI_RATE_MAX_REQUESTS));
    res.setHeader('X-RateLimit-Remaining', String(AI_RATE_MAX_REQUESTS - 1));
    return true;
  }
  if (bucket.count >= AI_RATE_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('X-RateLimit-Limit', String(AI_RATE_MAX_REQUESTS));
    res.setHeader('X-RateLimit-Remaining', '0');
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return false;
  }
  bucket.count += 1;
  res.setHeader('X-RateLimit-Limit', String(AI_RATE_MAX_REQUESTS));
  res.setHeader(
    'X-RateLimit-Remaining',
    String(Math.max(0, AI_RATE_MAX_REQUESTS - bucket.count)),
  );
  return true;
}

export function classifyGeminiError(
  err: unknown,
  modelName: string,
): { status: number; detail: string } {
  if (err instanceof SyntaxError) {
    return {
      status: 502,
      detail: 'Gemini returned an unexpected response format. Please try generating again.',
    };
  }

  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      status: 401,
      detail:
        'Invalid or unauthorized Gemini API key. Check GEMINI_API_KEY in your server environment.',
    };
  }

  if (
    lower.includes('404') ||
    lower.includes('not_found') ||
    lower.includes('no longer available') ||
    lower.includes('is not found')
  ) {
    return {
      status: 404,
      detail: `Gemini model "${modelName}" is unavailable. Update GEMINI_MODEL to gemini-3.5-flash-lite.`,
    };
  }

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      detail:
        'Gemini API quota or rate limit exceeded. Please wait a moment and try again.',
    };
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return {
      status: 503,
      detail:
        'Network error while contacting the Gemini API. Check server internet connectivity and try again.',
    };
  }

  return {
    status: 502,
    detail: 'Gemini AI request failed. Please try again shortly.',
  };
}

async function verifySupabaseSessionFromHeader(
  req: Request,
  res: Response,
): Promise<string | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ detail: 'Authentication required for AI guidance.' });
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    res.status(401).json({ detail: 'Invalid authentication token.' });
    return null;
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    res.status(503).json({
      detail:
        'Supabase authentication verification is not configured on the server.',
    });
    return null;
  }

  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) {
      res.status(401).json({ detail: 'Invalid or expired Supabase session.' });
      return null;
    }
    const userData = (await userRes.json()) as { id?: string };
    return userData.id ?? 'authenticated-user';
  } catch {
    res.status(503).json({ detail: 'Unable to verify authentication session.' });
    return null;
  }
}

function getConfiguredGeminiCredentials(res: Response): {
  apiKey: string;
  modelName: string;
} | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (
    !geminiKey ||
    geminiKey === 'MY_GEMINI_API_KEY' ||
    geminiKey === 'YOUR_GEMINI_API_KEY'
  ) {
    res.status(503).json({
      detail:
        'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your server environment variables.',
    });
    return null;
  }
  const envModel = process.env.GEMINI_MODEL?.trim();
  const modelName =
    !envModel || envModel === 'gemini-2.5-flash'
      ? 'gemini-3.5-flash-lite'
      : envModel;
  return { apiKey: geminiKey, modelName };
}

export function createProductionApiRouter(runtimeLabel: string): Router {
  const api = express.Router();

  api.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Health check endpoint
  api.get('/health', (_req: Request, res: Response) => {
    const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    const geminiConfigured =
      Boolean(geminiKey) &&
      geminiKey !== 'MY_GEMINI_API_KEY' &&
      geminiKey !== 'YOUR_GEMINI_API_KEY';

    const supabaseConfigured = Boolean(
      (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim() &&
        (
          process.env.SUPABASE_ANON_KEY ||
          process.env.VITE_SUPABASE_ANON_KEY ||
          ''
        ).trim(),
    );

    res.json({
      status: 'ok',
      runtime: runtimeLabel,
      api_version: 'v1',
      gemini_configured: geminiConfigured,
      supabase_auth_configured: supabaseConfigured,
    });
  });

  // Public project preview catalog fallback
  api.get('/public/projects', (_req: Request, res: Response) => {
    res.json({
      projects: SEED_PROJECTS.map((p) => ({
        id: p.id,
        title: p.title,
        domain: p.domain,
        difficulty: p.difficulty,
        estimatedWeeks: p.estimatedWeeks,
        summary: p.summary,
        requiredSkills: p.requiredSkills,
      })),
    });
  });

  // Server-side Gemini AI Project Guidance & Tailored 6-Part Roadmap
  api.post('/ai/project-guidance', async (req: Request, res: Response) => {
    const userId = await verifySupabaseSessionFromHeader(req, res);
    if (!userId) return;

    if (!checkAiRateLimit(`guidance:${userId}`, res)) {
      res.status(429).json({
        detail: 'Too many AI guidance requests. Please wait a minute and try again.',
      });
      return;
    }

    const creds = getConfiguredGeminiCredentials(res);
    if (!creds) return;

    const body = req.body ?? {};
    const project = body.project;
    const student = body.student;
    if (
      !project ||
      typeof project.title !== 'string' ||
      project.title.trim().length < 2 ||
      !student
    ) {
      res.status(400).json({ detail: 'Project and student context are required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: creds.apiKey });
      const prompt = [
        'You are an academic computer science capstone advisor.',
        'Generate structured, practical, student-specific project guidance.',
        '',
        `Student Profile:`,
        `- Academic Year: ${String(student.academicYear || 'Not specified').slice(0, 40)}`,
        `- Department: ${String(student.department || 'Not specified').slice(0, 80)}`,
        `- Preferred Domain: ${String(student.preferredDomain || 'Not specified').slice(0, 60)}`,
        `- Difficulty Preference: ${String(student.difficultyPreference || 'Not specified').slice(0, 40)}`,
        `- Current Skills: ${Array.isArray(student.skills) && student.skills.length > 0 ? student.skills.slice(0, 30).join(', ') : 'None listed'}`,
        `- Interests: ${Array.isArray(student.interests) && student.interests.length > 0 ? student.interests.slice(0, 20).join(', ') : 'None listed'}`,
        '',
        `Project:`,
        `- Title: ${String(project.title).slice(0, 200)}`,
        `- Domain: ${String(project.domain ?? '').slice(0, 60)}`,
        `- Difficulty: ${String(project.difficulty ?? '').slice(0, 40)}`,
        `- Estimated Weeks: ${Number(project.estimatedWeeks ?? 10)}`,
        `- Problem Statement: ${String(project.problemStatement ?? '').slice(0, 1200)}`,
        `- Proposed Solution: ${String(project.proposedSolution ?? '').slice(0, 1200)}`,
        `- Required Skills: ${Array.isArray(project.requiredSkills) ? project.requiredSkills.slice(0, 25).join(', ') : ''}`,
        `- Technologies: ${Array.isArray(project.technologies) ? project.technologies.slice(0, 25).join(', ') : ''}`,
        `- Missing Skills for Student: ${Array.isArray(project.missingSkills) ? project.missingSkills.slice(0, 20).map((m: { skill?: string }) => m.skill).join(', ') : 'None'}`,
        '',
        'Return ONLY valid JSON matching this exact schema:',
        '{',
        '  "projectUnderstanding": {',
        '    "problemExplanation": "Clear 2-3 sentence explanation of the core problem",',
        '    "objectives": ["3 concrete academic/engineering objectives"],',
        '    "expectedOutcome": "Measurable final deliverable and impact"',
        '  },',
        '  "personalizedFitSummary": "2-3 sentence assessment tailored to the student\'s skills and gaps",',
        '  "skillGapPlan": [',
        '    { "skill": "string", "priority": "Core", "actionPlan": "concrete study + mini-exercise", "estimatedHours": 8 }',
        '  ],',
        '  "learningPlan": {',
        '    "topics": ["key topics to study"],',
        '    "learningOrder": ["step 1 -> step 2 -> step 3"],',
        '    "practiceExercises": ["hands-on practice tasks"],',
        '    "miniProjects": ["1-2 small warm-up prototypes"]',
        '  },',
        '  "technicalArchitecture": {',
        '    "frontend": "recommended frontend stack and state structure",',
        '    "backend": "recommended API/service architecture",',
        '    "database": "key tables, indexes, and storage design",',
        '    "apis": "key REST/RPC endpoints and contracts",',
        '    "aiMl": "AI/ML pipeline or algorithmic components",',
        '    "deployment": "recommended hosting and CI/CD setup"',
        '  },',
        '  "tailoredRoadmap": [',
        '    {',
        '      "phase": "Phase 01",',
        '      "title": "string",',
        '      "durationWeeks": 2,',
        '      "weeklyMilestones": ["Week 1: ...", "Week 2: ..."],',
        '      "objectives": ["string"],',
        '      "deliverables": ["string"],',
        '      "testingMilestones": ["specific verification/test goal"]',
        '    }',
        '  ],',
        '  "presentationPrep": {',
        '    "vivaQuestions": ["3 likely viva/oral exam questions"],',
        '    "defenseQuestions": ["3 technical architecture defense questions"],',
        '    "expectedDemo": "what to show live during evaluation",',
        '    "documentationChecklist": ["4 required report/repo docs"]',
        '  }',
        '}',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: creds.modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ detail: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const pu = (parsed.projectUnderstanding ?? {}) as Record<string, unknown>;
      const lp = (parsed.learningPlan ?? {}) as Record<string, unknown>;
      const ta = (parsed.technicalArchitecture ?? {}) as Record<string, unknown>;
      const pp = (parsed.presentationPrep ?? {}) as Record<string, unknown>;

      const architectureTips = [
        typeof ta.frontend === 'string' ? `Frontend: ${ta.frontend}` : '',
        typeof ta.backend === 'string' ? `Backend: ${ta.backend}` : '',
        typeof ta.database === 'string' ? `Database: ${ta.database}` : '',
        typeof ta.deployment === 'string' ? `Deployment: ${ta.deployment}` : '',
      ].filter(Boolean);

      const defenseChecklist = Array.isArray(pp.documentationChecklist)
        ? pp.documentationChecklist.filter((x): x is string => typeof x === 'string')
        : [];

      res.json({
        projectUnderstanding: {
          problemExplanation:
            typeof pu.problemExplanation === 'string' ? pu.problemExplanation : '',
          objectives: Array.isArray(pu.objectives) ? pu.objectives : [],
          expectedOutcome:
            typeof pu.expectedOutcome === 'string' ? pu.expectedOutcome : '',
        },
        personalizedFitSummary:
          typeof parsed.personalizedFitSummary === 'string'
            ? parsed.personalizedFitSummary
            : '',
        skillGapPlan: Array.isArray(parsed.skillGapPlan) ? parsed.skillGapPlan : [],
        learningPlan: {
          topics: Array.isArray(lp.topics) ? lp.topics : [],
          learningOrder: Array.isArray(lp.learningOrder) ? lp.learningOrder : [],
          practiceExercises: Array.isArray(lp.practiceExercises)
            ? lp.practiceExercises
            : [],
          miniProjects: Array.isArray(lp.miniProjects) ? lp.miniProjects : [],
        },
        technicalArchitecture: {
          frontend: typeof ta.frontend === 'string' ? ta.frontend : '',
          backend: typeof ta.backend === 'string' ? ta.backend : '',
          database: typeof ta.database === 'string' ? ta.database : '',
          apis: typeof ta.apis === 'string' ? ta.apis : '',
          aiMl: typeof ta.aiMl === 'string' ? ta.aiMl : '',
          deployment: typeof ta.deployment === 'string' ? ta.deployment : '',
        },
        tailoredRoadmap: Array.isArray(parsed.tailoredRoadmap)
          ? parsed.tailoredRoadmap
          : [],
        presentationPrep: {
          vivaQuestions: Array.isArray(pp.vivaQuestions) ? pp.vivaQuestions : [],
          defenseQuestions: Array.isArray(pp.defenseQuestions)
            ? pp.defenseQuestions
            : [],
          expectedDemo: typeof pp.expectedDemo === 'string' ? pp.expectedDemo : '',
          documentationChecklist: defenseChecklist,
        },
        architectureTips,
        defenseChecklist,
        modelUsed: creds.modelName,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const classified = classifyGeminiError(err, creds.modelName);
      res.status(classified.status).json({ detail: classified.detail });
    }
  });

  // Server-side Gemini AI Uniqueness & Differentiator Insights
  api.post('/ai/uniqueness-insights', async (req: Request, res: Response) => {
    const userId = await verifySupabaseSessionFromHeader(req, res);
    if (!userId) return;

    if (!checkAiRateLimit(`uniqueness:${userId}`, res)) {
      res.status(429).json({
        detail: 'Too many AI uniqueness requests. Please wait a minute and try again.',
      });
      return;
    }

    const creds = getConfiguredGeminiCredentials(res);
    if (!creds) return;

    const body = req.body ?? {};
    const submission = body.submission;
    const analysis = body.analysis;
    if (
      !submission ||
      typeof submission.title !== 'string' ||
      submission.title.trim().length < 2 ||
      !analysis
    ) {
      res
        .status(400)
        .json({ detail: 'Project submission and similarity analysis are required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: creds.apiKey });
      const topSimilar = Array.isArray(analysis.similarProjects)
        ? analysis.similarProjects
            .slice(0, 3)
            .map(
              (m: {
                title?: string;
                overallSimilarity?: number;
                matchingTechnologies?: string[];
              }) =>
                `- ${String(m.title ?? '').slice(0, 120)} (${Number(m.overallSimilarity ?? 0)}% similarity; shared tech: ${Array.isArray(m.matchingTechnologies) ? m.matchingTechnologies.slice(0, 10).join(', ') : 'none'})`,
            )
            .join('\n')
        : 'None';

      const prompt = [
        'You are an academic project reviewer evaluating an undergraduate project idea against an existing project catalog.',
        'Do NOT invent or recalculate similarity percentages—use only the deterministic scores provided.',
        'Note that originality assessments are AI estimates based on the provided description and catalog overlap, not definitive proof of uniqueness.',
        '',
        `Submitted Idea:`,
        `- Title: ${String(submission.title).slice(0, 200)}`,
        `- Domain: ${String(submission.domain ?? 'General').slice(0, 60)}`,
        `- Problem Statement: ${String(submission.problemStatement ?? '').slice(0, 1200)}`,
        `- Proposed Solution: ${String(submission.proposedSolution ?? '').slice(0, 1200)}`,
        `- Technologies: ${Array.isArray(submission.technologies) ? submission.technologies.slice(0, 20).join(', ') : ''}`,
        `- Key Features: ${Array.isArray(submission.keyFeatures) ? submission.keyFeatures.slice(0, 12).join(', ') : ''}`,
        '',
        `Deterministic TF-IDF & Cosine Similarity Findings:`,
        `- Overall Max Similarity: ${Number(analysis.overallSimilarityPercent ?? 0)}% (${String(analysis.verdict ?? '').slice(0, 40)})`,
        `- Top Existing Matches:\n${topSimilar}`,
        '',
        'Return ONLY valid JSON matching this schema:',
        '{',
        '  "overlapExplanation": "2-3 sentence explanation of why the idea overlaps or stands apart from existing catalog projects",',
        '  "feasibility": "1-2 sentence assessment of technical feasibility within a semester timeline",',
        '  "complexity": "Beginner | Intermediate | Advanced — with 1 short sentence explaining scope",',
        '  "learningValue": "1-2 sentences on core engineering skills and concepts the student will gain",',
        '  "originalityPotential": "1-2 sentence estimate of novelty potential (clearly framed as an estimate)",',
        '  "practicalUsefulness": "1-2 sentences on real-world or academic utility",',
        '  "recommendedTechnologies": ["3-6 concrete technologies/libraries suited to build this"],',
        '  "differentiators": ["3 concrete technical or domain differentiators the student can highlight"],',
        '  "originalityImprovements": ["3 actionable improvements to make the project more novel and defensible"]',
        '}',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: creds.modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ detail: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({
        overlapExplanation:
          typeof parsed.overlapExplanation === 'string' ? parsed.overlapExplanation : '',
        feasibility: typeof parsed.feasibility === 'string' ? parsed.feasibility : '',
        complexity: typeof parsed.complexity === 'string' ? parsed.complexity : '',
        learningValue: typeof parsed.learningValue === 'string' ? parsed.learningValue : '',
        originalityPotential:
          typeof parsed.originalityPotential === 'string' ? parsed.originalityPotential : '',
        practicalUsefulness:
          typeof parsed.practicalUsefulness === 'string' ? parsed.practicalUsefulness : '',
        recommendedTechnologies: Array.isArray(parsed.recommendedTechnologies)
          ? parsed.recommendedTechnologies.filter((x): x is string => typeof x === 'string')
          : [],
        differentiators: Array.isArray(parsed.differentiators)
          ? parsed.differentiators
          : [],
        originalityImprovements: Array.isArray(parsed.originalityImprovements)
          ? parsed.originalityImprovements
          : [],
        modelUsed: creds.modelName,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const classified = classifyGeminiError(err, creds.modelName);
      res.status(classified.status).json({ detail: classified.detail });
    }
  });

  return api;
}
