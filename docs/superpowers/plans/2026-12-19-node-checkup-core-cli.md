# node-checkup: core scanner + CLI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `npx node-checkup`, a CLI that scans a local npm/yarn/pnpm project for vulnerable, outdated and deprecated dependencies and prints an explainable 0-100 health score.

**Architecture:** pnpm workspace with `packages/core` (pure library: lockfile parsing, OSV and npm registry clients, scoring, `scan()`) and `packages/cli` (arg parsing, formatting, exit codes; bundles core at build). All network access goes through an injected `fetch` so every test runs offline. The old Express/React/Python app moves to `legacy/` untouched.

**Tech Stack:** Node >= 20, TypeScript (ESM, strict), pnpm workspaces, Vitest, tsup, `semver`, `yaml`, `@yarnpkg/lockfile`, `picocolors`, `node:util` `parseArgs`.

**Spec:** `docs/superpowers/specs/2026-12-19-core-cli-design.md`

## Global Constraints

- Node.js >= 20 (`"engines": { "node": ">=20" }`), TypeScript strict, ESM only.
- Runtime dependencies limited to: `semver`, `yaml`, `@yarnpkg/lockfile`, `picocolors`. Anything else needs a reason in the PR.
- Network hosts: only `https://api.osv.dev` and `https://registry.npmjs.org`. Send only package names and versions.
- No network in tests. Every network function takes `fetch` via options; tests pass a fake.
- Packages are keyed by `name@version`, never by name alone.
- Severity values: `critical | high | moderate | low | unknown`. Never map missing data to medium/low.
- If OSV is unreachable after 3 tries, the scan fails (exit 2); it never reports zero vulnerabilities.
- Published package name and bin: `node-checkup`. Don't use "Node.js" in names or copy.
- JSON report has `schemaVersion: 1`.
- Exit codes: 0 ok, 1 issues at or above `--fail-on`, 2 scan error.

## Review Focus

1. **npm alias deps** (`"foo": "npm:bar@^1.0.0"`): the lockfile entry for `node_modules/foo` has `"name": "bar"`. Must be checked as `bar`, displayed as `foo (bar)`. Test in Task 2.
2. **Private or unpublished packages** (registry returns 404/401): goes in `unchecked` with reason `not found on registry`, no crash, never counted as outdated. Test in Task 7.
3. **Windows line endings** (CRLF `yarn.lock`, `pnpm-lock.yaml`): parses exactly like LF. Test in Tasks 3 and 4.
4. **Empty dir or no `package.json`**: clear error `No package.json found in <dir>`, exit 2. Test in Tasks 5 and 10.
5. **Lockfile out of sync with package.json** (a direct dep in package.json missing from the lockfile): warning `"<name>" is in package.json but not in <lockfile>; run install`, scan continues. Test in Task 5.

---

## File Structure

```
package.json, pnpm-workspace.yaml, tsconfig.base.json, vitest.config.ts, .gitignore
.github/workflows/ci.yml
legacy/server, legacy/client                 old app, moved as-is
packages/core/src/
  types.ts                 shared types (Task 2)
  parsers/graph.ts         dev/prod reachability helper (Task 2)
  parsers/npm.ts           package-lock v1/v2/v3 (Task 2)
  parsers/yarn.ts          yarn v1 + berry (Task 3)
  parsers/pnpm.ts          pnpm v5/v6/v9 (Task 4)
  project.ts               detect lockfile, read package.json, loadProject (Task 5)
  http.ts                  fetchJson with retry + limit() concurrency (Task 6)
  osv/cvss.ts              CVSS v3 base score (Task 6)
  osv/client.ts            querybatch, vuln details, severity, fixed version (Task 6)
  registry.ts              outdated + deprecated (Task 7)
  score.ts                 scoring (Task 8)
  scan.ts, index.ts        orchestration + public API (Task 9)
packages/core/test/fixtures/<format>/...    lockfile fixtures
packages/cli/src/
  args.ts, format.ts, main.ts, bin.ts        (Task 10)
```

---

### Task 1: Repo cleanup and workspace scaffold

