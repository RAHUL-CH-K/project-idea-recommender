import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classifyGeminiError, createProductionApiRouter, parseGitHubRepoSlug } from './apiRouter.ts';

interface InvokeResult {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Record<string, unknown>;
}

async function invokeRouter(
  method: string,
  url: string,
  options: { headers?: Record<string, string>; body?: unknown } = {},
): Promise<InvokeResult> {
  const app = express();
  app.use((req, _res, next) => {
    if (options.body !== undefined) {
      req.body = options.body;
    }
    next();
  });
  app.use('/api/v1', createProductionApiRouter('vitest'));

  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new EventEmitter() as express.Request;
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { ...options.headers };
    req.socket = socket as unknown as express.Request['socket'];

    const headers: Record<string, string | string[] | undefined> = {};
    let rawBody = '';
    const res = new EventEmitter() as express.Response;
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (name: string, value: string | number | readonly string[]) => {
      headers[name.toLowerCase()] = Array.isArray(value) ? [...value] : String(value);
      return res;
    };
    res.getHeader = (name: string) => headers[name.toLowerCase()];
    res.removeHeader = (name: string) => {
      delete headers[name.toLowerCase()];
    };
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.json = (payload: unknown) => {
      rawBody = JSON.stringify(payload);
      headers['content-type'] = 'application/json';
      resolve({
        status: res.statusCode,
        headers,
        body: payload as Record<string, unknown>,
      });
      return res;
    };
    res.end = (chunk?: unknown) => {
      if (chunk) rawBody += String(chunk);
      resolve({
        status: res.statusCode,
        headers,
        body: rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {},
      });
      return res;
    };

    app(req, res, (err?: unknown) => {
      if (err) reject(err);
    });
  });
}

