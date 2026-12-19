import { describe, expect, it } from 'vitest';
import { parsePnpmKey, parsePnpmLockfile } from '../../src/parsers/pnpm.js';
import { find, fixture, manifestOf } from '../helpers.js';

describe('parsePnpmKey', () => {
  it('parses v5 keys with peer suffixes', () => {
    expect(parsePnpmKey('/@babel/core/7.24.0_supports-color@8.1.1', true)).toEqual({ name: '@babel/core', version: '7.24.0' });
    expect(parsePnpmKey('/ms/2.1.2', true)).toEqual({ name: 'ms', version: '2.1.2' });
  });

  it('parses v6 keys with peer suffixes', () => {
    expect(parsePnpmKey('/@babel/core@7.24.0(supports-color@8.1.1)', false)).toEqual({ name: '@babel/core', version: '7.24.0' });
  });

  it('parses v9 keys', () => {
    expect(parsePnpmKey('@babel/core@7.24.0', false)).toEqual({ name: '@babel/core', version: '7.24.0' });
    expect(parsePnpmKey('debug@4.3.4(supports-color@8.1.1)', false)).toEqual({ name: 'debug', version: '4.3.4' });
  });
});

for (const v of ['v6', 'v9'] as const) {
  describe(`parsePnpmLockfile ${v}`, () => {
    const result = parsePnpmLockfile(fixture(`pnpm/${v}/pnpm-lock.yaml`), manifestOf(`pnpm/${v}`));
    const pkgs = result.packages;

    it('reports the lockfile version', () => {
      expect(result.manager).toBe('pnpm');
      expect(result.lockfileVersion).toBe(v === 'v6' ? '6.0' : '9.0');
    });

    it('collapses peer variants into one package and keeps duplicate versions', () => {
      expect(pkgs.filter((p) => p.name === 'debug' && p.version === '4.3.4')).toHaveLength(1);
      expect(find(pkgs, 'debug', '2.6.9')).toBeDefined();
      expect(find(pkgs, '@babel/core')).toMatchObject({ version: '7.24.0', direct: true, dev: false });
    });

    it('marks direct and dev correctly', () => {
      expect(find(pkgs, 'express')).toMatchObject({ direct: true, dev: false, source: 'registry' });
      expect(find(pkgs, 'debug', '4.3.4')).toMatchObject({ direct: true, dev: false });
      expect(find(pkgs, 'vitest')).toMatchObject({ direct: true, dev: true });
      expect(find(pkgs, 'tinypool')).toMatchObject({ direct: false, dev: true });
      expect(find(pkgs, 'debug', '2.6.9')).toMatchObject({ dev: true });
      expect(find(pkgs, 'ms', '2.1.2')).toMatchObject({ dev: false });
      expect(find(pkgs, 'supports-color')).toMatchObject({ direct: false, dev: false });
    });

    it('classifies workspace links and git tarballs', () => {
      expect(find(pkgs, 'app')).toMatchObject({ source: 'workspace', direct: true });
      expect(find(pkgs, 'my-git-dep')).toMatchObject({ source: 'git', version: '1.0.0', direct: true });
    });

    it('parses CRLF line endings exactly like LF', () => {
      const text = fixture(`pnpm/${v}/pnpm-lock.yaml`);
      expect(parsePnpmLockfile(text.replace(/\n/g, '\r\n'), manifestOf(`pnpm/${v}`))).toEqual(result);
    });
  });
}

