import { describe, expect, it } from 'vitest';
import { findVulnerabilities } from '../../src/osv/client.js';
import { HttpError } from '../../src/http.js';
import { fakeFetch, osvRecord, pkg, type Call } from '../helpers.js';

const fast = { backoffMs: () => 0 };
const RECORDS: Record<string, string> = {
  'GHSA-jf85-cpcp-j695': 'GHSA-jf85-cpcp-j695.json',
  'GHSA-29mw-wpgm-hmr9': 'GHSA-29mw-wpgm-hmr9.json',
  'TEST-V3-ONLY': 'derived-v3-only.json',
  'TEST-V4-ONLY': 'derived-v4-only.json',
  'TEST-TWO-RANGES': 'derived-two-ranges.json',
};

/** OSV stand-in: `hits` maps "name@version" to the vuln ids that affect it. */
function osv(hits: Record<string, string[]>) {
  return fakeFetch((call: Call) => {
    if (call.url === 'https://api.osv.dev/v1/querybatch') {
      const { queries } = call.body as { queries: Array<{ package: { name: string }; version: string }> };
      return { body: { results: queries.map((q) => ({ vulns: (hits[`${q.package.name}@${q.version}`] ?? []).map((id) => ({ id })) })) } };
    }
    const id = call.url.replace('https://api.osv.dev/v1/vulns/', '');
    return RECORDS[id] ? { body: osvRecord(RECORDS[id]) } : { status: 404 };
  });
}

describe('findVulnerabilities: severity', () => {
  it('uses the GitHub severity when present', async () => {
    const f = osv({ 'lodash@4.17.11': ['GHSA-jf85-cpcp-j695', 'GHSA-29mw-wpgm-hmr9'] });
    const vulns = await findVulnerabilities([pkg('lodash', '4.17.11')], { fetch: f, ...fast });
    expect(vulns.find((v) => v.id === 'GHSA-jf85-cpcp-j695')).toMatchObject({ severity: 'critical', packageName: 'lodash', installedVersion: '4.17.11' });
    expect(vulns.find((v) => v.id === 'GHSA-29mw-wpgm-hmr9')).toMatchObject({ severity: 'moderate' });
  });

  it('computes severity from a CVSS v3 vector when that is all there is', async () => {
    const f = osv({ 'lodash@4.17.15': ['TEST-V3-ONLY'] });
    const [v] = await findVulnerabilities([pkg('lodash', '4.17.15')], { fetch: f, ...fast });
    expect(v!.severity).toBe('high');
  });

  it('reports unknown when only a CVSS v4 vector exists', async () => {
    const f = osv({ 'lodash@4.17.15': ['TEST-V4-ONLY'] });
    const [v] = await findVulnerabilities([pkg('lodash', '4.17.15')], { fetch: f, ...fast });
    expect(v!.severity).toBe('unknown');
  });

  it('keeps id, aliases, summary, link and the package flags', async () => {
    const f = osv({ 'lodash@4.17.11': ['GHSA-jf85-cpcp-j695'] });
    const [v] = await findVulnerabilities([pkg('lodash', '4.17.11', { direct: false, dev: true })], { fetch: f, ...fast });
    expect(v).toMatchObject({
      id: 'GHSA-jf85-cpcp-j695',
      aliases: ['CVE-2019-10744', 'SNYK-JS-LODASH-450202'],
      url: 'https://osv.dev/vulnerability/GHSA-jf85-cpcp-j695',
      direct: false,
      dev: true,
    });
    expect(v!.summary.length).toBeGreaterThan(0);
  });
});

