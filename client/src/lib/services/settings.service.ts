import apiClient from '../api';

export interface ProfileSettings {
      firstName: string;
      lastName: string;
      email: string;
}

export interface AppearanceSettings {
      theme: 'light' | 'dark' | 'system';
      compactMode: boolean;
}

export interface NotificationSettings {
      emailNotifications: boolean;
      pushNotifications: boolean;
      securityAlerts: boolean;
      healthAlerts: boolean;
}

export interface ApiKey {
      id: string;
      key: string;
      createdAt: string;
      lastUsed: string | null;
}

const SettingsService = {
      async getProfileSettings(): Promise<ProfileSettings> {
            const { data } = await apiClient.get('/settings/profile');
            return data.profile;
      },

      async updateProfileSettings(settings: ProfileSettings): Promise<ProfileSettings> {
            const { data } = await apiClient.put('/auth/settings', settings);
            return data.profile;
      },

      async getAppearanceSettings(): Promise<AppearanceSettings> {
            const { data } = await apiClient.get('/settings/appearance');
            return data.appearance;
      },

      async updateAppearanceSettings(settings: AppearanceSettings): Promise<AppearanceSettings> {
            const { data } = await apiClient.put('/settings/appearance', settings);
            return data.appearance;
      },

      async getNotificationSettings(): Promise<NotificationSettings> {
            const { data } = await apiClient.get('/settings/notifications');
            return data.notifications;
      },

      async updateNotificationSettings(settings: NotificationSettings): Promise<NotificationSettings> {
            const { data } = await apiClient.put('/settings/notifications', settings);
            return data.notifications;
      },

      async getApiKeys(): Promise<ApiKey[]> {
            const { data } = await apiClient.get('/settings/api-keys');
            return data.apiKeys;
      },

      async createApiKey(): Promise<ApiKey> {
            const { data } = await apiClient.post('/settings/api-keys');
            return data.apiKey;
      },

      async regenerateApiKey(keyId: string): Promise<ApiKey> {
            const { data } = await apiClient.put(`/settings/api-keys/${keyId}/regenerate`);
            return data.apiKey;
      },

      async deleteApiKey(keyId: string): Promise<void> {
            await apiClient.delete(`/settings/api-keys/${keyId}`);
      },
};

export default SettingsService; 