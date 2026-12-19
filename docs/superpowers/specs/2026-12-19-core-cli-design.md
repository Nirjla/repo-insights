# Repo Insights: core scanner + CLI (design)

Date: 2026-12-19
Status: draft, awaiting approval

## Intent

Turn Repo Insights from a self-hosted web app (Express + React + Python ML) into a tool
people can actually use: an npm CLI that scans a Node.js project for vulnerable and
outdated dependencies and gives a clear, explainable health score.

The old app had correctness bugs (severity always wrong, modern lockfiles ignored,
cycles failing scans) and security holes (unauthenticated endpoints, base64 "encrypted"
GitHub tokens, email-linking account takeover). Most of those come from needing a
server, database, login and GitHub tokens at all. A local CLI removes that whole class
of problems.

## Goals

- `npx <name>` in any npm, yarn or pnpm project prints a correct report: vulnerable
  packages with correct severities and fixed versions, outdated direct dependencies,
  and a health score with the reasons behind it.
- `--json` output for scripts and CI, and a non-zero exit code when issues reach a
  chosen severity (`--fail-on high`), so it can gate CI.
- A reusable `core` library so a GitHub Action and (later) a dashboard can sit on top.
- Tested against real lockfile samples for every supported format.

## Non-goals (for this milestone)

- Web dashboard, user accounts, database, scanning remote GitHub repos by URL.
- Ecosystems other than npm/yarn/pnpm.
- Auto-fixing or opening PRs.
- The GitHub Action (next milestone, built on `core`).

## Anti-goals (would make this a failure even if it works)

- Wrong severities or missed transitive vulnerabilities. Correctness beats features.
- A score nobody can explain. Every point lost must be traceable to a reason.
- Requiring extra installs (Python, Docker, binaries) or any account/token.
- Slow: a project with ~1,000 packages should scan in seconds, not minutes.
- Sending anything other than package names and versions over the network.

## Constraints

- Node.js >= 20, TypeScript, ESM. pnpm workspace (the repo already uses pnpm).
- Network: only `api.osv.dev` (vulnerabilities) and `registry.npmjs.org` (latest
  versions). Both public, no auth.
- Must run with no config from the project root.

## Approaches considered

1. **New CLI monorepo in the same repo (chosen).** `packages/core` + `packages/cli`;
   old app moved to `legacy/` for reference and removed later. Keeps repo and history,
   drops the server-side risk. Trade-off: the dashboard stops working for now.
2. Refactor the Express server in place. Keeps the dashboard but keeps auth, token
   storage, DB and the Python service, so all security fixes come first and it never
   becomes an `npx` tool easily.
3. Wrap `osv-scanner` / `npm audit` and add scoring. Least code, but needs extra
   binaries and owns little of the value.

Chosen: 1 (picked by the user).

## Design

### Repo layout

```
packages/core     scanner library (published, e.g. @scope/core or bundled into the CLI)
packages/cli      the npx command
legacy/           old server/ and client/, untouched, for reference
docs/
```

Repo cleanup in the same branch: move `server/` and `client/` into `legacy/`, delete
the committed Python venv, `__pycache__`, CSVs and plot images, fix `.gitignore`.
Rewriting git history to shrink `.git` is a separate, explicit step the owner decides on
(it changes commit hashes).

### Core pipeline

1. **Detect**: find the lockfile in the target dir: `package-lock.json` /
   `npm-shrinkwrap.json`, `yarn.lock`, `pnpm-lock.yaml`. If several, prefer the one
   matching `packageManager` in package.json, else the most recently modified, and say
   which was used. No lockfile: fall back to `package.json` direct deps with a warning
   that versions are ranges and transitive deps are unknown.
