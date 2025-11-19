import apiClient from '../api';

export interface SentimentMetrics {
      overall: string;
      positive: number;
      neutral: number;
      negative: number;
}

export interface SentimentTrend {
      date: string;
      positive: number;
      neutral: number;
      negative: number;
}

export interface SentimentComment {
      id: string;
      author: string;
      avatarUrl: string;
      text: string;
      sentiment: 'positive' | 'neutral' | 'negative';
      date: string;
      url: string;
}

const SentimentService = {
      async getRepositorySentiment(repoId: string): Promise<SentimentMetrics> {
            const { data } = await apiClient.get(`/repositories/${repoId}/sentiment`);
            return data.sentiment;
      },

      async getSentimentTrend(repoId: string): Promise<SentimentTrend[]> {
            const { data } = await apiClient.get(`/repositories/${repoId}/sentiment/trend`);
            return data.trend;
      },

      async getSentimentComments(repoId: string): Promise<SentimentComment[]> {
            const { data } = await apiClient.get(`/repositories/${repoId}/sentiment/comments`);
            return data.comments;
      },
};

export default SentimentService; 