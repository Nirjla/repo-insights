import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCliArgs, UsageError } from '../src/args.js';

describe('parseCliArgs', () => {
  it('defaults to the current directory and all checks', () => {
    expect(parseCliArgs([])).toEqual({ dir: process.cwd(), json: false, prod: false, failOn: null, outdated: true, help: false, version: false });
  });

  it('parses a directory and options', () => {
    expect(parseCliArgs(['./app', '--fail-on', 'high', '--prod', '--json', '--no-outdated'])).toMatchObject({
      dir: resolve('./app'),
      failOn: 'high',
      prod: true,
      json: true,
      outdated: false,
    });
  });

  it('parses short flags', () => {
    expect(parseCliArgs(['-h']).help).toBe(true);
    expect(parseCliArgs(['-v']).version).toBe(true);
  });

  it('rejects bad input', () => {
    expect(() => parseCliArgs(['--fail-on', 'banana'])).toThrow(UsageError);
    expect(() => parseCliArgs(['--nope'])).toThrow(UsageError);
    expect(() => parseCliArgs(['a', 'b'])).toThrow(UsageError);
  });
});
