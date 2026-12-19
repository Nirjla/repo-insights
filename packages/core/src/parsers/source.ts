import type { Source } from '../types.js';

const GIT = /^(git\+|git:|github:|gitlab:|bitbucket:|gist:)/;

/** Classifies a version spec or resolved URL. */
export function sourceOf(spec: string | undefined): Source {
  if (!spec) return 'registry';
  if (GIT.test(spec)) return 'git';
  if (spec.startsWith('file:')) return localSource(spec.slice('file:'.length), 'file');
  if (spec.startsWith('link:')) return localSource(spec.slice('link:'.length), 'link');
  if (spec.startsWith('workspace:')) return 'workspace';
  return 'registry';
}

/**
 * A local folder inside the project is the project's own code ('workspace'), which there is
 * nothing to look up for. A folder outside it, or a packed tarball, is an external package.
 */
export function localSource(path: string, external: 'file' | 'link'): Source {
  return isOutsideProject(path) || /\.(tgz|tar|tar\.gz)$/.test(path) ? external : 'workspace';
}

/** True when a path relative to the project root points outside it (or is absolute). */
export function isOutsideProject(path: string): boolean {
  const p = path.replaceAll('\\', '/');
  if (p.startsWith('/') || p.startsWith('~') || /^[A-Za-z]:/.test(p)) return true;
  let depth = 0;
  for (const segment of p.split('/')) {
    if (segment === '..') {
      if (--depth < 0) return true;
    } else if (segment && segment !== '.') depth++;
  }
  return false;
}

const GIT_HOSTS = new Set(['codeload.github.com', 'github.com', 'gitlab.com', 'bitbucket.org']);

/**
 * Classifies a lockfile "resolved" value. Registry-style tarball paths ("/<name>/-/<file>.tgz")
 * count as registry on any host, so npm mirrors keep working; other tarball URLs are "other".
 */
export function sourceOfResolved(resolved: string | undefined): Source {
  if (!resolved || !/^https?:\/\//.test(resolved)) return sourceOf(resolved);
  const url = new URL(resolved);
  if (GIT_HOSTS.has(url.hostname)) return 'git';
  return /\/-\/[^/]+\.tgz$/.test(url.pathname) ? 'registry' : 'other';
}

/** Parses "npm:real-name@1.2.3" into its parts, or returns null. */
export function parseNpmAlias(spec: string): { name: string; version: string } | null {
  if (!spec.startsWith('npm:')) return null;
  const rest = spec.slice(4);
  const at = rest.lastIndexOf('@');
  if (at <= 0) return null;
  return { name: rest.slice(0, at), version: rest.slice(at + 1) };
}
