import { describe, expect, it } from 'vitest';
import { checkRegistry } from '../src/registry.js';
import { fakeFetch, pkg } from './helpers.js';

const fast = { backoffMs: () => 0 };

function registry(docs: Record<string, { latest: string; versions: Record<string, { deprecated?: string }> } | number>) {
  return fakeFetch((call) => {
    const name = decodeURIComponent(call.url.replace('https://registry.npmjs.org/', ''));
    const doc = docs[name];
    if (doc === undefined) return { status: 404 };
    if (typeof doc === 'number') return { status: doc };
    return { body: { name, 'dist-tags': { latest: doc.latest }, versions: doc.versions } };
  });
}
const versions = (...vs: string[]) => Object.fromEntries(vs.map((v) => [v, {}]));

describe('checkRegistry', () => {
  it('reports a patch update within range', async () => {
    const f = registry({ lodash: { latest: '4.17.21', versions: versions('4.17.15', '4.17.20', '4.17.21') } });
    const r = await checkRegistry([pkg('lodash', '4.17.15')], { prod: { lodash: '^4.17.0' }, dev: {} }, { fetch: f, ...fast });
    expect(r.outdated).toEqual([{ name: 'lodash', installed: '4.17.15', wanted: '4.17.21', latest: '4.17.21', updateType: 'patch', dev: false }]);
  });

  it('reports a major update and the best version the range allows', async () => {
    const f = registry({ chalk: { latest: '3.0.0', versions: versions('1.2.0', '1.9.0', '2.0.0', '3.0.0') } });
    const r = await checkRegistry([pkg('chalk', '1.2.0', { dev: true })], { prod: {}, dev: { chalk: '^1.0.0' } }, { fetch: f, ...fast });
    expect(r.outdated).toEqual([{ name: 'chalk', installed: '1.2.0', wanted: '1.9.0', latest: '3.0.0', updateType: 'major', dev: true }]);
  });

  it('does not report up-to-date or ahead-of-latest versions', async () => {
    const f = registry({
      a: { latest: '1.0.0', versions: versions('1.0.0') },
      b: { latest: '1.0.0', versions: versions('1.0.0', '2.0.0-beta.1') },
    });
    const r = await checkRegistry([pkg('a', '1.0.0'), pkg('b', '2.0.0-beta.1')], { prod: { a: '^1.0.0', b: '^2.0.0-beta.1' }, dev: {} }, { fetch: f, ...fast });
    expect(r.outdated).toEqual([]);
  });

  it('reports a deprecated installed version', async () => {
    const f = registry({ request: { latest: '2.88.2', versions: { '2.88.2': { deprecated: 'request has been deprecated' } } } });
    const r = await checkRegistry([pkg('request', '2.88.2')], { prod: { request: '^2.88.0' }, dev: {} }, { fetch: f, ...fast });
    expect(r.deprecated).toEqual([{ name: 'request', version: '2.88.2', message: 'request has been deprecated' }]);
  });

  it('lists packages the registry does not have as unchecked, not outdated', async () => {
    const f = registry({});
    const r = await checkRegistry([pkg('@acme/private', '1.0.0')], { prod: { '@acme/private': '^1.0.0' }, dev: {} }, { fetch: f, ...fast });
    expect(r.unchecked).toEqual([{ name: '@acme/private', version: '1.0.0', reason: 'not found on registry' }]);
    expect(r.outdated).toEqual([]);
  });

  it('lists packages whose lookup keeps failing as unchecked', async () => {
    const f = registry({ flaky: 503 });
    const r = await checkRegistry([pkg('flaky', '1.0.0')], { prod: { flaky: '^1.0.0' }, dev: {} }, { fetch: f, ...fast });
    expect(r.unchecked).toHaveLength(1);
    expect(r.unchecked[0]!.reason).toMatch(/^registry lookup failed/);
  });

  it('asks for abbreviated metadata and encodes scoped names', async () => {
    const seen: Array<{ url: string; accept: string | null }> = [];
    const f = (async (url: string, init?: RequestInit) => {
      seen.push({ url, accept: new Headers(init?.headers).get('accept') });
      return new Response(JSON.stringify({ 'dist-tags': { latest: '20.11.0' }, versions: versions('20.11.0') }));
    }) as typeof fetch;
    await checkRegistry([pkg('@types/node', '20.11.0')], { prod: { '@types/node': '^20.0.0' }, dev: {} }, { fetch: f, ...fast });
    expect(seen).toEqual([{ url: 'https://registry.npmjs.org/@types%2fnode', accept: 'application/vnd.npm.install-v1+json' }]);
  });

  it('uses the alias name to find the package.json range', async () => {
    const f = registry({ 'string-width': { latest: '7.0.0', versions: versions('4.2.3', '7.0.0') } });
    const r = await checkRegistry(
      [pkg('string-width', '4.2.3', { alias: 'string-width-cjs' })],
      { prod: { 'string-width-cjs': 'npm:string-width@^4.2.0' }, dev: {} },
      { fetch: f, ...fast },
    );
    expect(r.outdated[0]).toMatchObject({ name: 'string-width', wanted: '4.2.3', latest: '7.0.0', updateType: 'major' });
  });
});
