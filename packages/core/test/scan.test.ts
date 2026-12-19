import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HttpError, scan, VERSION, type Report } from '../src/index.js';
import { fakeFetch, FIXTURES, osvRecord, type Call } from './helpers.js';

const dir = join(FIXTURES, 'npm/v3');
const fast = { backoffMs: () => 0 };

function world() {
  return fakeFetch((call: Call) => {
    if (call.url.endsWith('/v1/querybatch')) {
      const { queries } = call.body as { queries: Array<{ package: { name: string }; version: string }> };
      const hits: Record<string, string[]> = { 'lodash@4.17.15': ['GHSA-29mw-wpgm-hmr9', 'TEST-V3-ONLY'], 'tinypool@0.8.0': ['TEST-V4-ONLY'] };
      return { body: { results: queries.map((q) => ({ vulns: (hits[`${q.package.name}@${q.version}`] ?? []).map((id) => ({ id })) })) } };
    }
    if (call.url.includes('/v1/vulns/')) {
      const id = call.url.split('/').pop()!;
      const file = { 'GHSA-29mw-wpgm-hmr9': 'GHSA-29mw-wpgm-hmr9.json', 'TEST-V3-ONLY': 'derived-v3-only.json', 'TEST-V4-ONLY': 'derived-v4-only.json' }[id]!;
      return { body: osvRecord(file) };
    }
    const name = decodeURIComponent(call.url.replace('https://registry.npmjs.org/', ''));
    const latest: Record<string, string> = { express: '5.1.0', lodash: '4.17.21' };
    const v = latest[name];
    return v ? { body: { 'dist-tags': { latest: v }, versions: { [v]: {} } } } : { body: { 'dist-tags': { latest: '0.0.1' }, versions: {} } };
  });
}

describe('scan', () => {
  it('returns a complete report', async () => {
    const report: Report = await scan(dir, { fetch: world(), ...fast });
    expect(report.schemaVersion).toBe(1);
    expect(report.tool).toEqual({ name: 'node-checkup', version: VERSION });
    expect(report.project).toEqual({ dir, manager: 'npm', lockfile: 'package-lock.json' });
    expect(report.vulnerabilities.map((v) => [v.severity, v.packageName])).toEqual([
      ['high', 'lodash'],
      ['moderate', 'lodash'],
      ['unknown', 'tinypool'],
    ]);
    expect(report.summary.bySeverity).toEqual({ critical: 0, high: 1, moderate: 1, unknown: 1, low: 0 });
    expect(report.outdated.map((o) => o.name)).toEqual(['express', 'lodash']);
    expect(report.summary.outdated).toBe(2);
    expect(report.score.score).toBe(100 - report.score.deductions.reduce((s, d) => s + d.points, 0));
  });

  it('lists non-registry packages as unchecked, but not the project\'s own workspaces', async () => {
    const report = await scan(dir, { fetch: world(), ...fast });
    expect(report.unchecked).toEqual(
      expect.arrayContaining([{ name: 'my-git-dep', version: '1.0.0', reason: 'not from the npm registry' }]),
    );
    expect(report.unchecked.map((u) => u.name)).not.toContain('app');
    expect(report.summary.unchecked).toBe(report.unchecked.length);
  });

  it('drops dev packages before any request with prodOnly', async () => {
    const f = world();
    const report = await scan(dir, { fetch: f, prodOnly: true, ...fast });
    const sent = JSON.stringify(f.calls);
    expect(sent).not.toContain('vitest');
    expect(sent).not.toContain('tinypool');
    expect(report.vulnerabilities.some((v) => v.packageName === 'tinypool')).toBe(false);
  });

  it('makes no registry calls when outdated checks are off', async () => {
    const f = world();
    const report = await scan(dir, { fetch: f, outdated: false, ...fast });
    expect(f.calls.some((c) => c.url.startsWith('https://registry.npmjs.org'))).toBe(false);
    expect(report.outdated).toEqual([]);
  });

  it('fails when OSV is unreachable', async () => {
    const down = (async (url: string | URL | Request) => {
      if (String(url).includes('osv.dev')) throw new TypeError('fetch failed');
      return new Response('{}');
    }) as typeof fetch;
    await expect(scan(dir, { fetch: down, ...fast })).rejects.toBeInstanceOf(HttpError);
  });
});

describe('scan with local directories', () => {
  it('still lists file: and link: packages from outside the project as unchecked', async () => {
    const { mkdtempSync, writeFileSync, copyFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const d = mkdtempSync(join(tmpdir(), 'node-checkup-'));
    writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'root', dependencies: { foo: 'file:../foo' } }));
    copyFileSync(join(FIXTURES, 'npm/file-dep.json'), join(d, 'package-lock.json'));
    const report = await scan(d, { fetch: world(), outdated: false, ...fast });
    expect(report.unchecked).toEqual([{ name: 'foo', version: '2.0.0', reason: 'not from the npm registry' }]);
  });
});
