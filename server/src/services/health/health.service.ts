import axios from "axios";
import { AppDataSource } from "../../db/data-source";
import { Repository } from "../../db/entities/repository.entity";
import { DependencyScannerService } from "../scanner/dependency-scanner.service";


export class HealthService {
      // private repositoryService: RepositoryService;
      private repositoryRepository = AppDataSource.getRepository(Repository);
      private dependencyScannerService: DependencyScannerService;

      async updateScanStatus(id: string, status: boolean) {
            await this.repositoryRepository.update(
                  { id: id },
                  { isScanned: status }
            );
      }
      async getDependencyMetrics(octokit: any, owner: string, repo: string) {
            try {
                  // First check if we have a recent scan result (last 24 hours)
                  const repository = await this.repositoryRepository.findOne({
                        where: { owner, name: repo }
                  });

                  if (!repository) {
                        throw new Error(`Repository ${owner}/${repo} not found`);
                  }

                  let scanResult = await this.dependencyScannerService.getLatestScanResult(repository.id);
                  const oneDayAgo = new Date();
                  oneDayAgo.setDate(oneDayAgo.getDate() - 1);

                  // If no scan result or it's older than 24 hours, initiate a new scan
                  if (!scanResult || scanResult.scanDate < oneDayAgo) {
                        scanResult = await this.dependencyScannerService.scanRepository(octokit, owner, repo, repository.id);
                  }

                  // // Calculate outdated percentage
                  // const outdatedPercentage = scanResult.dependenciesCount > 0
                  //       ? Math.round((scanResult.outdatedDependenciesCount / scanResult.dependenciesCount) * 100)
                  //       : 0;

                  // Parse outdated dependencies
                  let outdatedDependencies = [];
                  if (scanResult.outdatedDependencies) {
                        try {
                              outdatedDependencies = JSON.parse(scanResult.outdatedDependencies);
                        } catch (e) {
                              console.error("Error parsing outdated dependencies:", e);
                        }
                  }

                  const dependencyMetrics = {
                        dependenciesCount: scanResult.dependenciesCount,
                        outdatedDependenciesCount: scanResult.outdatedDependenciesCount,
                        outdatedDependencies: outdatedDependencies,
                        hasVulnerabilities: scanResult.vulnerabilitiesCount > 0,
                        critical: scanResult.criticalVulnerabilities,
                        high: scanResult.highVulnerabilities,
                        medium: scanResult.mediumVulnerabilities,
                        low: scanResult.lowVulnerabilities,
                        total: scanResult.vulnerabilitiesCount,
                        status: scanResult.status,
                        scanDate: scanResult.scanDate,
                        healthScore: scanResult.healthScore,
                        outdatedPercentage: scanResult.outdatedPercentage
                  };
                  // Calculate health score based on dependencies and vulnerabilities
                  // const healthScore = this.calculateHealthScore(dependencyMetrics);

                  return {
                        ...dependencyMetrics,
                        healthScore: scanResult.healthScore,
                        outdatedPercentage: scanResult.outdatedPercentage
                  };

            } catch (error) {
                  console.error("Error getting dependency metrics:", error);
                  return {
                        dependenciesCount: "unknown",
                        outdatedDependenciesCount: 0,
                        outdatedPercentage: 0,
                        outdatedDependencies: [],
                        hasVulnerabilities: false,
                        critical: 0,
                        high: 0,
                        medium: 0,
                        low: 0,
                        total: 0,
                        status: "failed",
                        scanDate: new Date(),
                        healthScore: 0
                  };
            }
      }

      // Health Score Calculation
      async calculateHealthScore(dependencies: any) {

            try {
                  const response = await axios.post('http://localhost:8000/predict', {
                        outdatedPercentage: dependencies.outdatedPercentage,
                        criticalVulnerabilities: dependencies.criticalVulnerabilities,
                        highVulnerabilities: dependencies.highVulnerabilities,
                        mediumVulnerabilities: dependencies.mediumVulnerabilities,
                        lowVulnerabilities: dependencies.lowVulnerabilities
                  });

                  // Extract the health score from the response
                  const healthScore = response.data.healthScore;
                  const integerHealthScore = parseInt(healthScore);
                  return integerHealthScore;
            } catch (error) {
                  console.error("Error calculating health score:", error);
                  return 0; // Return a default value in case of failure
            }
      }

      // let score = 100;

      // // Deduct points based on outdated dependencies
      // if (dependencies.outdatedPercentage > 50) {
      //       score -= 30;  // Significant deduction for high outdated percentage
      // } else if (dependencies.outdatedPercentage > 20) {
      //       score -= 15;  // Moderate deduction for 20-50% outdated dependencies
      // } else if (dependencies.outdatedPercentage > 10) {
      //       score -= 5;  // Minor deduction for 10-20% outdated dependencies
      // }