**Files:**
- Move: `server/` to `legacy/server/`, `client/` to `legacy/client/` (`git mv`)
- Delete from git: `legacy/server/python/myenv/`, `legacy/server/python/__pycache__/`, `legacy/server/python/static/`, `legacy/server/python/*.png`
- Create: `package.json` (private root), `pnpm-workspace.yaml` (`packages/*`), `tsconfig.base.json`, `vitest.config.ts`, `.gitignore` (`node_modules`, `dist`, `.env`, `__pycache__`, `*.pyc`, `myenv/`, `.venv/`), `.github/workflows/ci.yml`
- Create: `packages/core/package.json` (`@node-checkup/core`, private, `"type": "module"`), `packages/core/tsconfig.json`, `packages/core/src/index.ts`
- Create: `packages/cli/package.json` (`node-checkup`, `"bin": { "node-checkup": "dist/bin.js" }`, `"files": ["dist"]`, depends on `@node-checkup/core: workspace:*`), `packages/cli/tsconfig.json`, `packages/cli/tsup.config.ts` (`noExternal: ['@node-checkup/core']`, banner `#!/usr/bin/env node`)
- Test: `packages/core/test/smoke.test.ts`

**Interfaces:**
- Produces: root scripts `pnpm test`, `pnpm typecheck` (`tsc -b` or per-package `tsc --noEmit`), `pnpm build`.

- [ ] **Step 1:** `git mv server legacy/server && git mv client legacy/client`, then `git rm -r --cached` the venv, pycache, static plots and pngs, and delete them from disk. Check: `git ls-files | grep -c myenv` prints `0`.
- [ ] **Step 2:** Write the root/workspace/package config files listed above. CI: on push and PR, Node 20 and 22, `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- [ ] **Step 3:** Write the smoke test: `import { VERSION } from '../src/index.js'` and `expect(VERSION).toMatch(/^\d+\.\d+\.\d+/)`. Export `VERSION = '0.1.0'` from `packages/core/src/index.ts`.
- [ ] **Step 4:** Run `pnpm install && pnpm typecheck && pnpm test`. Expected: 1 test passes.
- [ ] **Step 5:** Commit: `chore: move old app to legacy/, add pnpm workspace for node-checkup`.

---

### Task 2: Shared types, reachability helper, npm lockfile parser

**Files:**
- Create: `packages/core/src/types.ts`, `packages/core/src/parsers/graph.ts`, `packages/core/src/parsers/npm.ts`
- Create fixtures: `packages/core/test/fixtures/npm/v1/package-lock.json`, `.../npm/v3/package-lock.json` (each next to a matching `package.json`)
- Test: `packages/core/test/parsers/npm.test.ts`, `packages/core/test/parsers/graph.test.ts`

**Interfaces:**
- Produces (in `types.ts`):

```ts
export type Manager = 'npm' | 'yarn' | 'pnpm';
export type Source = 'registry' | 'git' | 'file' | 'link' | 'workspace' | 'other';
export interface ResolvedPackage {
  name: string;          // real registry name (alias resolved)
  alias?: string;        // name used in package.json when it differs
  version: string;       // exact resolved version, or the raw spec for non-registry sources
  direct: boolean;
  dev: boolean;          // reachable only from devDependencies
  source: Source;
}
export interface ManifestDeps { prod: Record<string, string>; dev: Record<string, string> } // name -> range (dependencies+optionalDependencies count as prod)
export interface ParsedLockfile { manager: Manager; lockfileVersion: string; packages: ResolvedPackage[] }
export type Severity = 'critical' | 'high' | 'moderate' | 'low' | 'unknown';
```

- Produces: `markDev(nodes: Map<string, string[]>, prodRoots: string[], devRoots: string[]): Set<string>` in `graph.ts`. Keys are `name@version`; returns keys reachable from devRoots and NOT from prodRoots. Must handle cycles.
- Produces: `parseNpmLockfile(text: string, manifest: ManifestDeps): ParsedLockfile` in `npm.ts`.

- [ ] **Step 1: Write failing tests.**
  - `graph.test.ts`: with edges `a->b, b->a, d->e`, prodRoots `['a']`, devRoots `['d','b']`: result is `{'d','e'}` (b is prod via a, cycle terminates).
  - `npm.test.ts`, v3 fixture containing: `express` (direct prod), `vitest` (direct dev), `debug@2.6.9` under express AND `debug@4.3.4` at top level, `@types/node` (scoped), an alias `"string-width-cjs": "npm:string-width@^4.2.0"`, a git dep, a workspace `packages/app` with a `link: true` entry:
    - both `debug@2.6.9` and `debug@4.3.4` present;
    - `express` is `direct: true, dev: false`; `vitest` is `direct: true, dev: true`; a transitive of vitest only is `dev: true`;
    - alias entry has `name: 'string-width', alias: 'string-width-cjs'`;
    - git dep has `source: 'git'`; workspace package has `source: 'workspace'`; `link: true` entries produce no package;
    - `lockfileVersion === '3'`.
  - v1 fixture (nested `dependencies`, `dev: true` flags, `version: "github:user/repo#sha"`): same two-versions and dev assertions; git version gives `source: 'git'`.
- [ ] **Step 2:** Run `pnpm --filter @node-checkup/core test`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement `markDev` and `parseNpmLockfile`.** For v2/v3, use `packages` only: skip `""`. Name comes from `entry.name ?? the segment after the last "node_modules/"`. Direct means the path is exactly `node_modules/<name>` and the name is in the manifest. Dev comes from `entry.dev === true`. Paths without `node_modules/` are workspaces. For v1, recurse through `dependencies`. Source: `git+`/`github:`/`git:` → git, `file:` → file, otherwise registry.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): npm lockfile parser and shared types`.

