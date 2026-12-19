import { describe, expect, it } from 'vitest';
import { parseNpmLockfile } from '../../src/parsers/npm.js';
import { find, fixture, manifestOf } from '../helpers.js';

describe('parseNpmLockfile v3', () => {
  const result = parseNpmLockfile(fixture('npm/v3/package-lock.json'), manifestOf('npm/v3'));
  const pkgs = result.packages;

  it('reports the lockfile version', () => {
    expect(result.manager).toBe('npm');
    expect(result.lockfileVersion).toBe('3');
  });

  it('keeps both versions of a duplicated package', () => {
    expect(find(pkgs, 'debug', '2.6.9')).toBeDefined();
    expect(find(pkgs, 'debug', '4.3.4')).toBeDefined();
  });

  it('marks direct and dev correctly', () => {
    expect(find(pkgs, 'express')).toMatchObject({ direct: true, dev: false, source: 'registry' });
    expect(find(pkgs, 'vitest')).toMatchObject({ direct: true, dev: true });
    expect(find(pkgs, 'tinypool')).toMatchObject({ direct: false, dev: true });
    expect(find(pkgs, 'debug', '2.6.9')).toMatchObject({ direct: false, dev: false });
    expect(find(pkgs, 'debug', '4.3.4')).toMatchObject({ direct: true });
  });

  it('handles scoped packages', () => {
    expect(find(pkgs, '@types/node')).toMatchObject({ version: '20.11.0', direct: true });
  });

  it('resolves npm aliases to the real package name', () => {
    expect(find(pkgs, 'string-width')).toMatchObject({ alias: 'string-width-cjs', version: '4.2.3', direct: true });
  });

  it('classifies git and workspace sources and skips links', () => {
    expect(find(pkgs, 'my-git-dep')).toMatchObject({ source: 'git' });
    expect(find(pkgs, 'app')).toMatchObject({ source: 'workspace' });
    expect(pkgs.filter((p) => p.name === 'app')).toHaveLength(1);
    expect(pkgs.find((p) => p.name === 'fixture-npm-v3')).toBeUndefined();
  });
});

describe('parseNpmLockfile v1', () => {
  const result = parseNpmLockfile(fixture('npm/v1/package-lock.json'), manifestOf('npm/v1'));
  const pkgs = result.packages;

  it('reports the lockfile version', () => {
    expect(result.lockfileVersion).toBe('1');
  });

  it('keeps both versions and reads dev flags from nested deps', () => {
    expect(find(pkgs, 'debug', '2.6.9')).toMatchObject({ direct: false, dev: false });
    expect(find(pkgs, 'debug', '4.3.4')).toMatchObject({ direct: true, dev: false });
    expect(find(pkgs, 'vitest')).toMatchObject({ direct: true, dev: true });
    expect(find(pkgs, 'tinypool')).toMatchObject({ direct: false, dev: true });
  });

  it('classifies git versions and resolves aliases', () => {
    expect(find(pkgs, 'my-git-dep')).toMatchObject({ source: 'git' });
    expect(find(pkgs, 'string-width')).toMatchObject({ alias: 'string-width-cjs', version: '4.2.3' });
  });
});

describe('parseNpmLockfile local directories', () => {
  it('labels a file: dependency outside the project as file, not workspace', () => {
    const { packages } = parseNpmLockfile(fixture('npm/file-dep.json'), { prod: { foo: 'file:../foo' }, dev: {} });
    expect(find(packages, 'foo')).toMatchObject({ version: '2.0.0', source: 'file' });
  });
});
