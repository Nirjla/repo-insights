import pc from 'picocolors';
import type { Report, Severity } from '@node-checkup/core';

export function formatReport(report: Report, opts: { color: boolean }): string {
  const c = pc.createColors(opts.color);
  const sev: Record<Severity, (s: string) => string> = {
    critical: (s) => c.bold(c.red(s)),
    high: c.red,
    moderate: c.yellow,
    unknown: c.magenta,
    low: c.dim,
  };
  const scoreColor = report.score.score >= 80 ? c.green : report.score.score >= 50 ? c.yellow : c.red;
  const lines: string[] = [];
  const section = (title: string) => lines.push('', c.bold(title));

  const where = report.project.lockfile ? `${report.project.manager} (${report.project.lockfile})` : 'no lockfile';
  lines.push(c.dim(`node-checkup ${report.tool.version}  ${report.project.dir}  ${where}  ${report.summary.packages} packages`));
  lines.push(c.bold(`Health score: ${scoreColor(`${report.score.score}/100`)}`));

  section('Vulnerabilities');
  if (report.vulnerabilities.length === 0) {
    lines.push('  No known vulnerabilities.');
  } else {
    for (const v of report.vulnerabilities) {
      const fix = v.fixedVersion ? `fixed in ${v.fixedVersion}` : 'no fix yet';
      const tags = [v.dev ? 'dev' : null, v.direct ? null : 'transitive'].filter(Boolean);
      const tail = tags.length > 0 ? c.dim(`  (${tags.join(', ')})`) : '';
      lines.push(`  ${sev[v.severity](v.severity.padEnd(10))}${label(v.packageName, v.alias)} ${v.installedVersion} → ${fix}  ${c.dim(v.id)}  ${v.summary}${tail}`);
    }
  }

  if (report.outdated.length > 0) {
    section('Outdated');
    for (const o of report.outdated) {
      const wanted = o.wanted && o.wanted !== o.latest && o.wanted !== o.installed ? c.dim(`  (${o.wanted} fits your range)`) : '';
      lines.push(`  ${label(o.name, o.alias)} ${o.installed} → ${o.latest} (${o.updateType})${o.dev ? c.dim(' dev') : ''}${wanted}`);
    }
  }

  if (report.deprecated.length > 0) {
    section('Deprecated');
    for (const d of report.deprecated) lines.push(`  ${label(d.name, d.alias)} ${d.version}: ${d.message}`);
  }

  if (report.unchecked.length > 0) {
    section('Not checked');
    for (const u of report.unchecked) lines.push(c.dim(`  ${u.name} ${u.version}: ${u.reason}`));
  }

  if (report.score.deductions.length > 0) {
    section('Score breakdown');
    for (const d of report.score.deductions) lines.push(`  ${`-${d.points}`.padStart(3)}  ${d.reason}`);
  }

  if (report.warnings.length > 0) {
    section('Warnings');
    for (const w of report.warnings) lines.push(c.yellow(`  ${w}`));
  }

  return `${lines.join('\n')}\n`;
}

/** "foo (lodash)" for an npm alias, else the plain name. */
function label(name: string, alias?: string): string {
  return alias ? `${alias} (${name})` : name;
}
