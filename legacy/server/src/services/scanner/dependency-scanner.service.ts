import axios from 'axios';
import { AppDataSource } from "../../db/data-source";
import { Repository } from "../../db/entities/repository.entity";
import { Vulnerability } from "../../db/entities/vulnerability.entity";
import { ScanResult } from "../../db/entities/scanResult.entity";
import * as yaml from 'js-yaml';
import { HealthService } from '../health/health.service';
// Supported ecosystems and their manifest files (add lock files to differentiate between npm, yarn, and pnpm)
const ECOSYSTEM_MANIFESTS = {
      npm: ['package.json', 'package-lock.json'],
      yarn: ['package.json', 'yarn.lock'],
      pnpm: ['package.json', 'pnpm-lock.yaml'],
};

interface DependencyNode {
      name: string;           // Name of the package
      version: string;        // Version of the package
      dependencies: string[]; // List of names of direct dependencies
      ecosystem: string;      // Ecosystem the package belongs to (e.g., npm, pip, maven)
      repository?: string;    // Optional: The repository URL or name (if available)
      description?: string;   // Optional: Description of the package (if available)
}
const healthService = new HealthService()
export class DependencyScannerService {
      private repositoryRepository = AppDataSource.getRepository(Repository);
      private vulnerabilityRepository = AppDataSource.getRepository(Vulnerability);
      private scanResultRepository = AppDataSource.getRepository(ScanResult);
      private dependencyGraph: Map<string, DependencyNode> = new Map();
      /**
      * Scan a repository for dependencies and vulnerabilities
      */
      async scanRepository(octokit: any, owner: string, repo: string, repositoryId: string): Promise<ScanResult> {
            try {
                  // Detect what ecosystems are used in the repository
                  const ecosystems = await this.detectEcosystems(octokit, owner, repo);
                  if (!ecosystems || ecosystems.length === 0) {
                        return this.createScanResult(owner, repo, repositoryId, [], 0, 'No supported dependency files found');
                  }
                  // Get all dependency files from the repository
                  const dependencyFiles = await this.getDependencyFiles(octokit, owner, repo, ecosystems);
                  if (Object.keys(dependencyFiles).length === 0) {
                        return this.createScanResult(owner, repo, repositoryId, [], 0, 'Failed to parse dependency files');
                  }
                  // Extract dependencies from all files
                  const dependencies = await this.extractAllDependencies(dependencyFiles, octokit, owner, repo);
                  if (dependencies.length === 0) {
                        return this.createScanResult(owner, repo, repositoryId, [], 0, 'No dependencies found or failed to extract dependencies');
                  }
                  // Build dependency graph
                  this.buildDependencyGraph(dependencies);
                  // Step 1: Check for cyclic dependencies
                  if (this.hasCycle()) {
                        return this.createScanResult(owner, repo, repositoryId, [], 0, 'Cyclic dependencies found');
                  }
                  // Step 2: Topologically sort the dependencies
                  const sortedDependencies = this.topologicalSort();
                  const dependenciesCount = sortedDependencies.order.length
                  // Check for vulnerabilities and outdated dependencies
                  const { vulnerabilities, outdatedDependencies } = await this.checkVulnerabilities(dependencies);
                  const healthScore = await healthService.calculateHealthScore({
                        dependenciesCount,
                        outdatedDependenciesCount: outdatedDependencies.length,
                        vulnerabilitiesCount: vulnerabilities.length,
                        criticalVulnerabilities: vulnerabilities.filter(v => v.severity === 'critical').length,
                        highVulnerabilities: vulnerabilities.filter(v => v.severity === 'high').length,
                        mediumVulnerabilities: vulnerabilities.filter(v => v.severity === 'medium').length,
                        lowVulnerabilities: vulnerabilities.filter(v => v.severity === 'low').length,
                        outdatedPercentage: Math.min(Math.round((outdatedDependencies.length / dependenciesCount) * 100), 100)
                  });
                  // Create and save scan result
                  return this.createScanResult(owner, repo, repositoryId, vulnerabilities, dependenciesCount, undefined, outdatedDependencies, healthScore);
            } catch (error) {
                  console.error(`Error scanning repository ${owner}/${repo}:`, error);
                  return this.createScanResult(owner, repo, repositoryId, [], 0, (error as Error).message);
            }
      }


