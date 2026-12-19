import { describe, expect, it } from 'vitest';
import { fetchJson, HttpError, limit } from '../src/http.js';
import { fakeFetch } from './helpers.js';

const fast = { backoffMs: () => 0 };

describe('fetchJson', () => {
  it('retries 5xx and 429, then succeeds', async () => {
    const statuses = [500, 429, 200];
    const f = fakeFetch(() => ({ status: statuses.shift(), body: { ok: true } }));
    await expect(fetchJson('https://x.test/a', {}, { fetch: f, ...fast })).resolves.toEqual({ ok: true });
    expect(f.calls).toHaveLength(3);
  });

  it('fails at once on other 4xx with the status', async () => {
    const f = fakeFetch(() => ({ status: 404 }));
    const err = (await fetchJson('https://x.test/a', {}, { fetch: f, ...fast }).catch((e: unknown) => e)) as HttpError;
    expect(err).toBeInstanceOf(HttpError);
    expect(err.status).toBe(404);
    expect(f.calls).toHaveLength(1);
  });

  it('gives up after 1 + retries attempts on network errors', async () => {
    let calls = 0;
    const f = (async () => {
      calls++;
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    await expect(fetchJson('https://x.test/a', {}, { fetch: f, retries: 3, ...fast })).rejects.toBeInstanceOf(HttpError);
    expect(calls).toBe(4);
  });
});

describe('fetchJson with a broken body', () => {
  it('retries a 200 whose body is not JSON, then succeeds', async () => {
    const bodies = ['<html>gateway</html>', '{"ok":true}'];
    const f = (async () => new Response(bodies.shift(), { status: 200 })) as typeof fetch;
    await expect(fetchJson('https://x.test/a', {}, { fetch: f, ...fast })).resolves.toEqual({ ok: true });
  });

  it('gives up with an HttpError naming the host', async () => {
    const f = (async () => new Response('<html>', { status: 200 })) as typeof fetch;
    const err = await fetchJson('https://x.test/a', {}, { fetch: f, retries: 1, ...fast }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect((err as Error).message).toBe('x.test sent a response that is not valid JSON');
  });

  it('names a body that fails to download as a read failure, not bad JSON', async () => {
    const body = new ReadableStream({ start(c) { c.error(new Error('socket hang up')); } });
    const f = (async () => new Response(body, { status: 200 })) as typeof fetch;
    const err = await fetchJson('https://x.test/a', {}, { fetch: f, retries: 0, ...fast }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect((err as Error).message).toBe('Could not read the response from x.test: socket hang up');
  });
});

describe('limit', () => {
  it('never runs more than n tasks at once', async () => {
    const run = limit(2);
    let active = 0;
    let peak = 0;
    const task = () =>
      run(async () => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 5));
        active--;
      });
    await Promise.all(Array.from({ length: 7 }, task));
    expect(peak).toBe(2);
  });
});
