import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export type GeminiErrorCode =
  | 'GEMINI_NOT_CONFIGURED'
  | 'GEMINI_INVALID_KEY'
  | 'GEMINI_MODEL_UNAVAILABLE'
  | 'GEMINI_RATE_LIMITED'
  | 'GEMINI_QUOTA_EXCEEDED'
  | 'GEMINI_TIMEOUT'
  | 'GEMINI_NETWORK_ERROR'
  | 'GEMINI_MALFORMED_RESPONSE'
  | 'GEMINI_UPSTREAM_ERROR';

export interface GeminiConfigStatus {
  configured: boolean;
  model: string;
  reason?: string;
}

export interface GeminiStructuredError {
  status: number;
  code: GeminiErrorCode;
  detail: string;
  retryable: boolean;
  retryAfterSeconds?: number;
  correlationId: string;
}

export class GeminiServiceError extends Error {
  readonly status: number;
  readonly code: GeminiErrorCode;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
  readonly correlationId: string;

  constructor(info: GeminiStructuredError) {
    super(info.detail);
    this.name = 'GeminiServiceError';
    this.status = info.status;
    this.code = info.code;
    this.retryable = info.retryable;
    this.retryAfterSeconds = info.retryAfterSeconds;
    this.correlationId = info.correlationId;
  }
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 25_000;
const MAX_TRANSIENT_RETRIES = 2;
const BASE_BACKOFF_MS = 350;

const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GEMINI_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'REPLACE_ME',
  'CHANGEME',
]);

let cachedClientKey: string | null = null;
let cachedClient: GoogleGenAI | null = null;

export function resolveGeminiModelName(rawModel = process.env.GEMINI_MODEL): string {
  const trimmed = rawModel?.trim() ?? '';
  if (!trimmed || trimmed === 'gemini-2.5-flash') {
    return DEFAULT_GEMINI_MODEL;
  }
  return trimmed;
}

export function getGeminiConfigStatus(): GeminiConfigStatus {
  const rawKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  const model = resolveGeminiModelName();

  if (!rawKey || PLACEHOLDER_KEYS.has(rawKey)) {
    return {
      configured: false,
      model,
      reason:
        'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your server environment variables.',
    };
  }

  return {
    configured: true,
    model,
  };
}

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (cachedClient && cachedClientKey === apiKey) {
    return cachedClient;
  }
  cachedClient = new GoogleGenAI({ apiKey });
  cachedClientKey = apiKey;
  return cachedClient;
}

/** Reset cached client (intended for unit tests when env changes). */
export function resetGeminiClientCache(): void {
  cachedClient = null;
  cachedClientKey = null;
}

function extractRetryAfterSeconds(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  const headers = record.headers as Record<string, unknown> | undefined;
  const rawHeader =
    (typeof record.retryAfter === 'number' || typeof record.retryAfter === 'string'
      ? record.retryAfter
      : undefined) ??
    headers?.['retry-after'] ??
    headers?.['Retry-After'];

  if (typeof rawHeader === 'number' && Number.isFinite(rawHeader) && rawHeader > 0) {
    return Math.ceil(rawHeader);
  }
  if (typeof rawHeader === 'string') {
    const parsed = Number(rawHeader.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.ceil(parsed);
    }
  }
  return undefined;
}

