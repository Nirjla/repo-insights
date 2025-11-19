import apiClient from '../api';

export interface HealthMetrics {
      healthScore: number;
      activityLevel: number;
      dependenciesHealth: number;
      securityHealth: number;
      issues: {
            open: number;
            closed: number;
            averageResolutionTime: string;
      };
      pullRequests: {
            open: number;
            merged: number;
            averageMergeTime: string;
      };
      commits: {
            total: number;
            lastWeek: number;
      };
      dependencies: {
            total: number;
            outdated: number;
            vulnerable: number;
      };
      securityAlerts: {
            high: number;
            medium: number;
            low: number;
      };
}

export interface HealthTrend {
      date: string;
      score: number;
}

export interface Vulnerability {
      id: string;
      packageName: string;
      packageVersion: string;
      ecosystem: string;
      vulnerabilityId: string;
      description: string;
      severity: string;
      fixedVersion: string;
      url: string;
}

export interface VulnerabilityResult {
      scanDate: string;
      vulnerabilities: Vulnerability[];
}

export interface OutdatedDependency {
      name: string;
      currentVersion: string;
      latestVersion: string;
      type: string;
}

export interface UpdateRecommendation {
      packageName: string;
      currentVersion: string;
      recommendedVersion: string;
      importance: 'critical' | 'high' | 'medium' | 'low';
      reason: string;
}

const HealthService = {
      async getRepositoryHealth(repoId: string): Promise<HealthMetrics> {
            const { data } = await apiClient.get(`/repositories/${repoId}/health`);
            return data.health;
      },

      async getHealthTrend(repoId: string): Promise<HealthTrend[]> {
            const { data } = await apiClient.get(`/repositories/${repoId}/health/trend`);
            return data.trend;
      },

      async scanRepositoryDependencies(repoId: string): Promise<boolean> {
            try {
                  const { data } = await apiClient.post(`/repositories/${repoId}/health/scan-dependencies`);
                  return data.success;
            } catch (error) {
                  console.error('Failed to scan dependencies:', error);
                  throw error;
            }
      },

      async getVulnerabilities(repoId: string): Promise<VulnerabilityResult> {
            const { data } = await apiClient.get(`/repositories/${repoId}/health/vulnerabilities`);
            return data;
      },

      async getOutdatedDependencies(repoId: string): Promise<OutdatedDependency[]> {
            const { data } = await apiClient.get(`/repositories/${repoId}/health/outdated-dependencies`);
            return data.dependencies;
      },

      async getUpdateRecommendations(repoId: string): Promise<UpdateRecommendation[]> {
            const { data } = await apiClient.get(`/repositories/${repoId}/health/update-recommendations`);
            return data.recommendations;
      },
};

export default HealthService; 