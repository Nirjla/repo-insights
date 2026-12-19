import { cpSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadProject, ScanError } from '../src/project.js';
import { find, FIXTURES } from './helpers.js';

const dirs: string[] = [];
function tempDir(fromFixture?: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'node-checkup-'));
  dirs.push(dir);
  if (fromFixture) cpSync(join(FIXTURES, fromFixture), dir, { recursive: true });
  return dir;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('loadProject', () => {
  it('fails clearly when there is no package.json', async () => {
    const dir = tempDir();
    await expect(loadProject(dir)).rejects.toThrow(ScanError);
    await expect(loadProject(dir)).rejects.toThrow(`No package.json found in ${dir}`);
  });

  it('detects pnpm from pnpm-lock.yaml', async () => {
    const project = await loadProject(tempDir('pnpm/v9'));
    expect(project.manager).toBe('pnpm');
    expect(project.lockfile).toBe('pnpm-lock.yaml');
    expect(find(project.packages, 'express')).toBeDefined();
    expect(project.manifest.dev).toEqual({ vitest: '^1.0.0' });
  });

  it('detects npm and yarn', async () => {
    expect((await loadProject(tempDir('npm/v3'))).manager).toBe('npm');
    expect((await loadProject(tempDir('yarn/berry'))).lockfile).toBe('yarn.lock');
  });

  it('prefers the packageManager field when several lockfiles exist', async () => {
    const dir = tempDir('pnpm/v9');
    cpSync(join(FIXTURES, 'npm/v3/package-lock.json'), join(dir, 'package-lock.json'));
    const pkg = { name: 'x', packageManager: 'pnpm@9.0.0', dependencies: { express: '^4.18.0' } };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    const project = await loadProject(dir);
    expect(project.lockfile).toBe('pnpm-lock.yaml');
    expect(project.warnings).toContain('Found package-lock.json and pnpm-lock.yaml; using pnpm-lock.yaml.');
  });

  it('otherwise uses the most recently modified lockfile', async () => {
    const dir = tempDir('pnpm/v9');
    cpSync(join(FIXTURES, 'npm/v3/package-lock.json'), join(dir, 'package-lock.json'));
    utimesSync(join(dir, 'pnpm-lock.yaml'), new Date('2020-01-01'), new Date('2020-01-01'));
    const project = await loadProject(dir);
    expect(project.lockfile).toBe('package-lock.json');
    expect(project.warnings).toContain('Found package-lock.json and pnpm-lock.yaml; using package-lock.json.');
  });

  it('falls back to package.json ranges when there is no lockfile', async () => {
    const dir = tempDir();
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ dependencies: { express: '^4.18.0', weird: 'not a range', alias: 'npm:string-width@^4.2.0' }, devDependencies: { vitest: '~1.2.0' } }),
    );
    const project = await loadProject(dir);
    expect(project.manager).toBeNull();
    expect(project.lockfile).toBeNull();
    expect(find(project.packages, 'express')).toMatchObject({ version: '4.18.0', direct: true, dev: false, source: 'registry' });
    expect(find(project.packages, 'vitest')).toMatchObject({ version: '1.2.0', dev: true });
    expect(find(project.packages, 'weird')).toMatchObject({ source: 'other' });
    expect(find(project.packages, 'string-width')).toMatchObject({ alias: 'alias', version: '4.2.0' });
    expect(project.warnings).toContain(
      'No lockfile found; versions are estimated from package.json ranges and transitive dependencies are not checked.',
    );
  });

  it('warns when package.json lists a dependency the lockfile lacks', async () => {
    const dir = tempDir('npm/v3');
    const pkg = JSON.parse(JSON.stringify({ name: 'x', dependencies: { express: '^4.18.0', 'left-pad': '^1.3.0' } }));
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    const project = await loadProject(dir);
    expect(project.warnings).toContain('"left-pad" is in package.json but not in package-lock.json; run install');
    expect(project.warnings.filter((w) => w.includes('express'))).toEqual([]);
  });

  it('does not warn about the project\'s own workspaces or local specs', async () => {
    const dir = tempDir('yarn/v1');
    const { mkdirSync } = await import('node:fs');
    mkdirSync(join(dir, 'packages', 'app'), { recursive: true });
    writeFileSync(join(dir, 'packages', 'app', 'package.json'), JSON.stringify({ name: '@me/app', version: '1.0.0' }));
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    pkg.workspaces = ['packages/*'];
    pkg.dependencies = { ...pkg.dependencies, '@me/app': '1.0.0', 'local-thing': 'file:../thing', 'ws-thing': 'workspace:*' };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    const project = await loadProject(dir);
    expect(project.warnings.filter((w) => w.includes('run install'))).toEqual([]);
  });

  it('reads the object form of workspaces too', async () => {
    const dir = tempDir('yarn/v1');
    const { mkdirSync } = await import('node:fs');
    mkdirSync(join(dir, 'tools', 'cli'), { recursive: true });
    writeFileSync(join(dir, 'tools', 'cli', 'package.json'), JSON.stringify({ name: 'my-cli' }));
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    pkg.workspaces = { packages: ['tools/cli'] };
    pkg.dependencies = { ...pkg.dependencies, 'my-cli': '*' };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    const project = await loadProject(dir);
    expect(project.warnings.filter((w) => w.includes('my-cli'))).toEqual([]);
  });


  it.each(['packages/*/', 'packages/**', 'packages\\*', './packages/*'])('understands the workspace pattern %s', async (pattern) => {
    const dir = tempDir('yarn/v1');
    const { mkdirSync } = await import('node:fs');
    mkdirSync(join(dir, 'packages', 'app'), { recursive: true });
    writeFileSync(join(dir, 'packages', 'app', 'package.json'), JSON.stringify({ name: '@me/app' }));
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    pkg.workspaces = [pattern];
    pkg.dependencies = { ...pkg.dependencies, '@me/app': '*' };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    expect((await loadProject(dir)).warnings.filter((w) => w.includes('@me/app'))).toEqual([]);
  });

  it('still warns about a missing file: dependency in an npm project', async () => {
    const dir = tempDir('npm/v3');
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    pkg.dependencies = { ...pkg.dependencies, 'not-installed': 'file:../nope' };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    expect((await loadProject(dir)).warnings).toContain('"not-installed" is in package.json but not in package-lock.json; run install');
  });

  it('reports a malformed lockfile by name', async () => {
    const dir = tempDir('npm/v3');
    writeFileSync(join(dir, 'package-lock.json'), '{ not json');
    await expect(loadProject(dir)).rejects.toThrow(/package-lock\.json/);
    await expect(loadProject(dir)).rejects.toThrow(ScanError);
  });
});
