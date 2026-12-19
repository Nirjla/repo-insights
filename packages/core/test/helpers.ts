import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ManifestDeps, ResolvedPackage } from '../src/types.js';

export const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

export function fixture(...parts: string[]): string {
  return readFileSync(join(FIXTURES, ...parts), 'utf8');
}

export function manifestOf(...dirParts: string[]): ManifestDeps {
  const pkg = JSON.parse(fixture(...dirParts, 'package.json'));
  return {
    prod: { ...(pkg.dependencies ?? {}), ...(pkg.optionalDependencies ?? {}) },
    dev: { ...(pkg.devDependencies ?? {}) },
  };
}

export function find(pkgs: ResolvedPackage[], name: string, version?: string): ResolvedPackage | undefined {
  return pkgs.find((p) => p.name === name && (version === undefined || p.version === version));
}

export interface Call {
  url: string;
  method: string;
  body: unknown;
}

/** A fetch stand-in: routes each request to `handler` and records calls. */
export function fakeFetch(handler: (call: Call) => { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>) {
  const calls: Call[] = [];
  const fn = (async (input: string | URL | Request, init?: RequestInit) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    const { status = 200, body = {} } = await handler(call);
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return Object.assign(fn, { calls });
}

export function osvRecord(name: string): unknown {
  return JSON.parse(fixture('osv', name));
}

export function pkg(name: string, version: string, extra: Partial<ResolvedPackage> = {}): ResolvedPackage {
  return { name, version, direct: true, dev: false, source: 'registry', ...extra };
}