2. **Parse** into a flat list of resolved packages:
   `{ name, version, direct: boolean, dev: boolean, paths?: string[] }`, keyed by
   `name@version` (never name alone, so two versions of one package both get checked).
   - npm lockfile v1 (`dependencies`, nested) and v2/v3 (`packages` keyed by
     `node_modules/...` path; skip `""` root and `link: true` entries; workspace
     packages are marked and not looked up).
   - yarn v1 via `@yarnpkg/lockfile`; yarn berry (v2+) via YAML parsing, skipping
     `__metadata` and `workspace:` entries.
   - pnpm lockfile v5/v6 (`/name/version` and `/@scope/name/version`, peer suffixes
     `_` or `(...)`) and v9 (`name@version` keys, `importers` + `snapshots`).
   - Direct vs transitive and dev vs prod come from the root importer / package.json.
   - Non-registry sources (git, file, link, workspace) are listed as "not checked".
3. **Vulnerabilities**: OSV `POST /v1/querybatch` in chunks (1,000 queries per call),
   then `GET /v1/vulns/{id}` for each unique vuln id (concurrency-limited, cached in
   memory per run). Severity, in order of preference:
   - `database_specific.severity` from GitHub advisories (CRITICAL/HIGH/MODERATE/LOW);
   - otherwise compute the base score from the CVSS v3 vector string (v4 via a small
     library if one is solid, else treated as `unknown`; npm advisories almost always
     carry the GitHub severity, so this is a fallback);
   - otherwise `unknown` (shown, never silently mapped to medium or low).
   Fixed version: the first `fixed` event in an `ECOSYSTEM`/`SEMVER` range that covers
   the installed version. Aliases (CVE ids) and a link are kept.
4. **Outdated**: for direct dependencies only (transitive ones are noise), fetch
   `registry.npmjs.org/<name>` with `Accept: application/vnd.npm.install-v1+json`
   (abbreviated metadata), concurrency-limited. Compare with `semver`: report installed,
   wanted (max satisfying the package.json range), latest, and update type
   (major/minor/patch). Also flag deprecated versions.
5. **Score**: deterministic, documented, 0-100. Start at 100 and subtract capped
   penalties per category (critical, high, moderate, low vulns; share of outdated direct
   deps; deprecated deps). The report lists each deduction ("-25: 2 critical
   vulnerabilities"). Prod-dependency issues weigh more than dev-only ones. The exact
   weights live in one file with tests and are documented in the README. Replaces the
   Python model.
6. **Report**: a plain object returned by `core.scan(dir, options)`; formatting is the
   CLI's job.

Network failures: retry with backoff (3 tries); if OSV is unreachable the scan fails
with a clear message instead of reporting zero vulnerabilities. Registry failures for a
package mark that package "unknown" and the report says so.

### CLI

```
npx <name> [dir] [--json] [--prod] [--fail-on <critical|high|moderate|low>] [--no-outdated]
```

- Default output: summary line with score, then vulnerabilities grouped by severity
  (package, installed, fixed in, id, title, how it is pulled in), then outdated direct
  deps, then the score breakdown. Colors when on a TTY.
- `--json`: the report object, stable and versioned (`schemaVersion`).
- Exit codes: 0 ok, 1 issues at or above `--fail-on`, 2 scan error.

### Testing

- Fixture lockfiles for npm v1/v2/v3, yarn v1/berry, pnpm v6/v9, including scoped
  packages, duplicate versions, workspaces, git deps, and a cycle.
- Unit tests for parsers, severity extraction (real OSV JSON samples), fixed-version
  selection, and scoring.
- HTTP mocked in tests (no network in CI). One opt-in live smoke test.
- Vitest; tsup for builds; CI on GitHub Actions running lint, typecheck, tests.

## Decided by the user

- Approach 1: CLI-first monorepo in the same repo.

## Left to the builder

- Library choices beyond those named (CLI arg parser, color, concurrency helper):
  keep dependencies few and small.
- Exact score weights (within the rules above).
- Terminal layout details.

## Open

- npm package name. `repo-insights` is already taken on npm. Options: a scoped name
  under the owner's npm account (e.g. `@<npm-user>/repo-insights`) or a free unscoped
  name. Does not block building; needed before the first publish.
