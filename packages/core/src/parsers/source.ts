import type { Source } from '../types.js';

const GIT = /^(git\+|git:|github:|gitlab:|bitbucket:|gist:)/;

/** Classifies a version spec or resolved URL. */
export function sourceOf(spec: string | undefined): Source {
  if (!spec) return 'registry';
  if (GIT.test(spec)) return 'git';
  if (spec.startsWith('file:')) return 'file';
  if (spec.startsWith('link:')) return 'link';
  if (spec.startsWith('workspace:')) return 'workspace';
  return 'registry';
}

/** Parses "npm:real-name@1.2.3" into its parts, or returns null. */
export function parseNpmAlias(spec: string): { name: string; version: string } | null {
  if (!spec.startsWith('npm:')) return null;
  const rest = spec.slice(4);
  const at = rest.lastIndexOf('@');
  if (at <= 0) return null;
  return { name: rest.slice(0, at), version: rest.slice(at + 1) };
}
