import { createRequire } from 'node:module';
import { parse as parseYaml } from 'yaml';
import type { ManifestDeps, ParsedLockfile, ResolvedPackage, Source } from '../types.js';
import { markDev } from './graph.js';
import { localSource, parseNpmAlias, sourceOf, sourceOfResolved } from './source.js';

// @yarnpkg/lockfile is a CJS bundle whose default export differs between loaders; require it directly.
const lockfile = createRequire(import.meta.url)('@yarnpkg/lockfile') as typeof import('@yarnpkg/lockfile');

interface Entry {
  name: string;
  /** The package.json name when it differs from the real one. */
  alias?: string;
  version: string;
  source: Source;
  deps: Record<string, string>;
}

export function parseYarnLockfile(text: string, manifest: ManifestDeps): ParsedLockfile {
  const normalized = text.replace(/\r\n/g, '\n');
  const isBerry = /^__metadata:/m.test(normalized);
  const { index, lockfileVersion } = isBerry ? readBerry(normalized) : readV1(normalized);
  return { manager: 'yarn', lockfileVersion, packages: toPackages(index, manifest, isBerry) };
}

/** Splits "name@range" (name may be scoped) at the separating "@". */
function splitDescriptor(descriptor: string): { name: string; range: string } {
  const at = descriptor.indexOf('@', 1);
  return { name: descriptor.slice(0, at), range: descriptor.slice(at + 1) };
}

function readV1(text: string): { index: Map<string, Entry>; lockfileVersion: string } {
  const parsed = lockfile.parse(text);
  if (parsed.type !== 'success') throw new Error('yarn.lock has merge conflicts');
  const index = new Map<string, Entry>();
  for (const [descriptor, raw] of Object.entries(parsed.object as unknown as Record<string, Record<string, unknown>>)) {
    const { name: descriptorName, range } = splitDescriptor(descriptor);
    const alias = parseNpmAlias(range);
    const fromRange = sourceOf(range);
    const resolved = typeof raw.resolved === 'string' ? raw.resolved : undefined;
    index.set(descriptor, {
      name: alias?.name ?? descriptorName,
      ...(alias ? { alias: descriptorName } : {}),
      version: String(raw.version),
      source: fromRange !== 'registry' ? fromRange : sourceOfResolved(resolved),
      deps: { ...(raw.dependencies as object), ...(raw.optionalDependencies as object) } as Record<string, string>,
    });
  }
  return { index, lockfileVersion: '1' };
}

function readBerry(text: string): { index: Map<string, Entry>; lockfileVersion: string } {
  const doc = parseYaml(text) as Record<string, Record<string, unknown>>;
  const index = new Map<string, Entry>();
  for (const [key, raw] of Object.entries(doc)) {
    if (key === '__metadata') continue;
    const resolution = String(raw.resolution ?? '');
    const { name, range: protocol } = splitDescriptor(resolution);
    if (protocol === 'workspace:.') continue; // the root project itself
    const descriptorName = key
      .split(/,\s*/)
      .map((d) => splitDescriptor(d).name)
      .find((n) => n !== name);
    const entry: Entry = {
      name,
      ...(descriptorName ? { alias: descriptorName } : {}),
      version: String(raw.version),
      source: berrySource(protocol),
      deps: { ...(raw.dependencies as object), ...(raw.optionalDependencies as object) } as Record<string, string>,
    };
    for (const descriptor of key.split(/,\s*/)) index.set(descriptor, entry);
  }
  return { index, lockfileVersion: String(doc.__metadata?.version ?? '') };
}

function berrySource(protocol: string): Source {
  if (protocol.startsWith('npm:')) return 'registry';
  if (protocol.startsWith('patch:')) {
    return decodeURIComponent(protocol).includes('@npm:') ? 'registry' : 'other';
  }
  if (protocol.startsWith('workspace:')) return 'workspace';
  // Paths are relative to the workspace that declares them; a '../' may still be inside the
  // project, but listing it as unchecked is the safe side.
  const local = /^(file|portal|link):(.*?)(::.*)?$/.exec(protocol);
  if (local) return localSource(decodeURIComponent(local[2]!), local[1] === 'link' ? 'link' : 'file');
  if (protocol.startsWith('git') || /github\.com|gitlab\.com|bitbucket\.org/.test(protocol)) return 'git';
  return 'other';
}

function toPackages(index: Map<string, Entry>, manifest: ManifestDeps, isBerry: boolean): ResolvedPackage[] {
  const lookup = (name: string, range: string): Entry | undefined =>
    index.get(`${name}@${range}`) ?? (isBerry ? index.get(`${name}@npm:${range}`) : undefined);
  const keyOf = (e: Entry) => `${e.name}@${e.version}`;

  const nodes = new Map<string, string[]>();
  const unique = new Map<string, Entry>();
  for (const entry of index.values()) {
    const key = keyOf(entry);
    if (!unique.has(key)) unique.set(key, entry);
    const edges = nodes.get(key) ?? [];
    for (const [dep, range] of Object.entries(entry.deps)) {
      const target = lookup(dep, range);
      if (target) edges.push(keyOf(target));
    }
    nodes.set(key, edges);
  }

  const rootsOf = (deps: Record<string, string>) =>
    Object.entries(deps).flatMap(([n, r]) => {
      const e = lookup(n, r);
      return e ? [keyOf(e)] : [];
    });
  const prodRoots = rootsOf(manifest.prod);
  const devRoots = rootsOf(manifest.dev);
  const direct = new Set([...prodRoots, ...devRoots]);
  const dev = markDev(nodes, prodRoots, devRoots);

  return [...unique.entries()].map(([key, e]) => ({
    name: e.name,
    ...(e.alias ? { alias: e.alias } : {}),
    version: e.version,
    direct: direct.has(key),
    dev: dev.has(key),
    source: e.source,
  }));
}
