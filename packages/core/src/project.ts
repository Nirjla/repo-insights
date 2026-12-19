import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import semver from 'semver';
import type { Manager, ManifestDeps, ParsedLockfile, ResolvedPackage } from './types.js';
import { parseNpmLockfile } from './parsers/npm.js';
import { parsePnpmLockfile } from './parsers/pnpm.js';
import { parseYarnLockfile } from './parsers/yarn.js';
import { parseNpmAlias, sourceOf } from './parsers/source.js';

export interface Project {
  dir: string;
  manager: Manager | null;
  /** Lockfile name, e.g. 'pnpm-lock.yaml'. */
  lockfile: string | null;
  manifest: ManifestDeps;
  packages: ResolvedPackage[];
  warnings: string[];
}

/** An error the user can act on; the CLI prints its message without a stack trace. */
export class ScanError extends Error {
  override name = 'ScanError';
}

const LOCKFILES: Array<{ file: string; manager: Manager; parse: (text: string, m: ManifestDeps) => ParsedLockfile }> = [
  { file: 'npm-shrinkwrap.json', manager: 'npm', parse: parseNpmLockfile },
  { file: 'package-lock.json', manager: 'npm', parse: parseNpmLockfile },
  { file: 'yarn.lock', manager: 'yarn', parse: parseYarnLockfile },
  { file: 'pnpm-lock.yaml', manager: 'pnpm', parse: parsePnpmLockfile },
];

export async function loadProject(dir: string): Promise<Project> {
  const pkg = await readPackageJson(dir);
  const manifest: ManifestDeps = {
    prod: { ...(pkg.dependencies ?? {}), ...(pkg.optionalDependencies ?? {}) },
    dev: { ...(pkg.devDependencies ?? {}) },
  };
  const warnings: string[] = [];

  const found = (
    await Promise.all(LOCKFILES.map(async (l) => ({ ...l, mtime: (await stat(join(dir, l.file)).catch(() => null))?.mtimeMs })))
  ).filter((l): l is (typeof LOCKFILES)[number] & { mtime: number } => l.mtime !== undefined);
  // npm-shrinkwrap.json wins over package-lock.json, as npm itself does.
  const candidates = found.some((l) => l.file === 'npm-shrinkwrap.json') ? found.filter((l) => l.file !== 'package-lock.json') : found;

  if (candidates.length === 0) {
    warnings.push('No lockfile found; versions are estimated from package.json ranges and transitive dependencies are not checked.');
    return { dir, manager: null, lockfile: null, manifest, packages: fromManifest(manifest), warnings };
  }

  const wanted = typeof pkg.packageManager === 'string' ? pkg.packageManager.split('@')[0] : undefined;
  const chosen =
    candidates.find((l) => l.manager === wanted) ?? [...candidates].sort((a, b) => b.mtime - a.mtime)[0]!;
  if (candidates.length > 1) {
    const names = candidates.map((l) => l.file);
    warnings.push(`Found ${names.slice(0, -1).join(', ')} and ${names.at(-1)}; using ${chosen.file}.`);
  }

  let parsed: ParsedLockfile;
  try {
    parsed = chosen.parse(await readFile(join(dir, chosen.file), 'utf8'), manifest);
  } catch (err) {
    throw new ScanError(`Could not parse ${chosen.file}: ${(err as Error).message}`);
  }

  const present = new Set(parsed.packages.flatMap((p) => (p.alias ? [p.name, p.alias] : [p.name])));
  const own = await workspaceNames(dir, pkg.workspaces);
  for (const [name, spec] of [...Object.entries(manifest.prod), ...Object.entries(manifest.dev)]) {
    // yarn leaves workspace and linked packages out of yarn.lock, so their absence is not a sign of a stale install.
    if (present.has(name) || own.has(name) || (chosen.manager === 'yarn' && LOCAL_SPEC.test(spec))) continue;
    warnings.push(`"${name}" is in package.json but not in ${chosen.file}; run install`);
  }

  return { dir, manager: chosen.manager, lockfile: chosen.file, manifest, packages: parsed.packages, warnings };
}

interface PackageJson {
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  packageManager?: unknown;
  workspaces?: unknown;
}

const LOCAL_SPEC = /^(workspace|link|file|portal):/;

/**
 * Names of the packages matched by package.json `workspaces` (array or `{ packages }` form).
 * Understands `dir` and `dir/*` patterns; other globs fall back to the usual warning.
 */
async function workspaceNames(root: string, workspaces: unknown): Promise<Set<string>> {
  const patterns = Array.isArray(workspaces)
    ? workspaces
    : Array.isArray((workspaces as { packages?: unknown } | undefined)?.packages)
      ? (workspaces as { packages: unknown[] }).packages
      : [];
  const dirs: string[] = [];
  for (const raw of patterns) {
    if (typeof raw !== 'string' || raw.startsWith('!')) continue;
    // Normalise `packages\*`, `./packages/*/` and `packages/**` (one level deep) to `packages/*`.
    const pattern = raw.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '').replace(/\/\*\*$/, '/*');
    if (pattern.endsWith('/*')) {
      const base = join(root, pattern.slice(0, -2));
      const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
      dirs.push(...entries.filter((e) => e.isDirectory()).map((e) => join(base, e.name)));
    } else if (!pattern.includes('*')) {
      dirs.push(join(root, pattern));
    }
  }
  const names = await Promise.all(
    dirs.map((d) =>
      readFile(join(d, 'package.json'), 'utf8')
        .then((text) => (JSON.parse(text) as { name?: unknown }).name)
        .catch(() => undefined),
    ),
  );
  return new Set(names.filter((n): n is string => typeof n === 'string'));
}

async function readPackageJson(dir: string): Promise<PackageJson> {
  let text: string;
  try {
    text = await readFile(join(dir, 'package.json'), 'utf8');
  } catch {
    throw new ScanError(`No package.json found in ${dir}`);
  }
  try {
    return JSON.parse(text) as PackageJson;
  } catch (err) {
    throw new ScanError(`Could not parse package.json: ${(err as Error).message}`);
  }
}

function fromManifest(manifest: ManifestDeps): ResolvedPackage[] {
  const build = (deps: Record<string, string>, dev: boolean) =>
    Object.entries(deps).map(([key, spec]): ResolvedPackage => {
      const alias = parseNpmAlias(spec);
      const range = alias?.version ?? spec;
      const source = sourceOf(range);
      const min = source === 'registry' && semver.validRange(range) ? semver.minVersion(range)?.version : undefined;
      const pkg: ResolvedPackage = {
        name: alias?.name ?? key,
        version: min ?? spec,
        direct: true,
        dev,
        source: source === 'registry' && !min ? 'other' : source,
      };
      if (alias) pkg.alias = key;
      return pkg;
    });
  return [...build(manifest.prod, false), ...build(manifest.dev, true)];
}
