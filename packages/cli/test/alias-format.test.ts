import { describe, expect, it } from 'vitest';
import { formatReport } from '../src/format.js';
import { withIssues } from './fixtures.js';

describe('review fix: aliases in the report', () => {
  it('shows the package.json name with the real name in brackets', () => {
    const report = {
      ...withIssues,
      vulnerabilities: [{ ...withIssues.vulnerabilities[0]!, alias: 'foo' }],
      outdated: [{ ...withIssues.outdated[0]!, alias: 'web' }],
    };
    const out = formatReport(report, { color: false });
    expect(out).toContain('critical  foo (lodash) 4.17.15 → fixed in 4.17.21');
    expect(out).toContain('web (express) 4.18.2 → 5.1.0 (major)');
  });
});
