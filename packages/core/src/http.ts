export type FetchFn = typeof fetch;

export interface HttpOptions {
  fetch?: FetchFn;
  /** Extra attempts after the first. Default 3. */
  retries?: number;
  /** Parallel requests. Default 16. */
  concurrency?: number;
  /** Delay before retry `attempt` (0-based). Default 500 * 2^attempt ms. */
  backoffMs?: (attempt: number) => number;
  /** Per-request timeout. Default 30 s. */
  timeoutMs?: number;
}

export class HttpError extends Error {
  override name = 'HttpError';
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fetches JSON. Retries network errors, 429 and 5xx with backoff; other 4xx fail at once. */
export async function fetchJson<T>(url: string, init: RequestInit, opts: HttpOptions): Promise<T> {
  const doFetch = opts.fetch ?? fetch;
  const retries = opts.retries ?? 3;
  const backoff = opts.backoffMs ?? ((attempt) => 500 * 2 ** attempt);
  const host = new URL(url).host;
  let lastError: HttpError = new HttpError(`Request to ${host} failed`);

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(backoff(attempt - 1));
    let res: Response;
    try {
      res = await doFetch(url, { ...init, signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000) });
    } catch (err) {
      lastError = new HttpError(`Could not reach ${host}: ${(err as Error).message}${proxyHint()}`);
      continue;
    }
    if (res.ok) {
      try {
        return (await res.json()) as T;
      } catch (err) {
        // A proxy or captive portal can answer 200 with an HTML page, or the body can fail
        // partway through; treat both like a server error and retry.
        lastError =
          err instanceof SyntaxError
            ? new HttpError(`${host} sent a response that is not valid JSON`, res.status)
            : new HttpError(`Could not read the response from ${host}: ${(err as Error).message}`);
        continue;
      }
    }
    lastError = new HttpError(`${host} responded with HTTP ${res.status}`, res.status);
    if (res.status !== 429 && res.status < 500) throw lastError;
  }
  throw lastError;
}

/** Node's fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1, which confuses people behind proxies. */
function proxyHint(): string {
  const env = process.env;
  const proxied = env.HTTPS_PROXY || env.https_proxy || env.HTTP_PROXY || env.http_proxy;
  return proxied && env.NODE_USE_ENV_PROXY !== '1'
    ? '. You seem to be behind a proxy: run with NODE_USE_ENV_PROXY=1 (Node 22.21 or newer) so Node uses it'
    : '';
}

/** Returns a runner that allows at most `n` of its tasks to run at once. */
export function limit(n: number): <T>(fn: () => Promise<T>) => Promise<T> {
  let active = 0;
  const queue: Array<() => void> = [];
  const next = () => {
    active--;
    queue.shift()?.();
  };
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((resolve) => queue.push(resolve));
    active++;
    try {
      return await fn();
    } finally {
      next();
    }
  };
}
