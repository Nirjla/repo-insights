import semver from 'semver';
import { fetchJson, limit, type HttpOptions } from '../http.js';
import type { ResolvedPackage, Severity } from '../types.js';
import { cvss3BaseScore, scoreToSeverity } from './cvss.js';

const OSV = 'https://api.osv.dev/v1';
const BATCH = 1000;

export interface Vulnerability {
  id: string;
  aliases: string[];
  summary: string;
  severity: Severity;
  url: string;
  packageName: string;
  /** The package.json name when it differs from packageName (npm alias). */
  alias?: string;
  installedVersion: string;
  fixedVersion: string | null;
  direct: boolean;
  dev: boolean;
}

interface OsvRange {
  type: string;
  events: Array<{ introduced?: string; fixed?: string; last_affected?: string; limit?: string }>;
}
interface OsvRecord {
  id: string;
  aliases?: string[];
  summary?: string;
  details?: string;
  severity?: Array<{ type: string; score: string }>;
  database_specific?: { severity?: string };
  affected?: Array<{ package?: { name?: string; ecosystem?: string }; ranges?: OsvRange[] }>;
}
interface Query {
  package: { name: string; ecosystem: 'npm' };
  version: string;
  page_token?: string;
}
interface BatchResponse {
  results: Array<{ vulns?: Array<{ id: string }>; next_page_token?: string }>;
}

/** Looks up every registry package in OSV. Throws HttpError if OSV cannot be reached. */
export async function findVulnerabilities(pkgs: ResolvedPackage[], opts: HttpOptions): Promise<Vulnerability[]> {
  // One entry per name@version; a package is direct if any copy is, dev only if every copy is.
  const unique = new Map<string, ResolvedPackage>();
  for (const p of pkgs) {
    if (p.source !== 'registry') continue;
    const key = `${p.name}@${p.version}`;
    const prev = unique.get(key);
    unique.set(key, prev ? { ...prev, direct: prev.direct || p.direct, dev: prev.dev && p.dev } : p);
  }
  const list = [...unique.values()];

  const idsByPackage = await queryAll(list, opts);
  const allIds = [...new Set([...idsByPackage.values()].flat())];
  const run = limit(opts.concurrency ?? 16);
  const records = new Map(
    await Promise.all(
      allIds.map((id) =>
        run(async () => [id, await fetchJson<OsvRecord>(`${OSV}/vulns/${encodeURIComponent(id)}`, {}, opts)] as const),
      ),
    ),
  );

  const out: Vulnerability[] = [];
  list.forEach((p, index) => {
    for (const id of idsByPackage.get(index) ?? []) {
      const record = records.get(id)!;
      out.push({
        id,
        aliases: record.aliases ?? [],
        summary: record.summary ?? record.details?.split('\n')[0] ?? id,
        severity: severityOf(record),
        url: `https://osv.dev/vulnerability/${id}`,
        packageName: p.name,
        ...(p.alias ? { alias: p.alias } : {}),
        installedVersion: p.version,
        fixedVersion: fixedVersionFor(record, p.name, p.version),
        direct: p.direct,
        dev: p.dev,
      });
    }
  });
  return out;
}

/** Returns vuln ids per index into `list`, following pagination. */
async function queryAll(list: ResolvedPackage[], opts: HttpOptions): Promise<Map<number, string[]>> {
  const ids = new Map<number, string[]>();
  let pending: Array<{ index: number; query: Query }> = list.map((p, index) => ({
    index,
    query: { package: { name: p.name, ecosystem: 'npm' }, version: p.version },
  }));
  while (pending.length > 0) {
    const next: typeof pending = [];
    for (let start = 0; start < pending.length; start += BATCH) {
      const chunk = pending.slice(start, start + BATCH);
      const res = await fetchJson<BatchResponse>(
        `${OSV}/querybatch`,
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ queries: chunk.map((c) => c.query) }) },
        opts,
      );
      chunk.forEach(({ index, query }, i) => {
        const result = res.results[i];
        const found = (result?.vulns ?? []).map((v) => v.id);
        ids.set(index, [...(ids.get(index) ?? []), ...found]);
        if (result?.next_page_token) next.push({ index, query: { ...query, page_token: result.next_page_token } });
      });
    }
    pending = next;
  }
  return ids;
}

const GITHUB_SEVERITY: Record<string, Severity> = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MODERATE: 'moderate',
  MEDIUM: 'moderate',
  LOW: 'low',
};

function severityOf(record: OsvRecord): Severity {
  const fromGithub = GITHUB_SEVERITY[record.database_specific?.severity?.toUpperCase() ?? ''];
  if (fromGithub) return fromGithub;
  // OSV's malicious-package records rarely carry a rating; installing one is as bad as it gets.
  if (record.id.startsWith('MAL-')) return 'critical';
  for (const s of record.severity ?? []) {
    if (s.type !== 'CVSS_V3') continue;
    const score = cvss3BaseScore(s.score);
    if (score !== null) return scoreToSeverity(score);
  }
  return 'unknown';
}

/** The first fix of the affected range (for this npm package) that contains `installed`. */
function fixedVersionFor(record: OsvRecord, name: string, installed: string): string | null {
  if (!semver.valid(installed)) return null;
  for (const affected of record.affected ?? []) {
    if (affected.package?.name !== name || affected.package?.ecosystem !== 'npm') continue;
    for (const range of affected.ranges ?? []) {
      if (range.type !== 'SEMVER' && range.type !== 'ECOSYSTEM') continue;
      let introduced: string | null = null;
      for (const event of range.events) {
        if (event.introduced !== undefined) introduced = event.introduced === '0' ? '0.0.0-0' : event.introduced;
        const end = event.fixed ?? event.last_affected;
        if (end === undefined || introduced === null) continue;
        const inRange = semver.gte(installed, introduced) && (event.fixed ? semver.lt(installed, end) : semver.lte(installed, end));
        if (inRange) return event.fixed ?? null;
        introduced = null;
      }
    }
  }
  return null;
}