      private buildDependencyGraph(dependencies: DependencyNode[]): void {
            // First add all nodes to the graph
            dependencies.forEach(dep => {
                  if (!this.dependencyGraph.has(dep.name)) {
                        this.dependencyGraph.set(dep.name, {
                              name: dep.name,
                              version: dep.version,
                              dependencies: [], // Will hold package names of dependencies
                              ecosystem: dep.ecosystem,
                        });
                  }
            });

            // Then add edges for dependencies
            dependencies.forEach(dep => {
                  const node = this.dependencyGraph.get(dep.name)!;
                  dep.dependencies.forEach(depName => {
                        // Only add the dependency if it exists in our graph
                        if (this.dependencyGraph.has(depName) && !node.dependencies.includes(depName)) {
                              node.dependencies.push(depName);
                        }
                  });
            });
      }
      /*
         * Check for cyclic dependencies using DFS approach
      */
      // private hasCycle(): boolean {
      //       const visited = new Set<string>();
      //       const recursionStack = new Set<string>();

      //       const hasCycleUtil = (nodeName: string): boolean => {
      //             if (recursionStack.has(nodeName)) return true;
      //             if (visited.has(nodeName)) return false;

      //             visited.add(nodeName);
      //             recursionStack.add(nodeName);

      //             const node = this.dependencyGraph.get(nodeName);
      //             if (node) {
      //                   for (const depName of node.dependencies) {
      //                         if (hasCycleUtil(depName)) {
      //                               return true;
      //                         }
      //                   }
      //             }

      //             recursionStack.delete(nodeName);
      //             return false;
      //       };

      //       for (const nodeName of this.dependencyGraph.keys()) {
      //             if (hasCycleUtil(nodeName)) {
      //                   return true;
      //             }
      //       }

      //       return false;
      // }

      /**
       * Topological sort of the graph
       */
      // private topologicalSort(): string[] {
      //       const visited = new Set<string>();
      //       const result: string[] = [];

      //       const visit = (nodeName: string): void => {
      //             if (visited.has(nodeName)) return;

      //             visited.add(nodeName);
      //             const node = this.dependencyGraph.get(nodeName);
      //             if (node) {
      //                   node.dependencies.forEach(depName => visit(depName));
      //             }
      //             result.push(nodeName);
      //       };

      //       // Visit all nodes in the graph
      //       this.dependencyGraph.forEach((_, nodeName) => {
      //             if (!visited.has(nodeName)) {
      //                   visit(nodeName);
      //             }
      //       });

      //       return result.reverse();
      // }

      private hasCycle(): boolean {
            const indexes = new Map<string, { index: number, lowLink: number }>();
            let index = 0;
            const stack: string[] = [];
            const sccs: string[][] = [];

            const strongConnect = (nodeName: string) => {
                  indexes.set(nodeName, { index, lowLink: index });
                  index++;
                  stack.push(nodeName);

                  const node = this.dependencyGraph.get(nodeName);
                  if (!node) return;

                  node.dependencies.forEach(depName => {
                        if (!indexes.has(depName)) {
                              strongConnect(depName);
                              const currentLow = Math.min(
                                    indexes.get(nodeName)!.lowLink,
                                    indexes.get(depName)!.lowLink
                              );
                              indexes.get(nodeName)!.lowLink = currentLow;
                        } else if (stack.includes(depName)) {
                              const currentLow = Math.min(
                                    indexes.get(nodeName)!.lowLink,
                                    indexes.get(depName)!.index
                              );
                              indexes.get(nodeName)!.lowLink = currentLow;
                        }
                  });

                  if (indexes.get(nodeName)!.lowLink === indexes.get(nodeName)!.index) {
                        const scc: string[] = [];
                        let current: string;
                        do {
                              current = stack.pop()!;
                              scc.push(current);
                        } while (current !== nodeName);

                        if (scc.length > 1) {
                              sccs.push(scc);
                        }
                  }
            };

            this.dependencyGraph.forEach((_, nodeName) => {
                  if (!indexes.has(nodeName)) {
                        strongConnect(nodeName);
                  }
            });

            return sccs.length > 0;
      }

