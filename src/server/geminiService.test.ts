import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const generateContentMock = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

import {
  classifyGeminiServiceError,
  DEFAULT_GEMINI_MODEL,
  GeminiServiceError,
  generateGeminiJson,
  generateGeminiText,
  getGeminiConfigStatus,
  resetGeminiClientCache,
  resolveGeminiModelName,
} from './geminiService.ts';

describe('geminiService', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    resetGeminiClientCache();
    generateContentMock.mockReset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;

    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  });

  it('validates configuration safely without exposing secrets', () => {
    expect(getGeminiConfigStatus()).toMatchObject({
      configured: false,
      model: DEFAULT_GEMINI_MODEL,
    });

    process.env.GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY';
    expect(getGeminiConfigStatus().configured).toBe(false);

    process.env.GEMINI_API_KEY = 'valid-test-key-123';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';
    expect(resolveGeminiModelName()).toBe(DEFAULT_GEMINI_MODEL);
    expect(getGeminiConfigStatus()).toEqual({
      configured: true,
      model: DEFAULT_GEMINI_MODEL,
    });
  });

  it('classifies invalid key, rate limit, quota, timeout, network, and malformed errors', () => {
    expect(classifyGeminiServiceError(new Error('401 API_KEY_INVALID'), 'm')).toMatchObject({
      status: 401,
      code: 'GEMINI_INVALID_KEY',
      retryable: false,
    });
    expect(classifyGeminiServiceError(new Error('404 NOT_FOUND'), 'm')).toMatchObject({
      status: 404,
      code: 'GEMINI_MODEL_UNAVAILABLE',
      retryable: false,
    });
    expect(classifyGeminiServiceError(new Error('insufficient_quota exceeded'), 'm')).toMatchObject({
      status: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      retryable: false,
    });
    expect(
      classifyGeminiServiceError({ message: '429 rate limit', retryAfter: 12 }, 'm'),
    ).toMatchObject({
      status: 429,
      code: 'GEMINI_RATE_LIMITED',
      retryable: true,
      retryAfterSeconds: 12,
    });
    expect(classifyGeminiServiceError(new Error('Request timed out'), 'm')).toMatchObject({
      status: 504,
      code: 'GEMINI_TIMEOUT',
      retryable: true,
    });
    expect(classifyGeminiServiceError(new Error('fetch failed ENOTFOUND'), 'm')).toMatchObject({
      status: 503,
      code: 'GEMINI_NETWORK_ERROR',
      retryable: true,
    });
    expect(classifyGeminiServiceError(new SyntaxError('Bad JSON'), 'm')).toMatchObject({
      status: 502,
      code: 'GEMINI_MALFORMED_RESPONSE',
      retryable: true,
    });
  });

  it('fails fast with GEMINI_NOT_CONFIGURED when key is missing', async () => {
    await expect(generateGeminiText({ prompt: 'Hello' })).rejects.toMatchObject({
      status: 503,
      code: 'GEMINI_NOT_CONFIGURED',
      retryable: false,
    });
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it('does not retry permanent invalid-key errors', async () => {
    process.env.GEMINI_API_KEY = 'bad-key';
    generateContentMock.mockRejectedValueOnce(new Error('401 API_KEY_INVALID'));

    await expect(
      generateGeminiText({ prompt: 'Test', maxRetries: 2 }),
    ).rejects.toBeInstanceOf(GeminiServiceError);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });

  it('retries transient network errors up to maxRetries and succeeds on recovery', async () => {
    process.env.GEMINI_API_KEY = 'valid-key';
    generateContentMock
      .mockRejectedValueOnce(new Error('fetch failed ECONNRESET'))
      .mockResolvedValueOnce({ text: '{"ok":true,"items":["a"]}' });

    const res = await generateGeminiJson<{ ok: boolean; items: string[] }>({
      prompt: 'Return json',
      maxRetries: 1,
    });
    expect(res.data).toEqual({ ok: true, items: ['a'] });
    expect(res.attempts).toBe(2);
    expect(res.correlationId.length).toBeGreaterThan(8);
  });

  it('throws GEMINI_MALFORMED_RESPONSE on non-JSON output from generateGeminiJson', async () => {
    process.env.GEMINI_API_KEY = 'valid-key';
    generateContentMock.mockResolvedValueOnce({ text: 'not valid json at all' });

    await expect(
      generateGeminiJson({ prompt: 'Return json', maxRetries: 0 }),
    ).rejects.toMatchObject({
      status: 502,
      code: 'GEMINI_MALFORMED_RESPONSE',
    });
  });
});
