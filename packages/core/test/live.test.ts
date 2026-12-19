import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scan } from '../src/index.js';
import { FIXTURES } from './helpers.js';

// Talks to the real OSV and npm registry. Run with NODE_CHECKUP_LIVE=1.
describe.runIf(process.env.NODE_CHECKUP_LIVE === '1')('live scan', () => {
  it('finds rated vulnerabilities in a fixture that pins an old lodash', async () => {
    const report = await scan(join(FIXTURES, 'npm/v3'));
    const lodash = report.vulnerabilities.filter((v) => v.packageName === 'lodash');
    expect(lodash.length).toBeGreaterThan(0);
    expect(lodash.some((v) => v.severity !== 'unknown')).toBe(true);
    expect(report.outdated.some((o) => o.name === 'lodash')).toBe(true);
  }, 60_000);
});