---

### Task 3: yarn parser (v1 and berry)

**Files:**
- Create: `packages/core/src/parsers/yarn.ts`
- Fixtures: `test/fixtures/yarn/v1/yarn.lock`, `test/fixtures/yarn/berry/yarn.lock` (+ `package.json` each)
- Test: `packages/core/test/parsers/yarn.test.ts`

**Interfaces:**
- Consumes: `ResolvedPackage`, `ManifestDeps`, `ParsedLockfile`, `markDev` (Task 2).
- Produces: `parseYarnLockfile(text: string, manifest: ManifestDeps): ParsedLockfile` (detects berry by a `__metadata:` key).

- [ ] **Step 1: Write failing tests** against both fixtures. Each fixture has: a multi-range key (`"lodash@^4.17.0, lodash@^4.17.21":`), two versions of one package, a scoped package, a dev-only subtree, and a git dep. The berry fixture also has a `workspace:` entry and a `patch:` resolution. Assertions:
  - multi-range key yields one package; both versions of the duplicated package are present;
  - dev flags come from `markDev`, using manifest prod/dev names as roots and lockfile `dependencies` as edges;
  - berry: `__metadata` is skipped; `workspace:` gives `source: 'workspace'`; `patch:` keeps the underlying registry name and version with `source: 'registry'`;
  - `lockfileVersion` is `'1'` for v1 and the `__metadata.version` value for berry;
  - **CRLF:** the v1 fixture with `\n` replaced by `\r\n` parses to a deep-equal result.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement** v1 with `@yarnpkg/lockfile`'s `parse` (normalize CRLF first) and berry with `yaml`. Name and version come from `resolution` (`name@npm:1.2.3`; split on the `@` after index 0 so scoped names work). Edges: resolve each `dependencies` range to the entry whose key contains `name@range`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): yarn v1 and berry lockfile parser`.

---

### Task 4: pnpm parser (v5, v6, v9)

**Files:**
- Create: `packages/core/src/parsers/pnpm.ts`
- Fixtures: `test/fixtures/pnpm/v6/pnpm-lock.yaml`, `test/fixtures/pnpm/v9/pnpm-lock.yaml` (+ `package.json`), and a small inline v5 sample in the test
- Test: `packages/core/test/parsers/pnpm.test.ts`

**Interfaces:**
- Consumes: Task 2 types and `markDev`.
- Produces: `parsePnpmLockfile(text: string, manifest: ManifestDeps): ParsedLockfile`.

