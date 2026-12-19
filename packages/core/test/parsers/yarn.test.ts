import { describe, expect, it } from 'vitest';
import { parseYarnLockfile } from '../../src/parsers/yarn.js';
import { find, fixture, manifestOf } from '../helpers.js';

for (const flavor of ['v1', 'berry'] as const) {
  describe(`parseYarnLockfile ${flavor}`, () => {
    const result = parseYarnLockfile(fixture(`yarn/${flavor}/yarn.lock`), manifestOf(`yarn/${flavor}`));
    const pkgs = result.packages;

    it('collapses a multi-range key into one package', () => {
      expect(pkgs.filter((p) => p.name === 'lodash')).toHaveLength(1);
      expect(find(pkgs, 'lodash')).toMatchObject({ version: '4.17.21', direct: true, dev: false });
    });

    it('keeps both versions of a duplicated package', () => {
      expect(find(pkgs, 'debug', '2.6.9')).toMatchObject({ direct: false });
      expect(find(pkgs, 'debug', '4.3.4')).toMatchObject({ direct: true });
    });

    it('handles scoped packages', () => {
      expect(find(pkgs, '@babel/code-frame')).toMatchObject({ version: '7.23.5', direct: true });
    });

    it('marks packages reachable only from devDependencies as dev', () => {
      expect(find(pkgs, 'vitest')).toMatchObject({ direct: true, dev: true });
      expect(find(pkgs, 'tinypool')).toMatchObject({ dev: true });
      expect(find(pkgs, 'debug', '2.6.9')).toMatchObject({ dev: true });
      expect(find(pkgs, 'ms', '2.0.0')).toMatchObject({ dev: true });
      expect(find(pkgs, 'ms', '2.1.2')).toMatchObject({ dev: false });
    });

    it('classifies git deps', () => {
      expect(find(pkgs, 'my-git-dep')).toMatchObject({ source: 'git' });
    });
  });
}

describe('parseYarnLockfile v1 specifics', () => {
  it('reports lockfile version 1', () => {
    expect(parseYarnLockfile(fixture('yarn/v1/yarn.lock'), manifestOf('yarn/v1')).lockfileVersion).toBe('1');
  });

  it('parses CRLF line endings exactly like LF', () => {
    const text = fixture('yarn/v1/yarn.lock');
    const lf = parseYarnLockfile(text, manifestOf('yarn/v1'));
    const crlf = parseYarnLockfile(text.replace(/\n/g, '\r\n'), manifestOf('yarn/v1'));
    expect(crlf).toEqual(lf);
  });
});

describe('parseYarnLockfile berry specifics', () => {
  const result = parseYarnLockfile(fixture('yarn/berry/yarn.lock'), manifestOf('yarn/berry'));
  const pkgs = result.packages;

  it('reports the __metadata version', () => {
    expect(result.lockfileVersion).toBe('8');
  });

  it('skips __metadata and the root workspace, keeps other workspaces', () => {
    expect(pkgs.find((p) => p.name === '__metadata')).toBeUndefined();
    expect(pkgs.find((p) => p.name === 'fixture-yarn-berry')).toBeUndefined();
    expect(find(pkgs, 'app')).toMatchObject({ source: 'workspace' });
  });

  it('treats patch: resolutions as the underlying registry package', () => {
    expect(pkgs.filter((p) => p.name === 'resolve')).toHaveLength(1);
    expect(find(pkgs, 'resolve')).toMatchObject({ version: '1.22.8', source: 'registry' });
  });

  it('parses CRLF line endings exactly like LF', () => {
    const text = fixture('yarn/berry/yarn.lock');
    expect(parseYarnLockfile(text.replace(/\n/g, '\r\n'), manifestOf('yarn/berry'))).toEqual(result);
  });
});
