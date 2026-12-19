import type { Vulnerability } from './osv/client.js';
import type { DeprecatedDep, OutdatedDep } from './registry.js';
import type { Severity } from './types.js';

export interface Deduction {
  points: number;
  reason: string;
}
export interface ScoreResult {
  score: number;
  deductions: Deduction[];
}

/** Points per finding and the most a category can cost. Documented in the README. */
export const WEIGHTS = {
  vulnerabilities: {
    critical: { each: 15, cap: 45 },
    high: { each: 8, cap: 32 },
    moderate: { each: 3, cap: 15 },
    unknown: { each: 3, cap: 15 },
    low: { each: 1, cap: 5 },
  },
  /** Dev-only vulnerabilities count this fraction of the weight. */
  devFactor: 0.5,
  outdated: { max: 15, major: 1, minorOrPatch: 0.5 },
  deprecated: { each: 3, cap: 9 },
} as const;

const ORDER: Severity[] = ['critical', 'high', 'moderate', 'unknown', 'low'];

export function computeScore(input: {
  vulnerabilities: Vulnerability[];
  outdated: OutdatedDep[];
  deprecated: DeprecatedDep[];
  directCount: number;
}): ScoreResult {
  const deductions: Deduction[] = [];
  const add = (points: number, reason: string) => {
    const rounded = Math.round(points);
    if (rounded > 0) deductions.push({ points: rounded, reason });
  };

  const unique = new Map(input.vulnerabilities.map((v) => [`${v.id}|${v.packageName}|${v.installedVersion}`, v]));
  for (const severity of ORDER) {
    const found = [...unique.values()].filter((v) => v.severity === severity);
    if (found.length === 0) continue;
    const dev = found.filter((v) => v.dev).length;
    const prod = found.length - dev;
    const { each, cap } = WEIGHTS.vulnerabilities[severity];
    add(Math.min(cap, prod * each + dev * each * WEIGHTS.devFactor), describeVulns(severity, found.length, dev));
  }

  if (input.directCount > 0 && input.outdated.length > 0) {
    const weighted = input.outdated.reduce(
      (sum, o) => sum + (o.updateType === 'major' ? WEIGHTS.outdated.major : WEIGHTS.outdated.minorOrPatch),
      0,
    );
    const points = Math.min(WEIGHTS.outdated.max, (WEIGHTS.outdated.max * weighted) / input.directCount);
    add(points, `${input.outdated.length} of ${input.directCount} direct dependencies are outdated`);
  }

  if (input.deprecated.length > 0) {
    const n = input.deprecated.length;
    add(Math.min(WEIGHTS.deprecated.cap, n * WEIGHTS.deprecated.each), `${n} deprecated ${n === 1 ? 'dependency' : 'dependencies'}`);
  }

  const total = deductions.reduce((sum, d) => sum + d.points, 0);
  return { score: Math.max(0, Math.min(100, 100 - total)), deductions };
}

function describeVulns(severity: Severity, count: number, dev: number): string {
  const noun = count === 1 ? 'vulnerability' : 'vulnerabilities';
  const base = severity === 'unknown' ? `${count} ${noun} with unknown severity` : `${count} ${severity} ${noun}`;
  if (dev === 0) return base;
  return dev === count ? `${base} (dev only)` : `${base} (${dev} dev only)`;
}
