import { describe, expect, it } from 'vitest';
import { parseYarnLockfile } from '../src/parsers/yarn.js';
import { parsePnpmLockfile } from '../src/parsers/pnpm.js';
import { parseNpmLockfile } from '../src/parsers/npm.js';
import { findVulnerabilities } from '../src/osv/client.js';
import { checkRegistry } from '../src/registry.js';
import { fetchJson } from '../src/http.js';
import { fakeFetch, find, pkg } from './helpers.js';

const fast = { backoffMs: () => 0 };
const aliasManifest = { prod: { foo: 'npm:lodash@^4.17.0' }, dev: {} };

describe('review fix: npm aliases in yarn and pnpm', () => {
  it('yarn v1 checks the real package, not the alias', () => {
    const lock = ['# yarn lockfile v1', '', '"foo@npm:lodash@^4.17.0":', '  version "4.17.15"', '  resolved "https://registry.yarnpkg.com/lodash/-/lodash-4.17.15.tgz#abc"', ''].join('\n');
    const pkgs = parseYarnLockfile(lock, aliasManifest).packages;
    expect(pkgs).toEqual([{ name: 'lodash', alias: 'foo', version: '4.17.15', direct: true, dev: false, source: 'registry' }]);
  });

  it('yarn berry keeps the alias', () => {
    const lock = ['__metadata:', '  version: 8', '', '"foo@npm:lodash@^4.17.0":', '  version: 4.17.15', '  resolution: "lodash@npm:4.17.15"', ''].join('\n');
    expect(find(parseYarnLockfile(lock, aliasManifest).packages, 'lodash')).toMatchObject({ alias: 'foo', direct: true });
  });

  it('pnpm v9 keeps the alias', () => {
    const lock = [
      "lockfileVersion: '9.0'",
      'importers:',
      '  .:',
      '    dependencies:',
      '      foo:',
      '        specifier: npm:lodash@^4.17.0',
      '        version: lodash@4.17.15',
      'packages:',
      '  lodash@4.17.15:',
      '    resolution: {integrity: sha512-x}',
      'snapshots:',
      '  lodash@4.17.15: {}',
      '',
    ].join('\n');
    expect(find(parsePnpmLockfile(lock, aliasManifest).packages, 'lodash')).toMatchObject({ alias: 'foo', direct: true });
  });

  it('vulnerabilities, outdated and deprecated entries carry the alias', async () => {
    const osv = fakeFetch((call) =>
      call.url.endsWith('/querybatch')
        ? { body: { results: [{ vulns: [{ id: 'GHSA-x' }] }] } }
        : { body: { id: 'GHSA-x', summary: 's', database_specific: { severity: 'HIGH' } } },
    );
    const [v] = await findVulnerabilities([pkg('lodash', '4.17.15', { alias: 'foo' })], { fetch: osv, ...fast });
    expect(v!.alias).toBe('foo');

    const reg = fakeFetch(() => ({ body: { 'dist-tags': { latest: '4.17.21' }, versions: { '4.17.15': { deprecated: 'old' }, '4.17.21': {} } } }));
    const r = await checkRegistry([pkg('lodash', '4.17.15', { alias: 'foo' })], aliasManifest, { fetch: reg, ...fast });
    expect(r.outdated[0]).toMatchObject({ alias: 'foo', wanted: '4.17.21' });
    expect(r.deprecated[0]).toMatchObject({ alias: 'foo' });
  });
});

describe('review fix: where a tarball comes from', () => {
  const lockWith = (resolved: string) =>
    JSON.stringify({ lockfileVersion: 3, packages: { '': {}, 'node_modules/x': { version: '1.0.0', resolved } } });
  const sourceFor = (resolved: string) => parseNpmLockfile(lockWith(resolved), { prod: { x: '1' }, dev: {} }).packages[0]!.source;

  it('treats GitHub tarballs as git', () => {
    expect(sourceFor('https://codeload.github.com/a/b/tar.gz/abc123')).toBe('git');
  });

  it('treats the public registry and registry mirrors as registry', () => {
    expect(sourceFor('https://registry.npmjs.org/x/-/x-1.0.0.tgz')).toBe('registry');
    expect(sourceFor('https://registry.yarnpkg.com/x/-/x-1.0.0.tgz')).toBe('registry');
    expect(sourceFor('https://artifactory.corp.example/api/npm/npm-remote/x/-/x-1.0.0.tgz')).toBe('registry');
  });

  it('treats other tarball URLs as other', () => {
    expect(sourceFor('https://example.com/downloads/x-1.0.0.tgz')).toBe('other');
  });
});

describe('review fix: malicious package advisories', () => {
  it('rates MAL- records without a GitHub severity as critical', async () => {
    const osv = fakeFetch((call) =>
      call.url.endsWith('/querybatch')
        ? { body: { results: [{ vulns: [{ id: 'MAL-2024-1234' }] }] } }
        : { body: { id: 'MAL-2024-1234', summary: 'Malicious code in evil-pkg (npm)' } },
    );
    const [v] = await findVulnerabilities([pkg('evil-pkg', '1.0.0')], { fetch: osv, ...fast });
    expect(v!.severity).toBe('critical');
  });
});

describe('review fix: proxies', () => {
  it('suggests NODE_USE_ENV_PROXY when HTTPS_PROXY is set and the request cannot connect', async () => {
    const saved = { p: process.env.HTTPS_PROXY, u: process.env.NODE_USE_ENV_PROXY };
    process.env.HTTPS_PROXY = 'http://proxy.corp:8080';
    delete process.env.NODE_USE_ENV_PROXY;
    try {
      const down = (async () => {
        throw new TypeError('fetch failed');
      }) as typeof fetch;
      await expect(fetchJson('https://api.osv.dev/v1/x', {}, { fetch: down, retries: 0, ...fast })).rejects.toThrow(/NODE_USE_ENV_PROXY=1/);
    } finally {
      if (saved.p === undefined) delete process.env.HTTPS_PROXY;
      else process.env.HTTPS_PROXY = saved.p;
      if (saved.u !== undefined) process.env.NODE_USE_ENV_PROXY = saved.u;
    }
  });
});