      // // Deduct points for vulnerabilities based on severity
      // if (dependencies) {
      //       // Critical vulnerabilities have the biggest impact
      //       score -= Math.min(50, dependencies.criticalVulnerabilities * 10);

      //       // High vulnerabilities
      //       score -= Math.min(30, dependencies.highVulnerabilities * 5);

      //       // Medium vulnerabilities
      //       score -= Math.min(15, dependencies.mediumVulnerabilities * 2);

      //       // Low vulnerabilities
      //       score -= Math.min(10, dependencies.lowVulnerabilities * 1);
      // } else if (dependencies.hasVulnerabilities) {
      //       score -= 30; // If no detailed vulnerability data is available, assume significant vulnerabilities
      // }
      // console.log('score', score)
      // // Ensure score is within bounds (0 to 100)
      // return Math.max(0, Math.min(100, score));

      /**
       * Get detailed outdated dependency information
       */
      async getOutdatedDependencies(octokit: any, owner: string, repo: string) {
            try {
                  const metrics = await this.getDependencyMetrics(octokit, owner, repo);

                  return {
                        outdatedDependencies: metrics.outdatedDependencies,
                        outdatedCount: metrics.outdatedDependenciesCount,
                        outdatedPercentage: metrics.outdatedPercentage,
                        totalDependencies: metrics.dependenciesCount,
                        scanDate: metrics.scanDate
                  };
            } catch (error) {
                  console.error("Error getting outdated dependencies:", error);
                  return {
                        outdatedDependencies: [],
                        outdatedCount: 0,
                        outdatedPercentage: 0,
                        totalDependencies: 0,
                        scanDate: new Date()
                  };
            }
      }

      /**
       * Get recommendations for updating dependencies
       */
      async getUpdateRecommendations(octokit: any, owner: string, repo: string) {
            try {
                  const { outdatedDependencies } = await this.getOutdatedDependencies(octokit, owner, repo);

                  // Sort by priority (prioritize high-risk or major version changes)
                  const prioritizedDependencies = outdatedDependencies.map((dep: any) => {
                        const versionGap = this.calculateVersionGap(dep.currentVersion, dep.latestVersion);
                        return {
                              ...dep,
                              priority: versionGap.major > 0 ? 'High' : versionGap.minor > 3 ? 'Medium' : 'Low',
                              updateType: versionGap.major > 0 ? 'Major' : versionGap.minor > 0 ? 'Minor' : 'Patch',
                              versionGap
                        };
                  }).sort((a: any, b: any) => {
                        // High priority first
                        const priorityOrder: Record<string, number> = { 'High': 0, 'Medium': 1, 'Low': 2 };
                        return priorityOrder[a.priority as keyof typeof priorityOrder] - priorityOrder[b.priority as keyof typeof priorityOrder];
                  });

                  return {
                        recommendations: prioritizedDependencies,
                        summary: {
                              highPriority: prioritizedDependencies.filter((d: any) => d.priority === 'High').length,
                              mediumPriority: prioritizedDependencies.filter((d: any) => d.priority === 'Medium').length,
                              lowPriority: prioritizedDependencies.filter((d: any) => d.priority === 'Low').length,
                              majorUpdates: prioritizedDependencies.filter((d: any) => d.updateType === 'Major').length,
                              minorUpdates: prioritizedDependencies.filter((d: any) => d.updateType === 'Minor').length,
                              patchUpdates: prioritizedDependencies.filter((d: any) => d.updateType === 'Patch').length
                        }
                  };
            } catch (error) {
                  console.error("Error generating update recommendations:", error);
                  return {
                        recommendations: [],
                        summary: {
                              highPriority: 0,
                              mediumPriority: 0,
                              lowPriority: 0,
                              majorUpdates: 0,
                              minorUpdates: 0,
                              patchUpdates: 0
                        }
                  };
            }
      }

      /**
       * Calculate version difference between current and latest
       */
      private calculateVersionGap(currentVersion: string, latestVersion: string) {
            try {
                  // Clean up versions
                  const current = currentVersion.replace(/[^0-9.]/g, '').split('.').map(Number);
                  const latest = latestVersion.replace(/[^0-9.]/g, '').split('.').map(Number);

                  // Ensure both have at least 3 parts
                  while (current.length < 3) current.push(0);
                  while (latest.length < 3) latest.push(0);

                  return {
                        major: Math.max(0, latest[0] - current[0]),
                        minor: latest[0] === current[0] ? Math.max(0, latest[1] - current[1]) : 0,
                        patch: latest[0] === current[0] && latest[1] === current[1] ? Math.max(0, latest[2] - current[2]) : 0
                  };
            } catch (error) {
                  console.error(`Error calculating version gap between ${currentVersion} and ${latestVersion}:`, error);
                  return { major: 0, minor: 0, patch: 0 };
            }
      }
}