      private topologicalSort(): { order: string[], hasCycle: boolean } {
            const inDegree = new Map<string, number>();
            const adjacencyList = new Map<string, string[]>();

            // Initialize in-degree counts and adjacency list
            this.dependencyGraph.forEach((node, nodeName) => {
                  inDegree.set(nodeName, 0);
                  adjacencyList.set(nodeName, []);
            });

            this.dependencyGraph.forEach(node => {
                  node.dependencies.forEach(depName => {
                        if (this.dependencyGraph.has(depName)) {
                              inDegree.set(depName, (inDegree.get(depName) || 0) + 1);
                              adjacencyList.get(node.name)!.push(depName);
                        }
                  });
            });

            const queue: string[] = [];
            inDegree.forEach((degree, nodeName) => {
                  if (degree === 0) queue.push(nodeName);
            });

            const order: string[] = [];
            while (queue.length > 0) {
                  const nodeName = queue.shift()!;
                  order.push(nodeName);

                  adjacencyList.get(nodeName)!.forEach(depName => {
                        inDegree.set(depName, inDegree.get(depName)! - 1);
                        if (inDegree.get(depName)! === 0) {
                              queue.push(depName);
                        }
                  });
            }

            return {
                  order,
                  hasCycle: order.length !== this.dependencyGraph.size
            };
      }

      /**
       * Detect which package ecosystems are used in the repository
       */
      private async detectEcosystems(octokit: any, owner: string, repo: string) {
            const ecosystems: string[] = [];
            try {
                  // Get root directory files to identify manifest files
                  const { data: rootFiles } = await octokit.rest.repos.getContent({
                        owner,
                        repo,
                        path: ''
                  });

                  console.log("rootFiles", rootFiles);

                  // Check for each ecosystem's manifest files
                  for (const [ecosystem, manifestFiles] of Object.entries(ECOSYSTEM_MANIFESTS)) {
                        let hasManifest = false;
                        let hasLockFile = false;

                        // Loop through the files in the repository to check for the ecosystem's files
                        for (const rootFile of rootFiles) {
                              if (rootFile.type === 'file') {
                                    // Check if the file matches any of the patterns for the ecosystem
                                    if (this.matchesPattern(rootFile.name, manifestFiles[0])) {
                                          hasManifest = true;
                                    }
                                    if (this.matchesPattern(rootFile.name, manifestFiles[1])) {
                                          hasLockFile = true;
                                    }
                              }
                        }

                        // If we find both the manifest and lock file, add the ecosystem to the list
                        if (hasManifest && hasLockFile) {
                              ecosystems.push(ecosystem);
                              break;  // We can break here since we've found the ecosystem
                        }
                  }

                  return ecosystems;
            } catch (error: any) {
                  if (error.status === 401 || error.message === 'Bad credentials') {
                        throw new Error('Invalid GitHub access token or expired');
                  }
                  console.error('Error detecting ecosystems', error);
                  return [];
            }
      }


      /**
       * Check if a filename matches a pattern (supports wildcards)
       */
      private matchesPattern(filename: string, pattern: string): boolean {
            if (pattern.includes('*')) {
                  const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
                  return regex.test(filename);
            }
            return filename === pattern;
      }

      /**
       * Get dependency files from the repository
       */
      private async getDependencyFiles(octokit: any, owner: string, repo: string, ecosystems: string[]): Promise<Record<string, { content: string, ecosystem: string }>> {
            const dependencyFiles: Record<string, { content: string, ecosystem: string }> = {};

            try {
                  // Get root files
                  const { data: rootFiles } = await octokit.rest.repos.getContent({
                        owner,
                        repo,
                        path: ''
                  });

                  // Check for manifest files and get their content
                  for (const ecosystem of ecosystems) {
                        const manifestPatterns = ECOSYSTEM_MANIFESTS[ecosystem as keyof typeof ECOSYSTEM_MANIFESTS] || [];

                        for (const file of rootFiles) {
                              if (file.type === 'file' && manifestPatterns.some(pattern => this.matchesPattern(file.name, pattern))) {
                                    try {
                                          const { data } = await octokit.rest.repos.getContent({
                                                owner,
                                                repo,
                                                path: file.path
                                          });

                                          const content = Buffer.from(data.content, 'base64').toString();
                                          dependencyFiles[file.name] = {
                                                content,
                                                ecosystem
                                          };
                                    } catch (error) {
                                          console.error(`Error fetching content for ${file.name}:`, error);
                                    }
                              }
                        }
                  }

                  return dependencyFiles;
            } catch (error) {
                  console.error('Error fetching dependency files:', error);
                  return {};
            }
      }

      /**
       * Extract dependencies from all files
       */
      private async extractAllDependencies(dependencyFiles: Record<string, { content: string, ecosystem: string }>, octokit: any, owner: string, repo: string): Promise<DependencyNode[]> {
            const allDependencies: DependencyNode[] = [];

            for (const [filename, { content, ecosystem }] of Object.entries(dependencyFiles)) {
                  try {
                        const dependencies = await this.extractDependenciesForEcosystem(filename, content, ecosystem, octokit, owner, repo);
                        allDependencies.push(...dependencies);
                  } catch (error) {
                        console.error(`Error extracting dependencies from ${filename}:`, error);
                  }
            }

            return allDependencies;
      }

