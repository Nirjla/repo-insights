import apiClient from '../api';

// export interface Repository {
//       id: string;
//       name: string;
//       owner: string;
//       description: string;
//       healthScore: number;
//       sentiment: string;
//       stars: number;
//       issues: number;
// }

// export interface RepositoryDetails extends Repository {
//       activityLevel: number;
//       dependenciesHealth: number;
//       securityHealth: number;
// }

const RepositoryService = {
      async getAllRepositories() {
            const { data } = await apiClient.get('/repositories');
            return data.repositories;
      },

      async getRepositoryById(id: string) {
            const { data } = await apiClient.get(`/repositories/${id}`);
            return data.repository;
      },

      async addRepository(repoUrl: string) {
            const { data } = await apiClient.post('/repositories/add', { repoUrl });
            return data.repository;
      },

      async removeRepository(id: string): Promise<void> {
            await apiClient.delete(`/repositories/${id}/remove`);
      },

      async scanRepository(id: string) {
            const { data } = await apiClient.get(`/repositories/${id}/health/scan-dependencies`)
            return data
      },
      async scanResults(id: string) {
            const { data } = await apiClient.get(`/repositories/${id}/health/scan-results`)
            return data
      }
};

export default RepositoryService; 