export type Manager = 'npm' | 'yarn' | 'pnpm';
export type Source = 'registry' | 'git' | 'file' | 'link' | 'workspace' | 'other';

export interface ResolvedPackage {
  /** Real registry name (alias resolved). */
  name: string;
  /** Name used in package.json when it differs from the real name. */
  alias?: string;
  /** Exact resolved version, or the raw spec for non-registry sources. */
  version: string;
  direct: boolean;
  /** Reachable only from devDependencies. */
  dev: boolean;
  source: Source;
}

/** name -> range. dependencies and optionalDependencies count as prod. */
export interface ManifestDeps {
  prod: Record<string, string>;
  dev: Record<string, string>;
}

export interface ParsedLockfile {
  manager: Manager;
  lockfileVersion: string;
  packages: ResolvedPackage[];
}

export type Severity = 'critical' | 'high' | 'moderate' | 'low' | 'unknown';
