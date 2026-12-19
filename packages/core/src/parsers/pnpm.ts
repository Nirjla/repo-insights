import { parseAllDocuments } from 'yaml';
import type { ManifestDeps, ParsedLockfile, ResolvedPackage, Source } from '../types.js';
import { markDev } from './graph.js';
import { localSource } from './source.js';

type DepMap = Record<string, string | { version: string }>;

interface PnpmEntry {
  name?: string;
  version?: string;
  dev?: boolean;
  resolution?: { integrity?: string; tarball?: string; directory?: string; type?: string };
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

interface PnpmLock {
  lockfileVersion?: string | number;
  importers?: Record<string, Importer>;
  packages?: Record<string, PnpmEntry>;
  snapshots?: Record<string, PnpmEntry | null>;
}

interface Importer {
  dependencies?: DepMap;
  optionalDependencies?: DepMap;
  devDependencies?: DepMap;
}

interface Info {
  name: string;
  version: string;
  source: Source;
  /** v5/v6 only: true when every variant of this package is dev. */
  devFlag: boolean;
}

/** Parses a pnpm packages/snapshots key into name and version, dropping peer suffixes. */
export function parsePnpmKey(key: string, v5: boolean): { name: string; version: string } {
  const k = key.startsWith('/') ? key.slice(1) : key;
  if (v5) {
    const slash = k.lastIndexOf('/');
    return { name: k.slice(0, slash), version: stripPeers(k.slice(slash + 1), true) };
  }
  const at = k.indexOf('@', 1);
  return { name: k.slice(0, at), version: stripPeers(k.slice(at + 1), false) };
}

function stripPeers(s: string, v5: boolean): string {
  const paren = s.indexOf('(');
  let out = paren === -1 ? s : s.slice(0, paren);
  if (v5) {
    const underscore = out.indexOf('_');
    if (underscore !== -1) out = out.slice(0, underscore);
  }
  return out;
}

function sourceOfResolution(res: PnpmEntry['resolution']): Source {
  if (!res) return 'registry';
  if (res.type === 'git') return 'git';
  if (res.directory) return localSource(res.directory, 'file');
  if (res.tarball) return /codeload\.github\.com|github\.com|gitlab\.com|bitbucket\.org/.test(res.tarball) ? 'git' : 'other';
  return 'registry';
}

export function parsePnpmLockfile(text: string, manifest: ManifestDeps): ParsedLockfile {
  void manifest; // pnpm records direct deps in its importers, which are authoritative
  const lock = projectDocument(text.replace(/\r\n/g, '\n')) as PnpmLock & Importer;
  const lockfileVersion = String(lock.lockfileVersion ?? '');
  const major = Number.parseFloat(lockfileVersion);
  const v5 = major < 6;
  const v9 = major >= 9;

  const infos = new Map<string, Info>(); // canonical name@version -> info
  const ids = new Map<string, string>(); // every key spelling -> canonical
  const rawEdges = new Map<string, Array<[string, string]>>();

  const register = (id: string, canonical: string) => {
    for (const variant of [id, stripPeers(id, v5)]) {
      ids.set(variant, canonical);
      if (variant.startsWith('/')) ids.set(variant.slice(1), canonical);
    }
    ids.set(canonical, canonical);
  };
  const addEdges = (canonical: string, entry: PnpmEntry | null | undefined) => {
    const list = rawEdges.get(canonical) ?? [];
    for (const [n, r] of Object.entries({ ...entry?.dependencies, ...entry?.optionalDependencies })) list.push([n, r]);
    rawEdges.set(canonical, list);
  };

  for (const [key, entry] of Object.entries(lock.packages ?? {})) {
    const parsed = parsePnpmKey(key, v5);
    const name = entry.name ?? parsed.name;
    const version = entry.version ?? parsed.version;
    const canonical = `${name}@${version}`;
    const prev = infos.get(canonical);
    infos.set(canonical, {
      name,
      version,
      source: sourceOfResolution(entry.resolution),
      devFlag: (prev?.devFlag ?? true) && entry.dev === true,
    });
    register(key, canonical);
    if (!v9) addEdges(canonical, entry);
  }

  if (v9) {
    for (const [key, entry] of Object.entries(lock.snapshots ?? {})) {
      const canonical = ids.get(stripPeers(key, false));
      if (canonical) addEdges(canonical, entry);
    }
  }

  const resolve = (name: string, ref: string): string | undefined => {
    if (ref.startsWith('link:')) return undefined;
    const clean = stripPeers(ref, v5);
    return ids.get(`${name}@${clean}`) ?? ids.get(`/${name}/${clean}`) ?? ids.get(ref) ?? ids.get(clean);
  };

  const nodes = new Map<string, string[]>();
  for (const canonical of infos.keys()) {
    const edges = (rawEdges.get(canonical) ?? []).flatMap(([n, r]) => {
      const target = resolve(n, r);
      return target ? [target] : [];
    });
    nodes.set(canonical, edges);
  }

  const importer: Importer = lock.importers?.['.'] ?? lock;
  const refOf = (spec: string | { version: string }) => (typeof spec === 'string' ? spec : spec.version);
  const workspaces: ResolvedPackage[] = [];
  const aliases = new Map<string, string>(); // canonical -> package.json name
  const rootsOf = (deps: DepMap | undefined, dev: boolean) =>
    Object.entries(deps ?? {}).flatMap(([n, spec]) => {
      const ref = refOf(spec);
      if (ref.startsWith('link:')) {
        // link:packages/app is a workspace of this project; link:../other is a directory outside it.
        workspaces.push({ name: n, version: ref, direct: true, dev, source: localSource(ref.slice('link:'.length), 'link') });
        return [];
      }
      const target = resolve(n, ref);
      if (target && infos.get(target)?.name !== n) aliases.set(target, n);
      return target ? [target] : [];
    });
  const prodRoots = [...rootsOf(importer.dependencies, false), ...rootsOf(importer.optionalDependencies, false)];
  const devRoots = rootsOf(importer.devDependencies, true);
  const direct = new Set([...prodRoots, ...devRoots]);

  // Dev vs prod considers every workspace project, so a package used only by
  // another workspace's devDependencies is still dev. Direct stays root-only.
  const resolveAll = (deps: DepMap | undefined) =>
    Object.entries(deps ?? {}).flatMap(([n, spec]) => {
      const target = resolve(n, refOf(spec));
      return target ? [target] : [];
    });
  const importers = Object.values(lock.importers ?? { '.': importer });
  const allProd = importers.flatMap((i) => [...resolveAll(i.dependencies), ...resolveAll(i.optionalDependencies)]);
  const allDev = importers.flatMap((i) => resolveAll(i.devDependencies));
  const devOnly = v9 ? markDev(nodes, allProd, allDev) : null;

  const packages: ResolvedPackage[] = [...infos.entries()].map(([canonical, info]) => ({
    name: info.name,
    ...(aliases.has(canonical) ? { alias: aliases.get(canonical)! } : {}),
    version: info.version,
    direct: direct.has(canonical),
    dev: devOnly ? devOnly.has(canonical) : info.devFlag,
    source: info.source,
  }));
  return { manager: 'pnpm', lockfileVersion, packages: [...packages, ...workspaces] };
}

/**
 * pnpm 11+ writes two YAML documents: first one pinning pnpm itself (packageManagerDependencies /
 * configDependencies), then the project's lockfile. Older pnpm writes only the second. Return that one.
 */
function projectDocument(text: string): Record<string, unknown> {
  const docs = parseAllDocuments(text);
  if (!Array.isArray(docs)) return {};
  for (const doc of docs) if (doc.errors[0]) throw doc.errors[0];
  const values = docs.map((d) => (d.toJS() ?? {}) as Record<string, unknown>);
  const isPin = (v: Record<string, unknown>) =>
    Object.values((v.importers ?? {}) as Record<string, Record<string, unknown>>).every((imp) =>
      Object.keys(imp ?? {}).every((k) => k === 'configDependencies' || k === 'packageManagerDependencies'),
    ) && v.importers !== undefined;
  return values.filter((v) => !isPin(v)).at(-1) ?? values.at(-1) ?? {};
}