- [ ] **Step 1: Write failing tests.** Key formats that must parse to the right `{ name, version }`:
  - v5 `/@babel/core/7.24.0_supports-color@8.1.1` gives `@babel/core`, `7.24.0`;
  - v6 `/@babel/core@7.24.0(supports-color@8.1.1)` gives the same;
  - v9 `packages` key `@babel/core@7.24.0` plus a `snapshots` key with a peer suffix give one package.

  Also assert:
  - direct deps come from `importers['.']` (v6/v9) or top-level `dependencies`/`devDependencies` (v5);
  - dev comes from the entry's `dev` flag in v5/v6 and from `markDev` in v9;
  - `link:` versions give `source: 'workspace'`, and tarball/git `resolution` gives `source: 'git'`/`'other'`;
  - two versions of one package are both kept;
  - CRLF input parses deep-equal.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement** with `yaml`. Write one `parsePnpmKey(key: string): { name: string; version: string }` that strips a leading `/` and the peer suffix (`(…)` or `_…`), then splits name/version on the last `@` (v6/v9) or the last `/` (v5, chosen when `lockfileVersion` starts with `5`).
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): pnpm lockfile parser`.

---

### Task 5: Project loading (detect lockfile, read manifest)

**Files:**
- Create: `packages/core/src/project.ts`
- Test: `packages/core/test/project.test.ts` (builds temp dirs with `fs.mkdtemp`, copying fixtures)

**Interfaces:**
- Consumes: the three parsers.
- Produces:

```ts
export interface Project {
  dir: string; manager: Manager | null; lockfile: string | null; // file name, e.g. 'pnpm-lock.yaml'
  manifest: ManifestDeps; packages: ResolvedPackage[]; warnings: string[];
}
export class ScanError extends Error {}
export async function loadProject(dir: string): Promise<Project>;
```

- [ ] **Step 1: Write failing tests:**
  - empty dir: rejects with `ScanError` and message `No package.json found in <dir>`;
  - pnpm fixture dir: `manager === 'pnpm'`, `lockfile === 'pnpm-lock.yaml'`;
  - when both `package-lock.json` and `pnpm-lock.yaml` exist and package.json has `"packageManager": "pnpm@9.0.0"`, pnpm is chosen and a warning names both files and the one used. Without `packageManager`, the newest mtime wins (set it with `fs.utimes`);
  - no lockfile: packages come from manifest ranges with `source: 'registry'` and the version set to `semver.minVersion(range)`. Unparseable ranges go to `source: 'other'`. Warning: `No lockfile found; versions are estimated from package.json ranges and transitive dependencies are not checked.`;
  - **out of sync:** a manifest dep missing from the lockfile adds the warning `"left-pad" is in package.json but not in package-lock.json; run install`;
  - a malformed lockfile rejects with `ScanError` mentioning the file name.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement `loadProject`.**
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): detect lockfile and load project`.

---

### Task 6: HTTP helper, CVSS, OSV client

**Files:**
- Create: `packages/core/src/http.ts`, `packages/core/src/osv/cvss.ts`, `packages/core/src/osv/client.ts`
- Fixtures: `test/fixtures/osv/*.json` (real OSV records saved from `https://api.osv.dev/v1/vulns/<id>`: one GHSA with `database_specific.severity`, one with only a CVSS v3 vector, one with only a v4 vector, one with two affected ranges)
- Test: `packages/core/test/http.test.ts`, `test/osv/cvss.test.ts`, `test/osv/client.test.ts`

**Interfaces:**
- Produces in `http.ts`:

```ts
export type FetchFn = typeof fetch;
export interface HttpOptions { fetch?: FetchFn; retries?: number /* default 3 */; concurrency?: number /* default 16 */ }
export class HttpError extends Error { status?: number }
export async function fetchJson<T>(url: string, init: RequestInit, opts: HttpOptions): Promise<T>; // retries network errors and 429/5xx with backoff; throws HttpError on 4xx at once
export function limit(n: number): <T>(fn: () => Promise<T>) => Promise<T>;
```

