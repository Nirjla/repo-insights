import type { HttpOptions } from './http.js';
import { findVulnerabilities, type Vulnerability } from './osv/client.js';
import { loadProject } from './project.js';
import { checkRegistry, type DeprecatedDep, type OutdatedDep, type Unchecked } from './registry.js';
import { computeScore, type ScoreResult } from './score.js';
import type { Manager, Severity } from './types.js';
import { VERSION } from './version.js';

export interface ScanOptions extends HttpOptions {
  /** Skip dev-only packages entirely. */
  prodOnly?: boolean;
  /** Check direct dependencies against the registry. Default true. */
  outdated?: boolean;
}

export interface Report {
  schemaVersion: 1;
  tool: { name: 'node-checkup'; version: string };
  project: { dir: string; manager: Manager | null; lockfile: string | null };
  warnings: string[];
  summary: {
    packages: number;
    direct: number;
    bySeverity: Record<Severity, number>;
    outdated: number;
    deprecated: number;
    unchecked: number;
  };
  vulnerabilities: Vulnerability[];
  outdated: OutdatedDep[];
  deprecated: DeprecatedDep[];
  unchecked: Unchecked[];
  score: ScoreResult;
}

const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'moderate', 'unknown', 'low'];

export async function scan(dir: string, opts: ScanOptions = {}): Promise<Report> {
  const project = await loadProject(dir);
  const packages = opts.prodOnly ? project.packages.filter((p) => !p.dev) : project.packages;
  const registryPkgs = packages.filter((p) => p.source === 'registry');
  const direct = registryPkgs.filter((p) => p.direct);

  const [vulnerabilities, registry] = await Promise.all([
    findVulnerabilities(registryPkgs, opts),
    opts.outdated === false
      ? Promise.resolve({ outdated: [], deprecated: [], unchecked: [] })
      : checkRegistry(direct, project.manifest, opts),
  ]);

  vulnerabilities.sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
      a.packageName.localeCompare(b.packageName) ||
      a.id.localeCompare(b.id),
  );

  const seen = new Set<string>();
  const unchecked: Unchecked[] = [];
  for (const p of packages) {
    const key = `${p.name}@${p.version}`;
    // The project's own workspace packages are its code, not dependencies to check.
    if (p.source === 'registry' || p.source === 'workspace' || seen.has(key)) continue;
    seen.add(key);
    unchecked.push({ name: p.name, version: p.version, reason: 'not from the npm registry' });
  }
  unchecked.push(...registry.unchecked);

  const bySeverity = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0])) as Record<Severity, number>;
  for (const v of vulnerabilities) bySeverity[v.severity]++;
  const directCount = new Set(direct.map((p) => p.name)).size;

  return {
    schemaVersion: 1,
    tool: { name: 'node-checkup', version: VERSION },
    project: { dir: project.dir, manager: project.manager, lockfile: project.lockfile },
    warnings: project.warnings,
    summary: {
      packages: new Set(packages.map((p) => `${p.name}@${p.version}`)).size,
      direct: directCount,
      bySeverity,
      outdated: registry.outdated.length,
      deprecated: registry.deprecated.length,
      unchecked: unchecked.length,
    },
    vulnerabilities,
    outdated: registry.outdated,
    deprecated: registry.deprecated,
    unchecked,
    score: computeScore({ vulnerabilities, outdated: registry.outdated, deprecated: registry.deprecated, directCount }),
  };
}

