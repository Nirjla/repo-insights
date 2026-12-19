import { HttpError, scan as coreScan, ScanError, VERSION, type Report, type Severity } from '@node-checkup/core';
import { parseCliArgs, USAGE, UsageError, type FailOn } from './args.js';
import { formatReport } from './format.js';

export interface Io {
  stdout: (s: string) => void;
  stderr: (s: string) => void;
  isTTY: boolean;
}

const RANK: Record<Severity, number> = { critical: 4, high: 3, moderate: 2, unknown: 2, low: 1 };

/** Runs the CLI and returns the exit code: 0 ok, 1 issues at or above --fail-on, 2 error. */
export async function main(argv: string[], io: Io, deps: { scan?: typeof coreScan } = {}): Promise<number> {
  let args;
  try {
    args = parseCliArgs(argv);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    io.stderr(`node-checkup: ${err.message}\n\n${USAGE}`);
    return 2;
  }
  if (args.help) {
    io.stdout(USAGE);
    return 0;
  }
  if (args.version) {
    io.stdout(`${VERSION}\n`);
    return 0;
  }

  let report: Report;
  try {
    report = await (deps.scan ?? coreScan)(args.dir, { prodOnly: args.prod, outdated: args.outdated });
  } catch (err) {
    const known = err instanceof ScanError || err instanceof HttpError;
    io.stderr(`node-checkup: ${known ? (err as Error).message : `unexpected error: ${(err as Error).message}`}\n`);
    return 2;
  }

  io.stdout(args.json ? `${JSON.stringify(report, null, 2)}\n` : formatReport(report, { color: io.isTTY }));
  return failed(report, args.failOn) ? 1 : 0;
}

function failed(report: Report, failOn: FailOn | null): boolean {
  if (!failOn) return false;
  return report.vulnerabilities.some((v) => RANK[v.severity] >= RANK[failOn]);
}
