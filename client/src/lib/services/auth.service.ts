import { Profile } from '@/hooks/api/useAuth';
import apiClient from '../api';

interface LoginCredentials {
      email: string;
      password: string;
}

interface RegisterData extends LoginCredentials {
      name: string;
}

export interface User {
      id: string;
      name: string,
      email: string;
      password: string;
      githubAccessToken?: string
}

const AuthService = {
      async login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
            const { data } = await apiClient.post('/auth/login', credentials);
            localStorage.setItem('auth_token', data.token);
            return data;
      },

      async register(userData: RegisterData): Promise<{ user: User; token: string }> {
            const { data } = await apiClient.post('/auth/register', userData);
            localStorage.setItem('auth_token', data.token);
            return data;
      },

      async loginWithGithub() {
            window.location.href = `${apiClient.defaults.baseURL}/auth/github`;
      },

      async loginWithGoogle() {
            window.location.href = `${apiClient.defaults.baseURL}/auth/google`;
      },

      async logout() {
            await apiClient.post('/auth/logout');
            localStorage.removeItem('auth_token');
      },

      async getCurrentUser(): Promise<User | null> {
            try {
                  const { data } = await apiClient.get('/auth/me');
                  return data.user;
            } catch (error) {
                  return null;
            }
      },
      async updateProfileSettings(profile: Profile) {
            try {
                  console.log("profile", profile)
                  const { data } = await apiClient.post('/auth/settings', profile)
                  return data.user;
            }
            catch (error: any) {
                  throw new Error(error.message);
            }
      }
}

// isAuthenticated(): boolean {
//       return !!localStorage.getItem('auth_token');
// }

export default AuthService; 