export function classifyGeminiServiceError(
  err: unknown,
  modelName: string,
  correlationId: string = crypto.randomUUID(),
): GeminiStructuredError {
  if (err instanceof GeminiServiceError) {
    return {
      status: err.status,
      code: err.code,
      detail: err.message,
      retryable: err.retryable,
      retryAfterSeconds: err.retryAfterSeconds,
      correlationId: err.correlationId,
    };
  }

  if (err instanceof SyntaxError) {
    return {
      status: 502,
      code: 'GEMINI_MALFORMED_RESPONSE',
      detail: 'Gemini returned an unexpected response format. Please try generating again.',
      retryable: true,
      correlationId,
    };
  }

  const rawMessage =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && typeof (err as { message?: unknown }).message === 'string'
        ? (err as { message: string }).message
        : String(err ?? '');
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
      code: 'GEMINI_INVALID_KEY',
      detail:
        'Invalid or unauthorized Gemini API key. Check GEMINI_API_KEY in your server environment.',
      retryable: false,
      correlationId,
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
      code: 'GEMINI_MODEL_UNAVAILABLE',
      detail: `Gemini model "${modelName}" is unavailable. Update GEMINI_MODEL to ${DEFAULT_GEMINI_MODEL}.`,
      retryable: false,
      correlationId,
    };
  }

  if (
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('insufficient_quota')
  ) {
    return {
      status: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      detail: 'Gemini API quota has been exhausted. Check billing/quota limits or try again later.',
      retryable: false,
      retryAfterSeconds: extractRetryAfterSeconds(err),
      correlationId,
    };
  }

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      code: 'GEMINI_RATE_LIMITED',
      detail: 'Gemini API rate limit reached. Please wait a moment and try again.',
      retryable: true,
      retryAfterSeconds: extractRetryAfterSeconds(err) ?? 5,
      correlationId,
    };
  }

  if (lower.includes('timed out') || lower.includes('timeout') || lower.includes('abort')) {
    return {
      status: 504,
      code: 'GEMINI_TIMEOUT',
      detail: 'Gemini AI request timed out. Please try again.',
      retryable: true,
      correlationId,
    };
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return {
      status: 503,
      code: 'GEMINI_NETWORK_ERROR',
      detail:
        'Network error while contacting the Gemini API. Check server connectivity and try again.',
      retryable: true,
      correlationId,
    };
  }

  return {
    status: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    detail: 'Gemini AI request failed. Please try again shortly.',
    retryable: true,
    correlationId,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Gemini request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface GeminiRequestOptions {
  prompt: string;
  responseMimeType?: 'application/json' | 'text/plain';
  temperature?: number;
  timeoutMs?: number;
  maxRetries?: number;
  correlationId?: string;
}

export interface GeminiTextResult {
  text: string;
  modelUsed: string;
  correlationId: string;
  attempts: number;
}

export interface GeminiJsonResult<T> {
  data: T;
  modelUsed: string;
  correlationId: string;
  attempts: number;
}

export async function generateGeminiText(
  options: GeminiRequestOptions,
): Promise<GeminiTextResult> {
  const correlationId = options.correlationId || crypto.randomUUID();
  const status = getGeminiConfigStatus();

  if (!status.configured) {
    throw new GeminiServiceError({
      status: 503,
      code: 'GEMINI_NOT_CONFIGURED',
      detail:
        status.reason ??
        'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your server environment variables.',
      retryable: false,
      correlationId,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const modelName = status.model;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = Math.min(options.maxRetries ?? MAX_TRANSIENT_RETRIES, 3);
  const client = getGeminiClient(apiKey);

  let lastClassified: GeminiStructuredError | null = null;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      const response = await withTimeout(
        client.models.generateContent({
          model: modelName,
          contents: options.prompt,
          config: {
            ...(options.responseMimeType
              ? { responseMimeType: options.responseMimeType }
              : {}),
            ...(typeof options.temperature === 'number'
              ? { temperature: options.temperature }
              : {}),
          },
        }),
        timeoutMs,
      );

      const text = response.text?.trim() ?? '';
      if (!text) {
        throw new GeminiServiceError({
          status: 502,
          code: 'GEMINI_MALFORMED_RESPONSE',
          detail: 'Gemini returned an empty response. Please try again.',
          retryable: true,
          correlationId,
        });
      }

      return {
        text,
        modelUsed: modelName,
        correlationId,
        attempts: attempt,
      };
    } catch (err) {
      const classified = classifyGeminiServiceError(err, modelName, correlationId);
      lastClassified = classified;

      console.warn(
        `[geminiService] correlationId=${correlationId} attempt=${attempt} code=${classified.code} status=${classified.status} retryable=${classified.retryable}`,
      );

      const canRetry = classified.retryable && attempt <= maxRetries;
      if (!canRetry) {
        throw new GeminiServiceError(classified);
      }

      const backoffMs = classified.retryAfterSeconds
        ? Math.min(classified.retryAfterSeconds * 1000, 4000)
        : BASE_BACKOFF_MS * Math.pow(2, attempt - 1);
      await sleep(backoffMs);
    }
  }

  throw new GeminiServiceError(
    lastClassified ?? {
      status: 502,
      code: 'GEMINI_UPSTREAM_ERROR',
      detail: 'Gemini AI request failed.',
      retryable: false,
      correlationId,
    },
  );
}

export async function generateGeminiJson<T>(
  options: Omit<GeminiRequestOptions, 'responseMimeType'>,
): Promise<GeminiJsonResult<T>> {
  const result = await generateGeminiText({
    ...options,
    responseMimeType: 'application/json',
  });

  try {
    const cleaned = result.text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const data = JSON.parse(cleaned) as T;
    return {
      data,
      modelUsed: result.modelUsed,
      correlationId: result.correlationId,
      attempts: result.attempts,
    };
  } catch (err) {
    const classified = classifyGeminiServiceError(
      err instanceof SyntaxError ? err : new SyntaxError('Invalid JSON from Gemini'),
      result.modelUsed,
      result.correlationId,
    );
    throw new GeminiServiceError(classified);
  }
}