- Produces in `cvss.ts`: `cvss3BaseScore(vector: string): number | null` and `scoreToSeverity(score: number): Severity` (>=9 critical, >=7 high, >=4 moderate, >0 low).
- Produces in `client.ts`:

```ts
export interface Vulnerability {
  id: string; aliases: string[]; summary: string; severity: Severity; url: string;
  packageName: string; installedVersion: string; fixedVersion: string | null;
  direct: boolean; dev: boolean;
}
export async function findVulnerabilities(pkgs: ResolvedPackage[], opts: HttpOptions): Promise<Vulnerability[]>;
```

- [ ] **Step 1: Write failing tests:**
  - `cvss3BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H') === 9.8`; `'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N'` gives `6.1`; `'CVSS:3.0/AV:L/AC:H/PR:H/UI:R/S:U/C:L/I:N/A:N'` gives `1.8`; garbage gives `null`;
  - severity: the GHSA fixture gives the `database_specific.severity` mapping (`MODERATE` becomes `moderate`); the v3-only fixture gives the computed one; the v4-only fixture gives `unknown`;
  - fixed version: for installed `4.17.15` with ranges `[introduced 0, fixed 4.17.21]` the result is `4.17.21`; with two ranges, pick the one whose `[introduced, fixed)` contains the installed version; installed outside every range gives `null`;
  - batching: 2,500 registry packages give exactly 3 `POST https://api.osv.dev/v1/querybatch` calls. Non-registry packages are never queried. Each unique vuln id is fetched once via `GET /v1/vulns/<id>`, even when it hits several packages;
  - failure: when fake fetch always throws, `findVulnerabilities` rejects with `HttpError` after 4 calls for one batch (1 + 3 retries); tests pass a `sleep` stub or `retries` with zero backoff so they run fast;
  - `limit(2)` never runs more than 2 at once.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement.** CVSS v3.x base score per the FIRST spec (roundup to one decimal). Querybatch body: `{ queries: [{ package: { name, ecosystem: 'npm' }, version }] }`. Results come back in query order. Follow `next_page_token` on any result that has one. Expose an `opts.backoffMs` for tests (default `500 * 2^attempt`).
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): OSV client with batching and correct severities`.

---

### Task 7: Registry: outdated and deprecated

**Files:**
- Create: `packages/core/src/registry.ts`
- Test: `packages/core/test/registry.test.ts`

**Interfaces:**
- Consumes: `fetchJson`, `limit`, `HttpOptions`, `HttpError` (Task 6).
- Produces:

```ts
export interface OutdatedDep { name: string; installed: string; wanted: string | null; latest: string; updateType: 'major' | 'minor' | 'patch'; dev: boolean }
export interface DeprecatedDep { name: string; version: string; message: string }
export interface Unchecked { name: string; version: string; reason: string }
export async function checkRegistry(direct: ResolvedPackage[], manifest: ManifestDeps, opts: HttpOptions):
  Promise<{ outdated: OutdatedDep[]; deprecated: DeprecatedDep[]; unchecked: Unchecked[] }>;
```

- [ ] **Step 1: Write failing tests** with a fake fetch serving abbreviated metadata (`dist-tags.latest`, `versions[v].deprecated`):
  - installed `4.17.15`, range `^4.17.0`, latest `4.17.21` gives `{ wanted: '4.17.21', latest: '4.17.21', updateType: 'patch' }`;
  - installed `1.2.0`, range `^1.0.0`, versions up to `1.9.0` and latest `3.0.0` gives `{ wanted: '1.9.0', updateType: 'major' }`;
  - installed equal to latest is not outdated; a prerelease installed above latest is not outdated;
  - the installed version's `deprecated` string produces a `DeprecatedDep`;
  - **404:** gives `Unchecked` with reason `not found on registry`, and the package is not in `outdated`;
  - the request uses header `Accept: application/vnd.npm.install-v1+json` and URL-encodes scoped names (`@types%2fnode`).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement** with `semver.maxSatisfying`, `semver.diff`, `semver.gt`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): registry checks for outdated and deprecated deps`.

---

### Task 8: Health score