describe('findVulnerabilities: fixed version', () => {
  it('reads the range for the matching package, not the first affected entry', async () => {
    const f = osv({ 'lodash@4.17.11': ['GHSA-jf85-cpcp-j695'], 'lodash-es@4.17.11': ['GHSA-jf85-cpcp-j695'] });
    const vulns = await findVulnerabilities([pkg('lodash', '4.17.11'), pkg('lodash-es', '4.17.11')], { fetch: f, ...fast });
    expect(vulns.find((v) => v.packageName === 'lodash')!.fixedVersion).toBe('4.17.12');
    expect(vulns.find((v) => v.packageName === 'lodash-es')!.fixedVersion).toBe('4.17.14');
  });

  it('picks the range that contains the installed version', async () => {
    const f = osv({ 'lodash@3.8.0': ['TEST-TWO-RANGES'], 'lodash@4.17.15': ['TEST-TWO-RANGES'], 'lodash@3.10.5': ['TEST-TWO-RANGES'] });
    const vulns = await findVulnerabilities([pkg('lodash', '3.8.0'), pkg('lodash', '4.17.15'), pkg('lodash', '3.10.5')], { fetch: f, ...fast });
    const fixed = (v: string) => vulns.find((x) => x.installedVersion === v)!.fixedVersion;
    expect(fixed('3.8.0')).toBe('3.10.2');
    expect(fixed('4.17.15')).toBe('4.17.19');
    expect(fixed('3.10.5')).toBeNull();
  });

  it('returns null when the range has no fix', async () => {
    const f = osv({ 'lodash.trim@4.5.1': ['GHSA-29mw-wpgm-hmr9'] });
    const [v] = await findVulnerabilities([pkg('lodash.trim', '4.5.1')], { fetch: f, ...fast });
    expect(v!.fixedVersion).toBeNull();
  });
});

describe('findVulnerabilities: requests', () => {
  it('batches 1,000 queries per call and skips non-registry packages', async () => {
    const f = osv({});
    const many = Array.from({ length: 2500 }, (_, i) => pkg(`p${i}`, '1.0.0'));
    many.push(pkg('my-git-dep', '1.0.0', { source: 'git' }), pkg('app', '0.0.1', { source: 'workspace' }));
    await findVulnerabilities(many, { fetch: f, ...fast });
    const batches = f.calls.filter((c) => c.url.endsWith('/v1/querybatch'));
    expect(batches).toHaveLength(3);
    expect(batches.every((c) => c.method === 'POST')).toBe(true);
    const names = batches.flatMap((c) => (c.body as { queries: Array<{ package: { name: string; ecosystem: string } }> }).queries);
    expect(names).toHaveLength(2500);
    expect(names.every((q) => q.package.ecosystem === 'npm')).toBe(true);
    expect(names.some((q) => q.package.name === 'my-git-dep' || q.package.name === 'app')).toBe(false);
  });

  it('fetches each vulnerability record once', async () => {
    const f = osv({ 'lodash@4.17.11': ['GHSA-jf85-cpcp-j695'], 'lodash-es@4.17.11': ['GHSA-jf85-cpcp-j695'] });
    await findVulnerabilities([pkg('lodash', '4.17.11'), pkg('lodash-es', '4.17.11')], { fetch: f, ...fast });
    expect(f.calls.filter((c) => c.url.endsWith('/v1/vulns/GHSA-jf85-cpcp-j695'))).toHaveLength(1);
  });

  it('follows next_page_token for a query with more results', async () => {
    const f = fakeFetch((call) => {
      if (call.url.endsWith('/v1/querybatch')) {
        const { queries } = call.body as { queries: Array<{ page_token?: string }> };
        return {
          body: {
            results: queries.map((q) =>
              q.page_token === 'tok'
                ? { vulns: [{ id: 'GHSA-29mw-wpgm-hmr9' }] }
                : { vulns: [{ id: 'GHSA-jf85-cpcp-j695' }], next_page_token: 'tok' },
            ),
          },
        };
      }
      const id = call.url.split('/').pop()!;
      return { body: osvRecord(RECORDS[id]!) };
    });
    const vulns = await findVulnerabilities([pkg('lodash', '4.17.11')], { fetch: f, ...fast });
    expect(vulns.map((v) => v.id).sort()).toEqual(['GHSA-29mw-wpgm-hmr9', 'GHSA-jf85-cpcp-j695']);
  });

  it('fails instead of reporting nothing when OSV is unreachable', async () => {
    let calls = 0;
    const down = (async () => {
      calls++;
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    await expect(findVulnerabilities([pkg('lodash', '4.17.11')], { fetch: down, ...fast })).rejects.toBeInstanceOf(HttpError);
    expect(calls).toBe(4);
  });
});