      /**
       * Extract dependencies for a specific ecosystem
       */
      private async extractDependenciesForEcosystem(
            filename: string,
            content: string,
            ecosystem: string,
            octokit: any,
            owner: string,
            repo: string
      ): Promise<DependencyNode[]> {
            console.log("ecosystem", ecosystem)
            switch (ecosystem) {
                  case 'npm':
                        return this.extractNpmDependencies(content, ecosystem, octokit, owner, repo);
                  case 'pnpm':
                        return this.extractPnpmDependencies(content, ecosystem, octokit, owner, repo);
                  case 'yarn':
                        return this.extractYarnDependencies(content, ecosystem, octokit, owner, repo);
                  default:
                        console.log(`Unsupported ecosystem: ${ecosystem}`);
                        return [];
            }
      }

      async extractNpmDependencies(
            content: string,
            ecosystem: string,
            octokit: any,
            owner: string,
            repo: string
      ): Promise<DependencyNode[]> {
            try {
                  const packageJson = JSON.parse(content);
                  const dependencies: DependencyNode[] = [];
                  const dependencyMap: Map<string, DependencyNode> = new Map();

                  // Helper function to add a dependency to our map
                  const addDependency = (name: string, version: string) => {
                        if (!dependencyMap.has(name)) {
                              dependencyMap.set(name, {
                                    name,
                                    version: this.normalizeVersion(version),
                                    dependencies: [],
                                    ecosystem
                              });
                        }
                  };

                  // Process regular dependencies
                  if (packageJson.dependencies) {
                        Object.entries(packageJson.dependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  // Process dev dependencies
                  if (packageJson.devDependencies) {
                        Object.entries(packageJson.devDependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  // Try to get the lock file to extract the complete dependency tree
                  let lockFileContent: string | null = null;

                  // Check for package-lock.json first
                  try {
                        const { data } = await octokit.rest.repos.getContent({
                              owner,
                              repo,
                              path: 'package-lock.json'
                        });
                        lockFileContent = Buffer.from(data.content, 'base64').toString();
                        console.log("lockFileContent", lockFileContent)
                  } catch (error) {
                        // If package-lock.json doesn't exist, try npm-shrinkwrap.json
                        try {
                              const { data } = await octokit.rest.repos.getContent({
                                    owner,
                                    repo,
                                    path: 'npm-shrinkwrap.json'
                              });
                              lockFileContent = Buffer.from(data.content, 'base64').toString();
                        } catch (error) {
                              console.log('No package-lock.json or npm-shrinkwrap.json found');
                        }
                  }

                  if (lockFileContent) {
                        try {
                              const lockFile = JSON.parse(lockFileContent);

                              // Process dependencies from lock file
                              const processDependencies = (deps: Record<string, any>, parentNode?: DependencyNode) => {
                                    if (!deps) return;

                                    Object.entries(deps).forEach(([name, depInfo]) => {
                                          // Add the dependency if it's not already in our map
                                          if (!dependencyMap.has(name)) {
                                                dependencyMap.set(name, {
                                                      name,
                                                      version: this.normalizeVersion(depInfo.version),
                                                      dependencies: [],
                                                      ecosystem
                                                });
                                          }

                                          // If this is a nested dependency, add it to the parent's dependencies
                                          if (parentNode && !parentNode.dependencies.includes(name)) {
                                                parentNode.dependencies.push(name);
                                          }

                                          // Process this dependency's dependencies
                                          if (depInfo.dependencies) {
                                                const currentDep = dependencyMap.get(name)!;
                                                processDependencies(depInfo.dependencies, currentDep);
                                          }
                                    });
                              };

                              // Start processing from the root dependencies
                              if (lockFile.dependencies) {
                                    processDependencies(lockFile.dependencies);
                              }
                        } catch (error) {
                              console.error('Error parsing lock file:', error);
                        }
                  } else {
                        // Fallback: if no lock file, just use the direct dependencies from package.json
                        dependencyMap.forEach(dep => {
                              if (packageJson.dependencies) {
                                    dep.dependencies = Object.keys(packageJson.dependencies)
                                          .filter(depName => dependencyMap.has(depName));
                              }
                        });
                  }

                  // Convert the map to an array
                  return Array.from(dependencyMap.values());
            } catch (error) {
                  console.error('Error parsing package.json:', error);
                  return [];
            }
      }

      private async extractPnpmDependencies(
            content: string,
            ecosystem: string,
            octokit: any,
            owner: string,
            repo: string
      ): Promise<DependencyNode[]> {
            try {
                  // First fetch the package.json to get direct dependencies
                  let packageJsonContent: string;
                  try {
                        const { data } = await octokit.rest.repos.getContent({
                              owner,
                              repo,
                              path: 'package.json'
                        });
                        packageJsonContent = Buffer.from(data.content, 'base64').toString();
                  } catch (error) {
                        console.error('Error fetching package.json for PNPM dependencies:', error);
                        return [];
                  }

                  const packageJson = JSON.parse(packageJsonContent);
                  const dependencyMap: Map<string, DependencyNode> = new Map();

                  // Process package.json dependencies
                  const addDependency = (name: string, version: string) => {
                        if (!dependencyMap.has(name)) {
                              dependencyMap.set(name, {
                                    name,
                                    version: this.normalizeVersion(version),
                                    dependencies: [],
                                    ecosystem
                              });
                        }
                  };

                  // Add direct dependencies from package.json
                  if (packageJson.dependencies) {
                        Object.entries(packageJson.dependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  if (packageJson.devDependencies) {
                        Object.entries(packageJson.devDependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  // Parse the pnpm-lock.yaml file using js-yaml
                  try {
                        const lockFileData = yaml.load(content) as any;

                        // Process packages from the lockfile
                        if (lockFileData && lockFileData.packages) {
                              // In pnpm lockfile, packages are stored with a path-like key
                              Object.entries(lockFileData.packages).forEach(([pkgKey, pkgInfo]: [string, any]) => {
                                    // Skip the root package (usually denoted by '.')
                                    if (pkgKey === '.') return;

                                    // Parse the package name and version from the key
                                    // Format might be: /package-name/1.0.0 or /package-name/1.0.0_other-pkg@2.0.0
                                    const keyParts = pkgKey.split('/');
                                    if (keyParts.length < 3) return; // Skip invalid entries

                                    // Get package name (removing the leading empty string from split)
                                    const name = keyParts[1];
                                    // Get version (might contain peer dependency info after _)
                                    let version = keyParts[2].split('_')[0];

                                    // Add to dependency map if not exists
                                    if (!dependencyMap.has(name)) {
                                          dependencyMap.set(name, {
                                                name,
                                                version: this.normalizeVersion(version),
                                                dependencies: [],
                                                ecosystem
                                          });
                                    }

                                    // Process dependencies of this package
                                    const currentNode = dependencyMap.get(name)!;
                                    if (pkgInfo.dependencies) {
                                          Object.entries(pkgInfo.dependencies).forEach(([depName, depVersion]: [string, any]) => {
                                                // Add dependency to the graph if not already there
                                                if (!dependencyMap.has(depName)) {
                                                      dependencyMap.set(depName, {
                                                            name: depName,
                                                            version: this.normalizeVersion(depVersion as string),
                                                            dependencies: [],
                                                            ecosystem
                                                      });
                                                }

                                                // Add the dependency relationship
                                                if (!currentNode.dependencies.includes(depName)) {
                                                      currentNode.dependencies.push(depName);
                                                }
                                          });
                                    }
                              });
                        }

                        // If the lockfile has importers section (pnpm v6+)
                        if (lockFileData && lockFileData.importers && lockFileData.importers['.']) {
                              const rootImporter = lockFileData.importers['.'];

                              // Process direct dependencies
                              if (rootImporter.dependencies) {
                                    Object.entries(rootImporter.dependencies).forEach(([name, spec]: [string, any]) => {
                                          const version = typeof spec === 'string' ? spec : spec.version;
                                          addDependency(name, version);
                                    });
                              }

                              // Process dev dependencies
                              if (rootImporter.devDependencies) {
                                    Object.entries(rootImporter.devDependencies).forEach(([name, spec]: [string, any]) => {
                                          const version = typeof spec === 'string' ? spec : spec.version;
                                          addDependency(name, version);
                                    });
                              }
                        }
                  } catch (error) {
                        console.error('Error parsing pnpm-lock.yaml:', error);
                  }

                  return Array.from(dependencyMap.values());
            } catch (error) {
                  console.error('Error extracting PNPM dependencies:', error);
                  return [];
            }
      }

      private async extractYarnDependencies(
            content: string,
            ecosystem: string,
            octokit: any,
            owner: string,
            repo: string
      ): Promise<DependencyNode[]> {
            try {
                  // First fetch the package.json to get direct dependencies
                  let packageJsonContent: string;
                  try {
                        const { data } = await octokit.rest.repos.getContent({
                              owner,
                              repo,
                              path: 'package.json'
                        });
                        packageJsonContent = Buffer.from(data.content, 'base64').toString();
                  } catch (error) {
                        console.error('Error fetching package.json for Yarn dependencies:', error);
                        return [];
                  }

                  const packageJson = JSON.parse(packageJsonContent);
                  const dependencyMap: Map<string, DependencyNode> = new Map();

                  // Helper function to add a dependency to our map
                  const addDependency = (name: string, version: string) => {
                        if (!dependencyMap.has(name)) {
                              dependencyMap.set(name, {
                                    name,
                                    version: this.normalizeVersion(version),
                                    dependencies: [],
                                    ecosystem
                              });
                        }
                  };

                  // Process direct dependencies from package.json
                  if (packageJson.dependencies) {
                        Object.entries(packageJson.dependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  if (packageJson.devDependencies) {
                        Object.entries(packageJson.devDependencies).forEach(([name, version]) => {
                              addDependency(name, version as string);
                        });
                  }

                  // Parse yarn.lock file
                  // Yarn lock files have a specific format different from JSON or YAML
                  // We need to parse it manually

                  // Split the content by lines
                  const lines = content.split('\n');
                  let currentPackage: string | null = null;
                  let currentVersion: string | null = null;
                  let currentDependencies: string[] = [];

                  for (let i = 0; i < lines.length; i++) {
                        const line = lines[i].trim();

                        // Package entry starts with a package name and optional version constraints
                        if (line && !line.startsWith('#') && line.includes('"')) {
                              // If we were processing a package, add it to our map
                              if (currentPackage && currentVersion) {
                                    const existingNode = dependencyMap.get(currentPackage);
                                    if (existingNode) {
                                          // Merge dependencies
                                          currentDependencies.forEach(dep => {
                                                if (!existingNode.dependencies.includes(dep)) {
                                                      existingNode.dependencies.push(dep);
                                                }
                                          });
                                    } else {
                                          dependencyMap.set(currentPackage, {
                                                name: currentPackage,
                                                version: currentVersion,
                                                dependencies: [...currentDependencies],
                                                ecosystem
                                          });
                                    }
                              }

                              // Parse the package entry
                              // In yarn.lock, entries look like: 
                              // "package-name@^1.0.0", "package-name@~1.0.0":
                              const packageMatch = line.match(/"([^"]+?)@[^"]*":/);
                              if (packageMatch) {
                                    currentPackage = packageMatch[1];
                                    currentDependencies = [];
                              } else {
                                    currentPackage = null;
                              }
                        }
                        // Version line
                        else if (line.startsWith('  version') && currentPackage) {
                              const versionMatch = line.match(/version "([^"]+)"/);
                              if (versionMatch) {
                                    currentVersion = versionMatch[1];
                              }
                        }
                        // Dependencies
                        else if (line.startsWith('  dependencies:') && currentPackage) {
                              // Dependencies section started, process the following lines
                              let j = i + 1;
                              while (j < lines.length && lines[j].startsWith('    ')) {
                                    const depLine = lines[j].trim();
                                    const depMatch = depLine.match(/([^:]+): "([^"]+)"/);

                                    if (depMatch) {
                                          const depName = depMatch[1];
                                          const depVersion = depMatch[2];

                                          // Add to dependency map if not exists
                                          if (!dependencyMap.has(depName)) {
                                                dependencyMap.set(depName, {
                                                      name: depName,
                                                      version: this.normalizeVersion(depVersion),
                                                      dependencies: [],
                                                      ecosystem
                                                });
                                          }

                                          if (!currentDependencies.includes(depName)) {
                                                currentDependencies.push(depName);
                                          }
                                    }
                                    j++;
                              }
                              i = j - 1; // Skip processed lines
                        }
                  }

                  // Don't forget to add the last package
                  if (currentPackage && currentVersion) {
                        const existingNode = dependencyMap.get(currentPackage);
                        if (existingNode) {
                              currentDependencies.forEach(dep => {
                                    if (!existingNode.dependencies.includes(dep)) {
                                          existingNode.dependencies.push(dep);
                                    }
                              });
                        } else {
                              dependencyMap.set(currentPackage, {
                                    name: currentPackage,
                                    version: currentVersion,
                                    dependencies: [...currentDependencies],
                                    ecosystem
                              });
                        }
                  }

                  return Array.from(dependencyMap.values());
            } catch (error) {
                  console.error('Error parsing yarn.lock:', error);
                  return [];
            }
      }

      /**
       * Get the latest version for a dependency
       */
      private async getLatestVersion(dependency: { name: string, version: string, ecosystem: string }): Promise<string | null> {
            try {
                  switch (dependency.ecosystem) {
                        case 'npm':
                        case 'pnpm':
                        case 'yarn':
                              return await this.getLatestNpmVersion(dependency.name);
                        default:
                              return null;
                  }
            } catch (error) {
                  console.error(`Error fetching latest version for ${dependency.name}:`, error);
                  return null;
            }
      }

      /**
       * Get latest NPM package version
       */
      private async getLatestNpmVersion(packageName: string): Promise<string | null> {
            try {
                  const response = await axios.get(`https://registry.npmjs.org/${packageName}`);
                  return response.data['dist-tags']?.latest || null;
            } catch (error) {
                  console.error(`Error fetching NPM package information for ${packageName}:`, error);
                  return null;
            }
      }


      private async checkVulnerabilities(dependencies: Array<{ name: string, version: string, ecosystem: string }>): Promise<{
            vulnerabilities: Vulnerability[],
            outdatedDependencies: { name: string, currentVersion: string, latestVersion: string, ecosystem: string }[]
      }> {
            const vulnerabilities: Vulnerability[] = [];
            const outdatedDependencies: { name: string, currentVersion: string, latestVersion: string, ecosystem: string }[] = [];
            for (const dependency of dependencies) {
                  try {
                        // Map our ecosystem names to OSV ecosystem identifiers
                        const osvEcosystem = this.mapToOsvEcosystem(dependency.ecosystem);
                        // Using OSV (Open Source Vulnerabilities) API to check for vulnerabilities
                        const response = await axios.post('https://api.osv.dev/v1/query', {
                              package: {
                                    name: dependency.name,
                                    ecosystem: osvEcosystem
                              },
                              version: this.normalizeVersion(dependency.version)
                        });
                        if (response.data.vulns && response.data.vulns.length > 0) {
                              for (const vuln of response.data.vulns) {
                                    const vulnerability = this.vulnerabilityRepository.create({
                                          packageName: dependency.name,
                                          packageVersion: dependency.version,
                                          ecosystem: dependency.ecosystem,
                                          vulnerabilityId: vuln.id,
                                          description: vuln.summary || 'No description provided',
                                          severity: this.determineSeverity(vuln),
                                          fixedVersion: this.getFixedVersion(vuln),
                                          url: vuln.references?.[0]?.url || null
                                    });
                                    await this.vulnerabilityRepository.save(vulnerability);
                                    vulnerabilities.push(vulnerability);
                              }
                        }
                        // Check for outdated dependencies
                        const latestVersion = await this.getLatestVersion(dependency);
                        if (latestVersion && this.isOutdated(dependency.version, latestVersion)) {
                              outdatedDependencies.push({
                                    name: dependency.name,
                                    currentVersion: dependency.version,
                                    latestVersion,
                                    ecosystem: dependency.ecosystem
                              });
                        }
                  } catch (error) {
                        console.error(`Error checking dependencies for ${dependency.name}:`, error);
                  }
            }

            return { vulnerabilities, outdatedDependencies };
      }

      /**
      * Check if a version is outdated compared to the latest version
      */
      private isOutdated(currentVersion: string, latestVersion: string): boolean {
            // Skip comparison for special versions like 'latest'
            if (currentVersion === 'latest') return false;

            try {
                  // Clean versions for comparison (remove ^ ~ etc)
                  const cleanCurrent = this.normalizeVersion(currentVersion);
                  const cleanLatest = this.normalizeVersion(latestVersion);

                  // Compare versions
                  return this.compareVersions(cleanCurrent, cleanLatest) < 0;
            } catch (error) {
                  console.error(`Error comparing versions ${currentVersion} and ${latestVersion}:`, error);
                  return false;
            }
      }

      /**
       * Compare two semver version strings
       * Returns:
       * - positive if v1 > v2
       * - negative if v1 < v2
       * - 0 if equal
       */
      private compareVersions(v1: string, v2: string): number {
            const parts1 = v1.split('.').map(p => parseInt(p.replace(/[^0-9]/g, '')) || 0);
            const parts2 = v2.split('.').map(p => parseInt(p.replace(/[^0-9]/g, '')) || 0);

            // Ensure both have at least 3 parts (major.minor.patch)
            while (parts1.length < 3) parts1.push(0);
            while (parts2.length < 3) parts2.push(0);

            // Compare major, minor, patch
            for (let i = 0; i < 3; i++) {
                  if (parts1[i] !== parts2[i]) {
                        return parts1[i] - parts2[i];
                  }
            }

            return 0;
      }

      /**
       * Map internal ecosystem names to OSV ecosystem identifiers
       */
      private mapToOsvEcosystem(ecosystem: string): string {
            const mappings: Record<string, string> = {
                  pnpm: 'npm',
                  yarn: 'npm',
                  npm: 'npm',
            };

            return mappings[ecosystem] || ecosystem;
      }

      /**
       * Normalize version string to handle semver ranges
       */
      private normalizeVersion(version: string): string {
            // Handle various version formats (^1.2.3, ~1.2.3, etc.)
            return version.replace(/[\^~]/g, '');
      }

      /**
       * Determine severity level from vulnerability data
       */
      private determineSeverity(vulnData: any): 'low' | 'medium' | 'high' | 'critical' {
            if (vulnData.severity) {
                  if (Array.isArray(vulnData.severity)) {
                        for (const sev of vulnData.severity) {
                              if (sev.type === 'CVSS_V3') {
                                    const score = sev.score;
                                    if (score >= 9.0) return 'critical';
                                    if (score >= 7.0) return 'high';
                                    if (score >= 4.0) return 'medium';
                                    return 'low';
                              }
                        }
                  }
            }

            // Default to medium if we can't determine severity
            return 'medium';
      }

      /**
       * Get the fixed version from vulnerability data
       */
      private getFixedVersion(vulnData: any) {
            if (vulnData.affected && Array.isArray(vulnData.affected)) {
                  for (const affected of vulnData.affected) {
                        if (affected.ranges && Array.isArray(affected.ranges)) {
                              for (const range of affected.ranges) {
                                    if (range.type === 'SEMVER' && range.events) {
                                          const fixEvent = range.events.find((e: any) => e.fixed);
                                          if (fixEvent) return fixEvent.fixed;
                                    }
                              }
                        }
                  }
            }
            return null;
      }

      /**
        * Create and save scan result including outdated dependencies
        */
      private async createScanResult(
            owner: string,
            repo: string,
            repositoryId: string,
            vulnerabilities: Vulnerability[],
            dependenciesCount: number,
            errorMessage?: string,
            outdatedDependencies: { name: string, currentVersion: string, latestVersion: string, ecosystem: string }[] = [],
            healthScore?: number,
            outdatedPercentage?: number
      ): Promise<ScanResult> {
            console.log("errorMessage", errorMessage)
            const repository = await this.repositoryRepository.findOne({
                  where: { owner, name: repo, id: repositoryId }
            });

            if (!repository) {
                  throw new Error(`Repository ${owner}/${repo} not found`);
            }

            // Count unique dependencies
            // const uniqueDependencies = new Set(vulnerabilities.map(v => `${v.ecosystem}:${v.packageName}`));

            // Count outdated dependencies
            const outdatedCount = outdatedDependencies.length;

            // Analyze results
            const criticalCount = vulnerabilities.filter(v => v.severity === 'critical').length;
            const highCount = vulnerabilities.filter(v => v.severity === 'high').length;
            const mediumCount = vulnerabilities.filter(v => v.severity === 'medium').length;
            const lowCount = vulnerabilities.filter(v => v.severity === 'low').length;

            // Create scan result
            const scanResult = this.scanResultRepository.create({
                  repository,
                  scanDate: new Date(),
                  dependenciesCount: dependenciesCount,
                  outdatedDependenciesCount: outdatedCount,
                  outdatedDependencies: JSON.stringify(outdatedDependencies),
                  vulnerabilitiesCount: vulnerabilities.length,
                  criticalVulnerabilities: criticalCount,
                  highVulnerabilities: highCount,
                  mediumVulnerabilities: mediumCount,
                  lowVulnerabilities: lowCount,
                  vulnerabilities,
                  healthScore,
                  outdatedPercentage,
                  status: errorMessage ? 'failed' : 'completed',
                  errorMessage
            });
            console.log("scanResultssssssssss", scanResult)
            await this.scanResultRepository.save(scanResult);

            return scanResult;
      }


      /**
       * Get latest scan result for a repository
       */
      async getLatestScanResult(repositoryId: string): Promise<ScanResult | null> {
            return this.scanResultRepository.findOne({
                  where: { repository: { id: repositoryId } },
                  relations: ['vulnerabilities'],
                  order: { scanDate: 'DESC' }
            });
      }



}