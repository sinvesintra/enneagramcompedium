export interface ResilientFetchOptions {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  cacheTtlMs?: number;
}

interface CacheEntry {
  expiresAt: number;
  response: Response;
}

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<Response>>();

function getMethod(init: RequestInit): string {
  return (init.method ?? 'GET').toUpperCase();
}

function getCacheKey(url: string, init: RequestInit): string {
  const headers = new Headers(init.headers);
  const authorization = headers.get('authorization') ?? '';
  const body =
    typeof init.body === 'string'
      ? init.body
      : init.body
        ? String(init.body)
        : '';
  return `${getMethod(init)}:${url}:${body}:${authorization}`;
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function logRetry(
  url: string,
  attempt: number,
  maxAttempts: number,
  status?: number,
  error?: unknown,
): void {
  console.warn('[resilient-fetch] retry', {
    url,
    attempt,
    maxAttempts,
    status,
    error: error instanceof Error ? error.name : undefined,
  });
}

function logFailure(
  url: string,
  attempts: number,
  status?: number,
  error?: unknown,
): void {
  console.error('[resilient-fetch] failed', {
    url,
    attempts,
    status,
    error: error instanceof Error ? error.message : undefined,
  });
}

async function executeWithRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  retries: number,
  retryDelayMs: number,
): Promise<Response> {
  const maxAttempts = retries + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const externalSignal = init.signal ?? undefined;
    const abortFromExternal = () => controller.abort();
    externalSignal?.addEventListener('abort', abortFromExternal, { once: true });
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      if (isRetryableStatus(response.status) && attempt < maxAttempts) {
        logRetry(url, attempt, maxAttempts, response.status);
        await sleep(retryDelayMs * 2 ** (attempt - 1));
        continue;
      }
      if (!response.ok) {
        logFailure(url, attempt, response.status);
      }
      return response;
    } catch (error) {
      if (externalSignal?.aborted) {
        logFailure(url, attempt, undefined, error);
        throw error;
      }
      if (attempt < maxAttempts) {
        logRetry(url, attempt, maxAttempts, undefined, error);
        await sleep(retryDelayMs * 2 ** (attempt - 1));
        continue;
      }
      logFailure(url, attempt, undefined, error);
      throw error;
    } finally {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', abortFromExternal);
    }
  }

  throw new Error(`Fetch failed after ${maxAttempts} attempts`);
}

export async function resilientFetch(
  url: string,
  init: RequestInit = {},
  options: ResilientFetchOptions = {},
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const retries = options.retries ?? 2;
  const retryDelayMs = options.retryDelayMs ?? 250;
  const cacheTtlMs = options.cacheTtlMs ?? 0;
  const method = getMethod(init);
  const key = getCacheKey(url, init);

  if (cacheTtlMs > 0 && method === 'GET') {
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.response.clone();
    }
    if (cached) {
      responseCache.delete(key);
    }
  }

  const existing = inFlightRequests.get(key);
  if (existing) {
    return (await existing).clone();
  }

  const request = executeWithRetry(
    url,
    init,
    timeoutMs,
    retries,
    retryDelayMs,
  );
  inFlightRequests.set(key, request);

  try {
    const response = await request;
    if (cacheTtlMs > 0 && method === 'GET' && response.ok) {
      responseCache.set(key, {
        expiresAt: Date.now() + cacheTtlMs,
        response: response.clone(),
      });
    }
    return response.clone();
  } finally {
    inFlightRequests.delete(key);
  }
}

export function invalidateResilientFetch(url: string): void {
  for (const key of responseCache.keys()) {
    if (key.includes(`:${url}:`)) {
      responseCache.delete(key);
    }
  }
}
