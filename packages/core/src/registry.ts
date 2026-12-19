import semver from 'semver';
import { fetchJson, HttpError, limit, type HttpOptions } from './http.js';
import { parseNpmAlias } from './parsers/source.js';
import type { ManifestDeps, ResolvedPackage } from './types.js';

const REGISTRY = 'https://registry.npmjs.org';

export interface OutdatedDep {
  name: string;
  alias?: string;
  installed: string;
  wanted: string | null;
  latest: string;
  updateType: 'major' | 'minor' | 'patch';
  dev: boolean;
}
export interface DeprecatedDep {
  name: string;
  alias?: string;
  version: string;
  message: string;
}
export interface Unchecked {
  name: string;
  version: string;
  reason: string;
}

interface Packument {
  'dist-tags'?: { latest?: string };
  versions?: Record<string, { deprecated?: string }>;
}

/** Checks direct registry dependencies for newer and deprecated versions. */
export async function checkRegistry(
  direct: ResolvedPackage[],
  manifest: ManifestDeps,
  opts: HttpOptions,
): Promise<{ outdated: OutdatedDep[]; deprecated: DeprecatedDep[]; unchecked: Unchecked[] }> {
  const outdated: OutdatedDep[] = [];
  const deprecated: DeprecatedDep[] = [];
  const unchecked: Unchecked[] = [];
  const run = limit(opts.concurrency ?? 16);
  const seen = new Set<string>();
  const targets = direct.filter((p) => {
    const key = `${p.name}@${p.version}`;
    if (p.source !== 'registry' || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  await Promise.all(
    targets.map((p) =>
      run(async () => {
        let doc: Packument;
        try {
          doc = await fetchJson<Packument>(
            `${REGISTRY}/${p.name.replace('/', '%2f')}`,
            { headers: { accept: 'application/vnd.npm.install-v1+json' } },
            opts,
          );
        } catch (err) {
          const status = err instanceof HttpError ? err.status : undefined;
          const notFound = status === 404 || status === 401 || status === 403;
          unchecked.push({
            name: p.name,
            version: p.version,
            reason: notFound ? 'not found on registry' : `registry lookup failed: ${(err as Error).message}`,
          });
          return;
        }

        const message = doc.versions?.[p.version]?.deprecated;
        const alias = p.alias ? { alias: p.alias } : {};
        if (message) deprecated.push({ name: p.name, ...alias, version: p.version, message });

        const latest = doc['dist-tags']?.latest;
        if (!latest || !semver.valid(latest) || !semver.valid(p.version) || !semver.gt(latest, p.version)) return;
        const spec = manifest.prod[p.alias ?? p.name] ?? manifest.dev[p.alias ?? p.name];
        const range = spec ? (parseNpmAlias(spec)?.version ?? spec) : null;
        const wanted = range && semver.validRange(range) ? semver.maxSatisfying(Object.keys(doc.versions ?? {}), range) : null;
        const diff = semver.diff(p.version, latest);
        outdated.push({
          name: p.name,
          ...alias,
          installed: p.version,
          wanted,
          latest,
          updateType: diff === 'major' || diff === 'premajor' ? 'major' : diff === 'minor' || diff === 'preminor' ? 'minor' : 'patch',
          dev: p.dev,
        });
      }),
    ),
  );
  const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
  return { outdated: outdated.sort(byName), deprecated: deprecated.sort(byName), unchecked: unchecked.sort(byName) };
}
