import { Response } from 'express';
import { RepositoryService } from '../services/repository/repository.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { HealthService } from '../services/health/health.service';

const repositoryService = new RepositoryService()
const healthService = new HealthService()
export class RepositoryController {
      async getRepositoryDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;
                  const repository = await repositoryService.getRepositoryDetails(req.user.id, id);
                  console.log("repository", repository)
                  res.status(200).json({
                        success: true,
                        repository
                  });
            } catch (error: any) {
                  res.status(404).json({
                        success: false,
                        message: error.message || 'Failed to fetch repository details'
                  });
            }
      }

      async addRepository(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { repoUrl } = req.body;
                  console.log("Request body:", req.body);
                  console.log("repoUrl before processing:", repoUrl);

                  if (!repoUrl) {
                        res.status(400).json({ message: 'Repository URL is required' });
                        return;
                  }

                  // Validate GitHub URL format
                  const isValidGithubUrl = repoUrl.startsWith('https://github.com/') || repoUrl.startsWith('http://github.com/');
                  if (!isValidGithubUrl) {
                        res.status(400).json({ message: 'Invalid GitHub repository URL' });
                        return;
                  }

                  // Clean up repository URL to get owner/repo format
                  const repoPath = encodeURI(
                        repoUrl
                              .replace('https://github.com/', '')
                              .replace('http://github.com/', '')
                              .replace('.git', '')
                              .trim()
                  );

                  const repository = await repositoryService.addRepository(req.user.id, repoPath);

                  res.status(201).json({
                        success: true,
                        message: 'Repository added successfully',
                        repository
                  });
            } catch (error: any) {
                  console.error('Error adding repository:', error); // Log error for debugging
                  res.status(400).json({
                        success: false,
                        message: error.message || 'Failed to add repository'
                  });
            }
      }


      async removeRepository(req: AuthenticatedRequest, res: Response): Promise<void> {
            try {
                  const { id } = req.params;

                  await repositoryService.removeRepository(req.user.id, id);

                  res.status(200).json({
                        success: true,
                        message: 'Repository removed successfully'
                  });
            } catch (error: any) {
                  res.status(400).json({
                        success: false,
                        message: error.message || 'Failed to remove repository'
                  });
            }
      }

      // async getUserRepositories(req: AuthenticatedRequest, res: Response) {
      //       try {
      //             const repositories = await repositoryService.getUserRepositories(req.user.id);
      //             const repositoriesWithHealthScore = repositories.map((repo) => {
      //                   // Check if scanResults exist for this repository
      //                   if (repo.scanResults.length > 0) {
      //                         // Sort the scanResults array by scanDate in descending order (latest first)
      //                         const latestScanResult = repo.scanResults.sort((a, b) => {
      //                               return new Date(b.scanDate).getTime() - new Date(a.scanDate).getTime();
      //                         })[0]; // Get the most recent scan
      //                         const outdatedPercentage = latestScanResult.dependenciesCount > 0
      //                               ? Math.round((latestScanResult.outdatedDependenciesCount / latestScanResult.dependenciesCount) * 100)
      //                               : 0;
      //                         // Calculate the health score using the latest scan result
      //                         const healthScore = await healthService.calculateHealthScore({ ...latestScanResult, outdatedPercentage });
      //                         // Calculate outdated percentage


      //                         // Add the health score and the latest scan to the repository object
      //                         return {
      //                               ...repo,
      //                               scanResults: {
      //                                     ...latestScanResult,
      //                                     outdatedPercentage,
      //                                     healthScore
      //                               }
      //                         };
      //                   }

      //                   // Return the repository without a health score or latest scan if no scan results exist
      //                   return repo;
      //             });
      //             res.status(200).json({
      //                   success: true,
      //                   repositories: repositoriesWithHealthScore
      //             });
      //       } catch (error: any) {
      //             res.status(400).json({
      //                   success: false,
      //                   message: error.message || 'Failed to fetch repositories'
      //             });
      //       }
      // }
      async getUserRepositories(req: AuthenticatedRequest, res: Response) {
            try {
                  const repositories = await repositoryService.getUserRepositories(req.user.id);
                  console.log("repositories of user", repositories)
                  const repositoriesWithHealthScore = await Promise.all(repositories.map(async (repo) => {
                        // Check if scanResults exist for this repository
                        if (repo.scanResults && repo.scanResults.length > 0) {
                              // Sort the scanResults array by scanDate in descending order (latest first)
                              const latestScanResult = repo.scanResults.sort((a, b) => {
                                    return new Date(b.scanDate).getTime() - new Date(a.scanDate).getTime();
                              })[0]; // Get the most recent scan

                              // Ensure that latestScanResult has necessary properties
                              // const outdatedPercentage = latestScanResult.dependenciesCount > 0
                              //       ? Math.round((latestScanResult.outdatedDependenciesCount / latestScanResult.dependenciesCount) * 100)
                              //       : 0;

                              // Calculate the health score using the latest scan result
                              // const healthScore = await healthService.calculateHealthScore({ ...latestScanResult });

                              // Add the health score and the latest scan to the repository object
                              return {
                                    ...repo,
                                    scanResults: {
                                          ...latestScanResult,
                                          outdatedPercentage: latestScanResult.outdatedPercentage,
                                          healthScore: latestScanResult.healthScore
                                    }
                              };
                        }

                        // Return the repository without a health score or latest scan if no scan results exist
                        return repo;
                  }));

                  res.status(200).json({
                        success: true,
                        repositories: repositoriesWithHealthScore
                  });
            } catch (error: any) {
                  res.status(400).json({
                        success: false,
                        message: error.message || 'Failed to fetch repositories'
                  });
            }
      }

}