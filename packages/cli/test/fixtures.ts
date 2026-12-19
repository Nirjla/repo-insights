import type { Report } from '@node-checkup/core';

export function makeReport(overrides: Partial<Report> = {}): Report {
  return {
    schemaVersion: 1,
    tool: { name: 'node-checkup', version: '0.1.0' },
    project: { dir: '/app', manager: 'npm', lockfile: 'package-lock.json' },
    warnings: [],
    summary: {
      packages: 0,
      direct: 0,
      bySeverity: { critical: 0, high: 0, moderate: 0, unknown: 0, low: 0 },
      outdated: 0,
      deprecated: 0,
      unchecked: 0,
    },
    vulnerabilities: [],
    outdated: [],
    deprecated: [],
    unchecked: [],
    score: { score: 100, deductions: [] },
    ...overrides,
  };
}

export const withIssues = makeReport({
  warnings: ['"left-pad" is in package.json but not in package-lock.json; run install'],
  summary: {
    packages: 120,
    direct: 10,
    bySeverity: { critical: 2, high: 0, moderate: 0, unknown: 0, low: 0 },
    outdated: 1,
    deprecated: 0,
    unchecked: 0,
  },
  vulnerabilities: [
    {
      id: 'GHSA-jf85-cpcp-j695',
      aliases: ['CVE-2019-10744'],
      summary: 'Prototype Pollution in lodash',
      severity: 'critical',
      url: 'https://osv.dev/vulnerability/GHSA-jf85-cpcp-j695',
      packageName: 'lodash',
      installedVersion: '4.17.15',
      fixedVersion: '4.17.21',
      direct: true,
      dev: false,
    },
  ],
  outdated: [{ name: 'express', installed: '4.18.2', wanted: '4.21.2', latest: '5.1.0', updateType: 'major', dev: false }],
  score: { score: 70, deductions: [{ points: 30, reason: '2 critical vulnerabilities' }] },
});

export const highOnly = makeReport({
  summary: { ...withIssues.summary, bySeverity: { critical: 0, high: 1, moderate: 0, unknown: 0, low: 0 } },
  vulnerabilities: [{ ...withIssues.vulnerabilities[0]!, severity: 'high' }],
});
