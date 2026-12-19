import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { Severity } from '@node-checkup/core';

export type FailOn = Exclude<Severity, 'unknown'>;

export interface CliArgs {
  dir: string;
  json: boolean;
  prod: boolean;
  failOn: FailOn | null;
  outdated: boolean;
  help: boolean;
  version: boolean;
}

export class UsageError extends Error {
  override name = 'UsageError';
}

export const USAGE = `Usage: node-checkup [dir] [options]

Scan a Node.js project's dependencies for vulnerabilities, outdated and deprecated packages.

Options:
  --json                 Print the report as JSON
  --prod                 Only check production dependencies
  --fail-on <severity>   Exit with code 1 if a vulnerability is at or above: critical, high, moderate, low
  --no-outdated          Skip the outdated and deprecated checks
  -v, --version          Print the version
  -h, --help             Show this help
`;

const FAIL_ON: FailOn[] = ['critical', 'high', 'moderate', 'low'];

export function parseCliArgs(argv: string[]): CliArgs {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        json: { type: 'boolean', default: false },
        prod: { type: 'boolean', default: false },
        'fail-on': { type: 'string' },
        'no-outdated': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    });
  } catch (err) {
    throw new UsageError((err as Error).message);
  }
  const { values, positionals } = parsed;
  if (positionals.length > 1) throw new UsageError(`Expected at most one directory, got: ${positionals.join(', ')}`);
  const failOn = values['fail-on'];
  if (failOn !== undefined && !FAIL_ON.includes(failOn as FailOn)) {
    throw new UsageError(`--fail-on must be one of: ${FAIL_ON.join(', ')}`);
  }
  return {
    dir: positionals[0] ? resolve(positionals[0]) : process.cwd(),
    json: values.json,
    prod: values.prod,
    failOn: (failOn as FailOn | undefined) ?? null,
    outdated: !values['no-outdated'],
    help: values.help,
    version: values.version,
  };
}
