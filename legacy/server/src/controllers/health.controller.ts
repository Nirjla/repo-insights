// src/controllers/health.controller.ts
import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { RepositoryService } from '../services/repository/repository.service';
import { DependencyScannerService } from '../services/scanner/dependency-scanner.service';
import { HealthService } from '../services/health/health.service';
const healthService = new HealthService();
const repositoryService = new RepositoryService();

export class HealthController {
      async scanResults(req: AuthenticatedRequest, res: Response) {
            const { id } = req.params;
            try {
                  const repository = await repositoryService.getRepositoryById(req.user.id, id);
                  if (!repository.isScanned) {
                        throw new Error(`Repository ${repository.owner}/${repository.name} not scanned yet`);
                  }
                  const octokit = await repositoryService.createOctokitClient(req.user.id);

                  const results = await healthService.getDependencyMetrics(octokit, repository.owner, repository.name)
                  res.status(200).json({
                        success: true,
                        message: 'Dependency scan results',
                        scan: {
                              results
                        }
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to find scan results'
                  });
            }

      }

      async scanDependencies(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;
                  const repository = await repositoryService.getRepositoryById(req.user.id, id);
                  await healthService.updateScanStatus(id, true)
                  const octokit = await repositoryService.createOctokitClient(req.user.id);
                  // Create new scanner service instance
                  const dependencyScannerService = new DependencyScannerService();
                  // Trigger a new scan
                  const scanResult = await dependencyScannerService.scanRepository(octokit, repository.owner, repository.name, repository.id);
                  const dependencyMetrics = {
                        id: scanResult.id,
                        scanDate: scanResult.scanDate,
                        dependenciesCount: scanResult.dependenciesCount,
                        outdatedDependenciesCount: scanResult.outdatedDependenciesCount,
                        outdatedPercentage: scanResult.outdatedPercentage,
                        outdatedDependencies: scanResult.outdatedDependencies,
                        vulnerabilitiesCount: scanResult.vulnerabilitiesCount,
                        criticalVulnerabilities: scanResult.criticalVulnerabilities,
                        highVulnerabilities: scanResult.highVulnerabilities,
                        mediumVulnerabilities: scanResult.mediumVulnerabilities,
                        lowVulnerabilities: scanResult.lowVulnerabilities,
                        status: scanResult.status,
                        errorMessage: scanResult.errorMessage,
                        healthScore: scanResult.healthScore
                  }
                  res.status(200).json({
                        success: true,
                        message: 'Dependency scan completed',
                        scanResults: {
                              ...dependencyMetrics,
                              healthScore: dependencyMetrics.healthScore
                        }
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to scan dependencies'
                  });
            }
      }


      async getVulnerabilityDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;
                  const repository = await repositoryService.getRepositoryById(req.user.id, id);

                  // Create scanner service instance
                  const dependencyScannerService = new DependencyScannerService();

                  // Get the latest scan result with vulnerabilities
                  const scanResult = await dependencyScannerService.getLatestScanResult(repository.id);

                  if (!scanResult) {
                        throw new Error('No scan results found for this repository');
                  }

                  res.status(200).json({
                        success: true,
                        scanDate: scanResult.scanDate,
                        vulnerabilities: scanResult.vulnerabilities.map(v => ({
                              id: v.id,
                              packageName: v.packageName,
                              packageVersion: v.packageVersion,
                              ecosystem: v.ecosystem,
                              vulnerabilityId: v.vulnerabilityId,
                              description: v.description,
                              severity: v.severity,
                              fixedVersion: v.fixedVersion,
                              url: v.url
                        }))
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to get vulnerability details'
                  });
            }
      }
      async getOutdatedDependencies(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;
                  const repository = await repositoryService.getRepositoryById(req.user.id, id);

                  const octokit = await repositoryService.createOctokitClient(req.user.id);

                  const outdatedDependencies = await healthService.getOutdatedDependencies(octokit, repository.owner, repository.name);

                  res.status(200).json({
                        success: true,
                        outdatedDependencies
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to get outdated dependencies'
                  });
            }
      }
      async getUpdateRecommendations(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;
                  const repository = await repositoryService.getRepositoryById(req.user.id, id);

                  const octokit = await repositoryService.createOctokitClient(req.user.id);

                  const updateRecommendations = await healthService.getUpdateRecommendations(octokit, repository.owner, repository.name);

                  res.status(200).json({
                        success: true,
                        updateRecommendations
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to get update recommendations'
                  });
            }
      }



}           