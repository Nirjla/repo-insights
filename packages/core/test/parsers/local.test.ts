import { describe, expect, it } from 'vitest';
import { sourceOf } from '../../src/parsers/source.js';
import { parsePnpmLockfile } from '../../src/parsers/pnpm.js';
import { parseYarnLockfile } from '../../src/parsers/yarn.js';
import { find } from '../helpers.js';

// A local folder inside the project is the project's own code; one outside it is an external package.
describe('local folders: inside vs outside the project', () => {
  it.each([
    ['file:./local', 'workspace'],
    ['file:local/pkg', 'workspace'],
    ['link:./scripts/eslint-rules', 'workspace'],
    ['file:../sibling', 'file'],
    ['link:../sibling', 'link'],
    ['file:/abs/path', 'file'],
    ['file:./a/../../out', 'file'],
  ])('sourceOf(%s) is %s', (spec, expected) => {
    expect(sourceOf(spec)).toBe(expected);
  });

  it('pnpm: a file: folder inside the project is skipped as own code, one outside is file', () => {
    const lock = [
      "lockfileVersion: '9.0'",
      'importers:',
      '  .:',
      '    dependencies:',
      '      inside:',
      '        specifier: file:./playground/inside',
      '        version: file:playground/inside',
      '      outside:',
      '        specifier: file:../outside',
      '        version: file:../outside',
      'packages:',
      '  inside@file:playground/inside:',
      '    resolution: {directory: playground/inside, type: directory}',
      '  outside@file:../outside:',
      '    resolution: {directory: ../outside, type: directory}',
      'snapshots:',
      '  inside@file:playground/inside: {}',
      '  outside@file:../outside: {}',
      '',
    ].join('\n');
    const { packages } = parsePnpmLockfile(lock, { prod: {}, dev: {} });
    expect(find(packages, 'inside')?.source).toBe('workspace');
    expect(find(packages, 'outside')?.source).toBe('file');
  });

  it('yarn v1: a link: folder inside the project is own code', () => {
    const lock = [
      '# yarn lockfile v1',
      '',
      '"eslint-plugin-internal@link:./scripts/eslint-rules":',
      '  version "0.0.0"',
      '  uid ""',
      '',
    ].join('\n');
    const { packages } = parseYarnLockfile(lock, { prod: {}, dev: { 'eslint-plugin-internal': 'link:./scripts/eslint-rules' } });
    expect(find(packages, 'eslint-plugin-internal')?.source).toBe('workspace');
  });
});
