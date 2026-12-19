import type { ManifestDeps, ParsedLockfile, ResolvedPackage } from '../types.js';
import { parseNpmAlias, sourceOf, sourceOfResolved } from './source.js';

interface V3Entry {
  name?: string;
  version?: string;
  resolved?: string;
  dev?: boolean;
  link?: boolean;
}

interface V1Entry {
  version: string;
  resolved?: string;
  dev?: boolean;
  dependencies?: Record<string, V1Entry>;
}

export function parseNpmLockfile(text: string, manifest: ManifestDeps): ParsedLockfile {
  const lock = JSON.parse(text) as {
    lockfileVersion?: number;
    packages?: Record<string, V3Entry>;
    dependencies?: Record<string, V1Entry>;
  };
  const lockfileVersion = String(lock.lockfileVersion ?? 1);
  const isDirect = (name: string) => name in manifest.prod || name in manifest.dev;
  const packages = lock.packages ? fromPackages(lock.packages, isDirect) : fromDependencies(lock.dependencies ?? {}, isDirect);
  return { manager: 'npm', lockfileVersion, packages };
}

function fromPackages(entries: Record<string, V3Entry>, isDirect: (name: string) => boolean): ResolvedPackage[] {
  const out: ResolvedPackage[] = [];
  for (const [path, entry] of Object.entries(entries)) {
    if (path === '' || entry.link) continue;
    const marker = path.lastIndexOf('node_modules/');
    if (marker === -1) {
      // A local directory: a workspace inside the project, or a file: dependency outside it.
      const outside = path.startsWith('../') || path.startsWith('/') || /^[A-Za-z]:/.test(path);
      out.push({
        name: entry.name ?? path.split('/').pop()!,
        version: entry.version ?? '0.0.0',
        direct: false,
        dev: false,
        source: outside ? 'file' : 'workspace',
      });
      continue;
    }
    const pathName = path.slice(marker + 'node_modules/'.length);
    const name = entry.name ?? pathName;
    const pkg: ResolvedPackage = {
      name,
      version: entry.version ?? '',
      direct: path === `node_modules/${pathName}` && isDirect(pathName),
      dev: entry.dev === true,
      source: entry.resolved ? sourceOfResolved(entry.resolved) : sourceOf(entry.version),
    };
    if (name !== pathName) pkg.alias = pathName;
    out.push(pkg);
  }
  return out;
}

function v1Source(entry: V1Entry): ResolvedPackage['source'] {
  const fromVersion = sourceOf(entry.version);
  if (fromVersion !== 'registry') return fromVersion;
  if (/^https?:\/\//.test(entry.version)) return sourceOfResolved(entry.version);
  return entry.resolved ? sourceOfResolved(entry.resolved) : 'registry';
}

function fromDependencies(deps: Record<string, V1Entry>, isDirect: (name: string) => boolean): ResolvedPackage[] {
  const out: ResolvedPackage[] = [];
  const walk = (level: Record<string, V1Entry>, top: boolean) => {
    for (const [key, entry] of Object.entries(level)) {
      const alias = parseNpmAlias(entry.version);
      const pkg: ResolvedPackage = {
        name: alias?.name ?? key,
        version: alias?.version ?? entry.version,
        direct: top && isDirect(key),
        dev: entry.dev === true,
        source: v1Source(entry),
      };
      if (alias) pkg.alias = key;
      out.push(pkg);
      if (entry.dependencies) walk(entry.dependencies, false);
    }
  };
  walk(deps, true);
  return out;
}
