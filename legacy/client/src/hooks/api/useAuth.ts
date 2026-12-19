import AuthService, { User } from '@/lib/services/auth.service';
import SettingsService from '@/lib/services/settings.service';
import { useMutation, UseMutationResult } from '@tanstack/react-query';
// import { AuthService } from '@/lib/api/auth';
import { toast } from 'sonner';

export interface LoginCredentials {
      email: string;
      password: string;
}
export interface Profile {
      name?: string
      email?: string
      githubAccessToken?: string
}

export interface RegisterCredentials {
      name: string;
      email: string;
      password: string;
      passwordConfirmation: string;
}

export function useLogin(): UseMutationResult<{ user: User; token: string }, any, LoginCredentials> {
      const mutation = useMutation({
            mutationFn: (credentials: LoginCredentials) => AuthService.login(credentials),
            onSuccess: (data) => {
                  localStorage.setItem('auth_token', data.token);
                  toast.success('Logged in successfully');
                  // navigate('/dashboard');
                  window.location.href = '/dashboard';
            },
            onError: (error: any) => {
                  toast.error(error.message || 'Failed to login');
            },
      });
      return mutation
}

export function useRegister() {
      return useMutation({
            mutationFn: (credentials: RegisterCredentials) => AuthService.register(credentials),
            onSuccess: (data) => {
                  localStorage.setItem('auth_token', data.token);
                  toast.success('Account created successfully');
                  window.location.href = '/dashboard';
            },
            onError: (error: any) => {
                  toast.error(error.message || 'Failed to create account');
            },
      });
}

export function useSocialAuth() {
      // const navigate = useNavigate();
      const handleSocialAuth = async (provider: 'google' | 'github') => {
            try {
                  provider === 'google'
                        ? AuthService.loginWithGoogle()
                        : AuthService.loginWithGithub();

                  // window.location.href = url;
            } catch (error) {
                  toast.error(`Failed to authenticate with ${provider}`);
            }
      };

      return { handleSocialAuth };
}

export function useUpdateSettings() {
      return useMutation({
            mutationFn: (profile: Profile) => AuthService.updateProfileSettings(profile),
            onSuccess: () => {
                  // toast.success('Profile Updated');
            },
            onError: (error: any) => {
                  toast.error(error.message || 'Failed to update profile');
            }
      })
}