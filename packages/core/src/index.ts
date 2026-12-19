export { VERSION } from './version.js';
export { scan, type Report, type ScanOptions } from './scan.js';
export { loadProject, ScanError, type Project } from './project.js';
export { HttpError, type HttpOptions, type FetchFn } from './http.js';
export type { Vulnerability } from './osv/client.js';
export type { OutdatedDep, DeprecatedDep, Unchecked } from './registry.js';
export type { ScoreResult, Deduction } from './score.js';
export { WEIGHTS } from './score.js';
export type { Manager, Source, Severity, ResolvedPackage, ManifestDeps } from './types.js';
