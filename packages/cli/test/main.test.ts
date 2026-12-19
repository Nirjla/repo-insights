import { describe, expect, it } from 'vitest';
import { HttpError, ScanError, type Report } from '@node-checkup/core';
import { main } from '../src/main.js';
import { highOnly, makeReport, withIssues } from './fixtures.js';

function run(argv: string[], result: Report | Error) {
  let stdout = '';
  let stderr = '';
  const io = { stdout: (s: string) => void (stdout += s), stderr: (s: string) => void (stderr += s), isTTY: false };
  const scan = async () => {
    if (result instanceof Error) throw result;
    return result;
  };
  return main(argv, io, { scan }).then((code) => ({ code, stdout, stderr }));
}

describe('main', () => {
  it('prints JSON equal to the report', async () => {
    const r = await run(['--json'], withIssues);
    expect(JSON.parse(r.stdout)).toEqual(withIssues);
    expect(r.code).toBe(0);
  });

  it('exits 0 with no issues', async () => {
    expect((await run([], makeReport())).code).toBe(0);
  });

  it('exits 1 when a vulnerability reaches --fail-on', async () => {
    expect((await run(['--fail-on', 'high'], highOnly)).code).toBe(1);
    expect((await run(['--fail-on', 'critical'], highOnly)).code).toBe(0);
    expect((await run(['--fail-on', 'low'], highOnly)).code).toBe(1);
  });

  it('exits 2 with a plain message on scan errors', async () => {
    for (const err of [new ScanError('No package.json found in /x'), new HttpError('Could not reach api.osv.dev: fetch failed')]) {
      const r = await run([], err);
      expect(r.code).toBe(2);
      expect(r.stderr).toContain(err.message);
      expect(r.stderr).not.toContain('    at ');
    }
  });

  it('exits 2 with usage on bad arguments', async () => {
    const r = await run(['--fail-on', 'banana'], makeReport());
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('Usage: node-checkup [dir] [options]');
  });

  it('prints help and version', async () => {
    expect((await run(['--help'], makeReport())).stdout).toContain('--fail-on <severity>');
    expect((await run(['--version'], makeReport())).stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