describe('apiRouter', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('returns health status with security headers', async () => {
    const res = await invokeRouter('GET', '/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.runtime).toBe('vitest');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  it('returns public project catalog fallback', async () => {
    const res = await invokeRouter('GET', '/api/v1/public/projects');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.projects)).toBe(true);
    expect((res.body.projects as unknown[]).length).toBeGreaterThan(0);
  });

  it('rejects unauthenticated AI guidance requests with 401', async () => {
    const res = await invokeRouter('POST', '/api/v1/ai/project-guidance', {
      body: {},
    });
    expect(res.status).toBe(401);
  });

  it('rejects invalid Supabase session tokens with 401', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Invalid JWT' }), { status: 401 }),
    );

    const res = await invokeRouter('POST', '/api/v1/ai/project-guidance', {
      headers: { authorization: 'Bearer bad-token' },
      body: {},
    });
    expect(res.status).toBe(401);
  });

  it('returns 503 when GEMINI_API_KEY is missing after valid auth', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';
    delete process.env.GEMINI_API_KEY;
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'user-123' }), { status: 200 }),
    );

    const res = await invokeRouter('POST', '/api/v1/ai/project-guidance', {
      headers: { authorization: 'Bearer valid-token' },
      body: { project: { title: 'Test Project' }, student: {} },
    });
    expect(res.status).toBe(503);
    expect(res.headers['x-ratelimit-limit']).toBe('20');
  });

  it('validates project-guidance and uniqueness-insights payloads (400 & 401)', async () => {
    const unauthUniq = await invokeRouter('POST', '/api/v1/ai/uniqueness-insights', {
      body: {},
    });
    expect(unauthUniq.status).toBe(401);

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';
    process.env.GEMINI_API_KEY = 'test-key-placeholder';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify({ id: 'user-payload-check' }), { status: 200 }),
    );

    const badGuidance = await invokeRouter('POST', '/api/v1/ai/project-guidance', {
      headers: { authorization: 'Bearer valid-token' },
      body: { project: { title: '' } },
    });
    expect(badGuidance.status).toBe(400);

    const badUniqueness = await invokeRouter('POST', '/api/v1/ai/uniqueness-insights', {
      headers: { authorization: 'Bearer valid-token' },
      body: { submission: { title: 'A' } },
    });
    expect(badUniqueness.status).toBe(400);
  });

  it('validates enma-plan and enma-chat auth, credentials, and payloads', async () => {
    const unauthPlan = await invokeRouter('POST', '/api/v1/ai/enma-plan', { body: {} });
    expect(unauthPlan.status).toBe(401);

    const unauthChat = await invokeRouter('POST', '/api/v1/ai/enma-chat', { body: {} });
    expect(unauthChat.status).toBe(401);

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';
    delete process.env.GEMINI_API_KEY;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify({ id: 'user-enma-check' }), { status: 200 }),
    );

    const noCredPlan = await invokeRouter('POST', '/api/v1/ai/enma-plan', {
      headers: { authorization: 'Bearer valid-token' },
      body: { project: { title: 'Test' }, student: {} },
    });
    expect(noCredPlan.status).toBe(503);

    const noCredChat = await invokeRouter('POST', '/api/v1/ai/enma-chat', {
      headers: { authorization: 'Bearer valid-token' },
      body: { message: 'How do I start?' },
    });
    expect(noCredChat.status).toBe(503);

    process.env.GEMINI_API_KEY = 'test-key-placeholder';

    const badPlan = await invokeRouter('POST', '/api/v1/ai/enma-plan', {
      headers: { authorization: 'Bearer valid-token' },
      body: { project: {} },
    });
    expect(badPlan.status).toBe(400);

    const badChat = await invokeRouter('POST', '/api/v1/ai/enma-chat', {
      headers: { authorization: 'Bearer valid-token' },
      body: { message: 'a' },
    });
    expect(badChat.status).toBe(400);
  });

  it('classifies Gemini errors accurately', () => {
    expect(
      classifyGeminiError(new SyntaxError('Unexpected token'), 'gemini-3.5-flash-lite')
        .status,
    ).toBe(502);
    expect(
      classifyGeminiError(new Error('401 API_KEY_INVALID'), 'gemini-3.5-flash-lite')
        .status,
    ).toBe(401);
    expect(
      classifyGeminiError(new Error('404 NOT_FOUND'), 'gemini-3.5-flash-lite').status,
    ).toBe(404);
    expect(
      classifyGeminiError(new Error('429 RESOURCE_EXHAUSTED'), 'gemini-3.5-flash-lite')
        .status,
    ).toBe(429);
    expect(
      classifyGeminiError(new Error('fetch failed ENOTFOUND'), 'gemini-3.5-flash-lite')
        .status,
    ).toBe(503);
  });

  it('parses valid GitHub repository slugs and rejects invalid inputs', () => {
    expect(parseGitHubRepoSlug('RAHUL-CH-K/project-idea-recommender')).toEqual({
      owner: 'RAHUL-CH-K',
      repo: 'project-idea-recommender',
    });
    expect(parseGitHubRepoSlug('https://github.com/RAHUL-CH-K/project-idea-recommender.git')).toEqual({
      owner: 'RAHUL-CH-K',
      repo: 'project-idea-recommender',
    });
    expect(parseGitHubRepoSlug('https://gitlab.com/owner/repo')).toBeNull();
    expect(parseGitHubRepoSlug('not a repo')).toBeNull();
  });

  it('requires auth and valid repo slug on /api/v1/github/analyze and returns observed evidence', async () => {
    const unauth = await invokeRouter('POST', '/api/v1/github/analyze', {
      body: { repo: 'owner/repo' },
    });
    expect(unauth.status).toBe(401);

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';

    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'user-github-check' }), { status: 200 }),
    );

    const badSlug = await invokeRouter('POST', '/api/v1/github/analyze', {
      headers: { authorization: 'Bearer valid-token' },
      body: { repo: 'invalid-input' },
    });
    expect(badSlug.status).toBe(400);

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'user-github-check' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            full_name: 'owner/demo-repo',
            description: 'Demo repository',
            html_url: 'https://github.com/owner/demo-repo',
            stargazers_count: 12,
            forks_count: 3,
            open_issues_count: 1,
            default_branch: 'main',
            license: { name: 'MIT License' },
            topics: ['react', 'typescript'],
            updated_at: '2026-12-01T00:00:00Z',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ TypeScript: 8000, CSS: 2000 }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            { name: 'README.md', type: 'file' },
            { name: 'package.json', type: 'file' },
            { name: 'tests', type: 'dir' },
          ]),
          { status: 200 },
        ),
      );

    const ok = await invokeRouter('POST', '/api/v1/github/analyze', {
      headers: { authorization: 'Bearer valid-token' },
      body: { repo: 'owner/demo-repo' },
    });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({
      repository: { fullName: 'owner/demo-repo' },
      evidence: { rootFilesCount: 3, completenessScore: 67 },
    });
  });
});
