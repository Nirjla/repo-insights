# node-checkup

Check a Node.js project's dependencies in one command: known vulnerabilities, outdated and deprecated packages, and a health score that explains itself.

```sh
npx node-checkup
```

Run it in any project with a `package.json`. It reads your lockfile (npm, yarn or pnpm), so it checks every installed package, including the ones you don't depend on directly.

## What you get

```
Health score: 70/100

Vulnerabilities
  critical  lodash 4.17.15 → fixed in 4.17.21  GHSA-jf85-cpcp-j695  Prototype Pollution in lodash

Outdated
  express 4.18.2 → 5.1.0 (major)

Score breakdown
  -30  2 critical vulnerabilities
```

- **Vulnerabilities** from [OSV](https://osv.dev), with the severity from the GitHub advisory (or computed from its CVSS score), the version that fixes it, and whether it comes from a dev or transitive dependency. If an advisory has no rating, it says `unknown` instead of guessing. That includes advisories rated only with CVSS v4, which node-checkup does not score yet. For `--fail-on`, `unknown` counts as `moderate`.
- **Outdated** direct dependencies, with the update type (major, minor, patch) and the newest version your range allows.
- **Deprecated** versions you have installed.
- **Not checked**: git packages, local folders and tarballs from outside the project, and packages the npm registry doesn't have (for example private ones). Your own workspace packages and local folders inside the project are your code, so they are skipped.

## Options

```
Usage: node-checkup [dir] [options]

Options:
  --json                 Print the report as JSON
  --prod                 Only check production dependencies
  --fail-on <severity>   Exit with code 1 if a vulnerability is at or above: critical, high, moderate, low
  --no-outdated          Skip the outdated and deprecated checks
  -v, --version          Print the version
  -h, --help             Show this help
```

Exit codes: `0` ok, `1` a vulnerability reached `--fail-on`, `2` the scan could not run (for example no `package.json`, or OSV unreachable). If OSV can't be reached, node-checkup fails instead of reporting zero vulnerabilities.

## In CI

```yaml
- run: npx node-checkup --prod --fail-on high
```

## How the score works

The score starts at 100. Each finding takes points off, and each category has a cap so one kind of problem can't hide everything else. Dev-only vulnerabilities count half.

| Finding | Points each | Most it can cost |
|---|---|---|
| Critical vulnerability | 15 | 45 |
| High vulnerability | 8 | 32 |
| Moderate vulnerability | 3 | 15 |
| Vulnerability with unknown severity | 3 | 15 |
| Low vulnerability | 1 | 5 |
| Outdated direct dependencies | 15 × share outdated (minor and patch count half) | 15 |
| Deprecated dependency | 3 | 9 |

Every point lost is listed under "Score breakdown".

## Supported lockfiles

- npm: `package-lock.json` v1, v2, v3 and `npm-shrinkwrap.json`
- yarn: `yarn.lock` v1 and yarn 2+ (berry)
- pnpm: `pnpm-lock.yaml` v5, v6 and v9, including the two-part lockfile pnpm 11 and newer write

Without a lockfile, it estimates versions from `package.json` ranges and warns that transitive dependencies are not checked.

## Privacy

node-checkup sends only package names and versions, to `api.osv.dev` (vulnerabilities) and `registry.npmjs.org` (latest versions). No account, token or code leaves your machine.

## Requirements

Node.js 20 or newer.

Behind a proxy? Node's built-in `fetch` ignores `HTTPS_PROXY` unless you run with `NODE_USE_ENV_PROXY=1` (Node 22.21 or newer).

## Development

```sh
pnpm install
pnpm test        # offline, all network calls are faked
pnpm typecheck
pnpm build
NODE_CHECKUP_LIVE=1 pnpm vitest run packages/core/test/live.test.ts   # against the real APIs
```

The repo is a pnpm workspace: `packages/core` is the scanner library, `packages/cli` is the command. The previous web app lives in `legacy/` for reference.

## License

MIT