describe('parsePnpmLockfile v5', () => {
  const v5 = [
    'lockfileVersion: 5.4',
    'specifiers:',
    "  '@babel/core': ^7.24.0",
    '  vitest: ^1.0.0',
    'dependencies:',
    "  '@babel/core': 7.24.0_supports-color@8.1.1",
    'devDependencies:',
    '  vitest: 1.2.0',
    'packages:',
    '  /@babel/core/7.24.0_supports-color@8.1.1:',
    '    resolution: {integrity: sha512-a}',
    '    dependencies:',
    '      supports-color: 8.1.1',
    '    dev: false',
    '  /supports-color/8.1.1:',
    '    resolution: {integrity: sha512-b}',
    '    dev: false',
    '  /vitest/1.2.0:',
    '    resolution: {integrity: sha512-c}',
    '    dev: true',
    '',
  ].join('\n');
  const pkgs = parsePnpmLockfile(v5, { prod: { '@babel/core': '^7.24.0' }, dev: { vitest: '^1.0.0' } }).packages;

  it('reads top-level importer and dev flags', () => {
    expect(find(pkgs, '@babel/core')).toMatchObject({ version: '7.24.0', direct: true, dev: false });
    expect(find(pkgs, 'supports-color')).toMatchObject({ direct: false, dev: false });
    expect(find(pkgs, 'vitest')).toMatchObject({ direct: true, dev: true });
  });
});

describe('parsePnpmLockfile v9 workspaces', () => {
  const lock = [
    "lockfileVersion: '9.0'",
    'importers:',
    '  .:',
    '    devDependencies:',
    '      vitest:',
    '        specifier: ^3.0.0',
    '        version: 3.2.7',
    '  packages/cli:',
    '    dependencies:',
    '      semver:',
    '        specifier: ^7.0.0',
    '        version: 7.8.6',
    '    devDependencies:',
    '      tsup:',
    '        specifier: ^8.0.0',
    '        version: 8.5.1',
    'packages:',
    '  vitest@3.2.7:',
    '    resolution: {integrity: sha512-a}',
    '  semver@7.8.6:',
    '    resolution: {integrity: sha512-b}',
    '  tsup@8.5.1:',
    '    resolution: {integrity: sha512-c}',
    '  esbuild@0.27.7:',
    '    resolution: {integrity: sha512-d}',
    'snapshots:',
    '  vitest@3.2.7: {}',
    '  semver@7.8.6: {}',
    '  tsup@8.5.1:',
    '    dependencies:',
    '      esbuild: 0.27.7',
    '  esbuild@0.27.7: {}',
    '',
  ].join('\n');
  const pkgs = parsePnpmLockfile(lock, { prod: {}, dev: { vitest: '^3.0.0' } }).packages;

  it('classifies dev and prod across every workspace, not just the root', () => {
    expect(find(pkgs, 'esbuild')).toMatchObject({ dev: true, direct: false });
    expect(find(pkgs, 'tsup')).toMatchObject({ dev: true, direct: false });
    expect(find(pkgs, 'semver')).toMatchObject({ dev: false, direct: false });
    expect(find(pkgs, 'vitest')).toMatchObject({ dev: true, direct: true });
  });
});

describe('parsePnpmLockfile link: dependencies', () => {
  it('labels a link: outside the project as link, not workspace', () => {
    const { packages } = parsePnpmLockfile(fixture('pnpm/link-outside.yaml'), { prod: { bar: 'link:../bar' }, dev: {} });
    expect(find(packages, 'bar')).toMatchObject({ source: 'link' });
  });
});

describe('parsePnpmLockfile from pnpm 11+', () => {
  // pnpm 11+ puts a small document pinning pnpm itself before the project's lockfile.
  const env = "---\nlockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    configDependencies: {}\n    packageManagerDependencies:\n      pnpm:\n        specifier: 12.29.0\n        version: 12.29.0\n\npackages:\n\n  pnpm@12.29.0:\n    resolution: {integrity: sha512-x}\n\nsnapshots:\n\n  pnpm@12.29.0: {}\n\n---\n";
  const plain = parsePnpmLockfile(fixture('pnpm/v9/pnpm-lock.yaml'), manifestOf('pnpm/v9'));
  const both = parsePnpmLockfile(env + fixture('pnpm/v9/pnpm-lock.yaml'), manifestOf('pnpm/v9'));

  it('reads the project document and ignores the pnpm pin', () => {
    expect(both.packages).toEqual(plain.packages);
    expect(find(both.packages, 'pnpm')).toBeUndefined();
  });
});
