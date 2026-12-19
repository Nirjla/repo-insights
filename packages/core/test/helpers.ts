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