**Files:**
- Create: `packages/core/src/score.ts`
- Test: `packages/core/test/score.test.ts`

**Interfaces:**
- Consumes: `Vulnerability`, `OutdatedDep`, `DeprecatedDep`.
- Produces:

```ts
export interface Deduction { points: number; reason: string }
export interface ScoreResult { score: number; deductions: Deduction[] }
export function computeScore(input: { vulnerabilities: Vulnerability[]; outdated: OutdatedDep[]; deprecated: DeprecatedDep[]; directCount: number }): ScoreResult;
export const WEIGHTS: Readonly<...>;
```

Weights (the builder's call within the spec, fixed here so tests can pin them):

| Category | Per item (prod) | Cap |
|---|---|---|
| critical | 15 | 45 |
| high | 8 | 32 |
| moderate | 3 | 15 |
| unknown | 3 | 15 |
| low | 1 | 5 |
| outdated direct deps | `round(15 * outdated/directCount)`, majors count 1, minor/patch count 0.5 | 15 |
| deprecated | 3 | 9 |

Dev-only vulnerabilities count half (before capping). Count unique `id + packageName + installedVersion`. Score = clamp(100 - sum, 0, 100), rounded.

- [ ] **Step 1: Write failing tests:**
  - nothing found gives `{ score: 100, deductions: [] }`;
  - 2 prod critical gives `score: 70` and a deduction `{ points: 30, reason: '2 critical vulnerabilities' }`;
  - 5 prod critical are capped at 45;
  - 2 dev-only high give 8 points, reason `'2 high vulnerabilities (dev only)'`;
  - 4 of 10 direct deps outdated, all major, give 6 points; with `directCount: 0` there is no division by zero;
  - everything maxed gives a score of `0`, never negative;
  - the deductions' points add up to `100 - score` (for unclamped cases).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement `computeScore`.**
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): explainable health score`.

---

### Task 9: `scan()` orchestration and public API

**Files:**
- Create: `packages/core/src/scan.ts`; Modify: `packages/core/src/index.ts`
- Test: `packages/core/test/scan.test.ts`

**Interfaces:**
- Consumes: `loadProject`, `findVulnerabilities`, `checkRegistry`, `computeScore`.
- Produces:

```ts
export interface ScanOptions extends HttpOptions { prodOnly?: boolean; outdated?: boolean /* default true */ }
export interface Report {
  schemaVersion: 1;
  tool: { name: 'node-checkup'; version: string };
  project: { dir: string; manager: Manager | null; lockfile: string | null };
  warnings: string[];
  summary: { packages: number; direct: number; bySeverity: Record<Severity, number>; outdated: number; deprecated: number; unchecked: number };
  vulnerabilities: Vulnerability[];   // sorted critical → unknown → low, then by package name
  outdated: OutdatedDep[]; deprecated: DeprecatedDep[]; unchecked: Unchecked[];
  score: ScoreResult;
}
export async function scan(dir: string, opts?: ScanOptions): Promise<Report>;
```

`index.ts` re-exports `scan`, `ScanError`, `HttpError`, `VERSION` and all public types.

- [ ] **Step 1: Write failing tests** using the npm v3 fixture and a fake fetch (canned OSV and registry responses):
  - the report matches the `Report` shape, `schemaVersion: 1`, and `summary.bySeverity` counts match `vulnerabilities`;
  - `prodOnly: true` drops dev packages before any network call (assert the fake never sees a dev package name);
  - `outdated: false` makes no registry calls;
  - non-registry packages (git, workspace) appear in `unchecked` with reason `not from the npm registry`;
  - OSV down: `scan` rejects with `HttpError`.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement `scan`.** Run the OSV and registry checks in parallel.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): scan() returns a full report`.

---

### Task 10: CLI

**Files:**
- Create: `packages/cli/src/args.ts`, `format.ts`, `main.ts`, `bin.ts`
- Test: `packages/cli/test/args.test.ts`, `format.test.ts`, `main.test.ts`

**Interfaces:**
- Consumes: `scan`, `Report`, `ScanError`, `HttpError`, `Severity` from `@node-checkup/core`.
- Produces:

```ts
// args.ts
export interface CliArgs { dir: string; json: boolean; prod: boolean; failOn: Exclude<Severity,'unknown'> | null; outdated: boolean; help: boolean; version: boolean }
export function parseCliArgs(argv: string[]): CliArgs;   // node:util parseArgs; throws UsageError on bad input
// format.ts
export function formatReport(report: Report, opts: { color: boolean }): string;
// main.ts
export async function main(argv: string[], io: { stdout: (s: string) => void; stderr: (s: string) => void; isTTY: boolean }, deps?: { scan?: typeof scan }): Promise<number>; // returns exit code
// bin.ts: process.exitCode = await main(process.argv.slice(2), {...})
```

Usage text (exact):

```
Usage: node-checkup [dir] [options]

Scan a Node.js project's dependencies for vulnerabilities, outdated and deprecated packages.

Options:
  --json                 Print the report as JSON
  --prod                 Only check production dependencies
  --fail-on <severity>   Exit with code 1 if a vulnerability is at or above: critical, high, moderate, low
  --no-outdated          Skip the outdated and deprecated checks
  -v, --version          Print the version
  -h, --help             Show this help
```

- [ ] **Step 1: Write failing tests:**
  - `parseCliArgs([])` gives `dir` set to `process.cwd()`; `['./app','--fail-on','high','--prod']` parses; `--fail-on banana` throws `UsageError`;
  - `formatReport` with `color: false` contains, in order: `Health score: 70/100`, a `Vulnerabilities` section with `critical  lodash 4.17.15 → fixed in 4.17.21  GHSA-…  <summary>`, an `Outdated` section with `express 4.18.2 → 5.1.0 (major)`, a `Score breakdown` section with `-30  2 critical vulnerabilities`, and the warnings. An empty report prints `No known vulnerabilities.`;
  - `main(['--json'])` with a fake scan writes `JSON.parse`-able output equal to the report;
  - exit codes: no issues gives `0`; a high vuln with `--fail-on high` gives `1`; a high vuln with `--fail-on critical` gives `0`; `ScanError`/`HttpError` give `2` with the message on stderr and no stack trace; a usage error gives `2` plus the usage text.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement.** Use `picocolors` only when `isTTY` and `NO_COLOR` is unset.
- [ ] **Step 4:** Run `pnpm test`, then `pnpm build && node packages/cli/dist/bin.js packages/core/test/fixtures/npm/v3 --no-outdated --json | head -c 200`. Expected: tests pass; JSON output starts `{"schemaVersion":1` (needs network to osv.dev).
- [ ] **Step 5:** Commit: `feat(cli): node-checkup command`.

---

### Task 11: README, packaging, live smoke test

**Files:**
- Create: `README.md` (root, replaces nothing; legacy READMEs stay in `legacy/`), `packages/cli/README.md` (copy, for the npm page), `packages/core/test/live.test.ts`
- Modify: `packages/cli/package.json` (`description`, `keywords`, `repository`, `license: "MIT"`, `engines`), add `LICENSE` (MIT; ask the owner before choosing another)

- [ ] **Step 1:** Write `live.test.ts`, skipped unless `NODE_CHECKUP_LIVE=1`: scan the npm v3 fixture against the real APIs and assert at least one vulnerability with a severity other than `unknown` (the fixture pins an old `lodash`).
- [ ] **Step 2:** Run `NODE_CHECKUP_LIVE=1 pnpm --filter @node-checkup/core test live`. Expected: PASS.
- [ ] **Step 3:** Write the README: what it does, `npx node-checkup`, options (same as the usage text), CI example with `--fail-on high`, the scoring table from Task 8, what data is sent where, supported lockfile versions.
- [ ] **Step 4:** Run `cd packages/cli && pnpm pack --dry-run`. Expected: the tarball has only `dist/`, `README.md`, `LICENSE`, `package.json`, and `dist/bin.js` starts with `#!/usr/bin/env node`.
- [ ] **Step 5:** Commit: `docs: README and packaging for node-checkup`. Publishing to npm is a separate step the owner runs.
