import { describe, expect, it } from 'vitest';
import type { Vulnerability } from '../src/osv/client.js';
import type { OutdatedDep } from '../src/registry.js';
import { computeScore } from '../src/score.js';
import type { Severity } from '../src/types.js';

let n = 0;
function vuln(severity: Severity, extra: Partial<Vulnerability> = {}): Vulnerability {
  n++;
  return {
    id: `GHSA-${n}`,
    aliases: [],
    summary: 's',
    severity,
    url: '',
    packageName: `p${n}`,
    installedVersion: '1.0.0',
    fixedVersion: null,
    direct: true,
    dev: false,
    ...extra,
  };
}
const outdated = (updateType: OutdatedDep['updateType']): OutdatedDep => ({
  name: `o${++n}`,
  installed: '1.0.0',
  wanted: null,
  latest: '2.0.0',
  updateType,
  dev: false,
});
const empty = { vulnerabilities: [], outdated: [], deprecated: [], directCount: 10 };

describe('computeScore', () => {
  it('is 100 with nothing found', () => {
    expect(computeScore(empty)).toEqual({ score: 100, deductions: [] });
  });

  it('deducts 15 per production critical', () => {
    const r = computeScore({ ...empty, vulnerabilities: [vuln('critical'), vuln('critical')] });
    expect(r.score).toBe(70);
    expect(r.deductions).toEqual([{ points: 30, reason: '2 critical vulnerabilities' }]);
  });

  it('caps each category', () => {
    const r = computeScore({ ...empty, vulnerabilities: Array.from({ length: 5 }, () => vuln('critical')) });
    expect(r.deductions[0]!.points).toBe(45);
  });

  it('counts dev-only vulnerabilities at half weight', () => {
    const r = computeScore({ ...empty, vulnerabilities: [vuln('high', { dev: true }), vuln('high', { dev: true })] });
    expect(r.deductions).toEqual([{ points: 8, reason: '2 high vulnerabilities (dev only)' }]);
  });

  it('describes a mix of production and dev-only, singular wording', () => {
    const r = computeScore({ ...empty, vulnerabilities: [vuln('moderate'), vuln('moderate', { dev: true }), vuln('low')] });
    expect(r.deductions).toEqual([
      { points: 5, reason: '2 moderate vulnerabilities (1 dev only)' },
      { points: 1, reason: '1 low vulnerability' },
    ]);
  });

  it('weighs unknown severity like moderate', () => {
    const r = computeScore({ ...empty, vulnerabilities: [vuln('unknown')] });
    expect(r.deductions).toEqual([{ points: 3, reason: '1 vulnerability with unknown severity' }]);
  });

  it('counts the same advisory on the same package version once', () => {
    const a = vuln('critical');
    expect(computeScore({ ...empty, vulnerabilities: [a, { ...a }] }).score).toBe(85);
  });

  it('deducts for outdated direct dependencies by share, majors counting full', () => {
    const r = computeScore({ ...empty, outdated: [outdated('major'), outdated('major'), outdated('major'), outdated('major')] });
    expect(r.deductions).toEqual([{ points: 6, reason: '4 of 10 direct dependencies are outdated' }]);
    const minor = computeScore({ ...empty, outdated: [outdated('minor'), outdated('minor'), outdated('minor'), outdated('minor')] });
    expect(minor.deductions[0]!.points).toBe(3);
  });

  it('does not divide by zero without direct dependencies', () => {
    expect(computeScore({ ...empty, directCount: 0, outdated: [outdated('major')] }).score).toBe(100);
  });

  it('deducts 3 per deprecated dependency up to 9', () => {
    const dep = (i: number) => ({ name: `d${i}`, version: '1.0.0', message: 'm' });
    const r = computeScore({ ...empty, deprecated: [dep(1), dep(2), dep(3), dep(4)] });
    expect(r.deductions).toEqual([{ points: 9, reason: '4 deprecated dependencies' }]);
  });

  it('never goes below 0', () => {
    const all: Severity[] = ['critical', 'high', 'moderate', 'unknown', 'low'];
    const vulnerabilities = all.flatMap((s) => Array.from({ length: 10 }, () => vuln(s)));
    const r = computeScore({ vulnerabilities, outdated: Array.from({ length: 10 }, () => outdated('major')), deprecated: [{ name: 'd', version: '1', message: 'm' }, { name: 'e', version: '1', message: 'm' }, { name: 'f', version: '1', message: 'm' }], directCount: 10 });
    expect(r.score).toBe(0);
  });

  it('deductions add up to 100 minus the score', () => {
    const r = computeScore({ ...empty, vulnerabilities: [vuln('high'), vuln('low', { dev: true })], outdated: [outdated('patch')] });
    expect(r.deductions.reduce((s, d) => s + d.points, 0)).toBe(100 - r.score);
  });
});
