import { describe, expect, it } from 'vitest';
import { formatReport } from '../src/format.js';
import { makeReport, withIssues } from './fixtures.js';

describe('formatReport', () => {
  const out = formatReport(withIssues, { color: false });

  it('prints the sections in order', () => {
    const order = ['Health score: 70/100', 'Vulnerabilities', 'Outdated', 'Score breakdown', 'Warnings'].map((s) => out.indexOf(s));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('prints one line per vulnerability, outdated dep and deduction', () => {
    expect(out).toContain('critical  lodash 4.17.15 → fixed in 4.17.21  GHSA-jf85-cpcp-j695  Prototype Pollution in lodash');
    expect(out).toContain('express 4.18.2 → 5.1.0 (major)');
    expect(out).toContain('-30  2 critical vulnerabilities');
    expect(out).toContain('"left-pad" is in package.json but not in package-lock.json; run install');
  });

  it('has no escape codes without color', () => {
    expect(out).not.toMatch(/\u001b\[/);
  });

  it('says so when nothing is found', () => {
    const clean = formatReport(makeReport(), { color: false });
    expect(clean).toContain('Health score: 100/100');
    expect(clean).toContain('No known vulnerabilities.');
  });
});
