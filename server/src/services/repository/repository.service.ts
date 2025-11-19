import { AppDataSource } from "../../db/data-source";
import { Repository } from "../../db/entities/repository.entity";
import { User } from "../../db/entities/user.entity";
import { AuthService } from "../auth/auth.service";
import { HealthService } from "../health/health.service";
export class RepositoryService {
      private repositoryRepository = AppDataSource.getRepository(Repository)
      private userRepository = AppDataSource.getRepository(User)
      private authService = new AuthService()
      private octokitConstructor: any = null
      // Helper method to get Octokit constructor (only imports once)
      private async getOctokitConstructor(): Promise<any> {
            if (!this.octokitConstructor) {
                  const { Octokit } = await import('octokit');
                  this.octokitConstructor = Octokit;
            }
            return this.octokitConstructor;
      }
      async createOctokitClient(userId: string) {
            try {
                  const token = await this.authService.getGithubAccessToken(userId);
                  console.log("token", token);
                  if (!token) {
                        throw new Error('GitHub access token not found for this user');
                  }
                  const Octokit = await this.getOctokitConstructor();
                  return new Octokit({ auth: token });
            } catch (error: any) {
                  if (error.status === 401 || error.message === 'Bad credentials') {
                        throw new Error('Invalid GitHub access token or expired');
                  }
                  console.error('Failed to create Octokit client:', error);
                  throw new Error('Failed to create Octokit client');
            }
      }
      async getRepositoryById(userId: string, repositoryId: string) {
            const repository = await this.repositoryRepository.findOne({
                  where: { id: repositoryId, user: { id: userId } },
                  relations: ['user']
            });
            if (!repository) {
                  throw new Error('Repository not found');
            }
            return repository;
      }

      async getRepositoryDetails(userId: string, repositoryId: string) {
            const repository = await this.repositoryRepository.findOne({
                  where: { id: repositoryId, user: { id: userId } },
                  relations: ['user', 'scanResults']
            });

            if (!repository) {
                  throw new Error('Repository not found');
            }
            if (repository.scanResults.length > 0) {
                  const latestScanResult = repository.scanResults.sort((a, b) => {
                        return new Date(b.scanDate).getTime() - new Date(a.scanDate).getTime();
                  })[0]; // Get the most recent scan
                  // const healthScore = healthService.calculateHealthScore(latestScanResult);
                  // Calculate outdated percentage
                  // const outdatedPercentage = latestScanResult.dependenciesCount > 0
                  //       ? Math.round((latestScanResult.outdatedDependenciesCount / latestScanResult.dependenciesCount) * 100)
                  //       : 0;

                  return {
                        ...repository,
                        scanResults: {
                              ...latestScanResult,
                              outdatedPercentage: latestScanResult.outdatedPercentage,
                              healthScore: latestScanResult.healthScore
                        }
                  };
            }
            // // Fetch latest data from GitHub
            // const octokit = await this.createOctokitClient(userId);
            // const { data } = await octokit.rest.repos.get({
            //       owner: repository.owner,
            //       repo: repository.name
            // });

            // // Update repository with latest details if needed
            // repository.description = data.description || repository.description;
            // repository.url = data.html_url || repository.url;

            // await this.repositoryRepository.save(repository);

            return repository;
      }

      async addRepository(userId: string, ownerRepo: string) {
            try {
                  const user = await this.userRepository.findOne({ where: { id: userId } })
                  if (!user) {
                        throw new Error('User not found')
                  }
                  console.log("ownerRepo before split:", ownerRepo);
                  const [owner, repo] = ownerRepo.split('/')
                  // Check if repository is already monitored
                  const existingRepo = await this.repositoryRepository.findOne({
                        where: { owner, name: repo, user: { id: userId } }
                  });

                  if (existingRepo) {
                        throw new Error('Repository is already being monitored');
                  }
                  const octokit = await this.createOctokitClient(userId)
                  const { data } = await octokit.rest.repos.get({
                        owner,
                        repo
                  });
                  // Create new repository entity
                  const repository = this.repositoryRepository.create({
                        name: repo,
                        owner,
                        description: data.description || '',
                        githubId: data.id,
                        url: data.html_url,
                        user: user
                  });
                  await this.repositoryRepository.save(repository)
                  return repository
            } catch (error: any) {
                  console.error('Error adding repository:', error);
            }
      }
      async removeRepository(userId: string, repositoryId: string) {
            const repository = await this.repositoryRepository.findOne({
                  where: { id: repositoryId, user: { id: userId } }
            });

            if (!repository) {
                  throw new Error('Repository not found or you do not have permission to remove it');
            }

            await this.repositoryRepository.remove(repository);
            return true;
      }
      async getUserRepositories(userId: string) {
            return await this.repositoryRepository.find({
                  where: { user: { id: userId } },
                  order: { createdAt: 'DESC' },
                  relations: ['scanResults']
            });
      }
}