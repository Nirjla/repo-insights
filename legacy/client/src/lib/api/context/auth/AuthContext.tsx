import { LoginCredentials, RegisterCredentials, useLogin, useRegister, useSocialAuth } from '@/hooks/api/useAuth';
import AuthService, { User } from '@/lib/services/auth.service';
import { UseMutationResult } from '@tanstack/react-query';
import { createContext, useContext, ReactNode, useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

interface AuthContextType {
      login: UseMutationResult<{ user: User; token: string }, any, LoginCredentials>;
      register: UseMutationResult<{ user: User; token: string }, any, RegisterCredentials>;
      socialAuth: ReturnType<typeof useSocialAuth>;
      logout: () => void;
      user: User | null;
      isLoading: boolean;
      isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
      children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
      const [user, setUser] = useState<User | null>(null);
      const [isLoading, setIsLoading] = useState<boolean>(true);
      const [initialCheckDone, setInitialCheckDone] = useState<boolean>(false);

      const isAuthenticated = !!user;
      const login = useLogin();
      const register = useRegister();
      const socialAuth = useSocialAuth();

      const setAuthData = useCallback((userData: User | null, token: string | null) => {
            setUser(userData);
            if (token) {
                  localStorage.setItem('auth_token', token);
            } else {
                  localStorage.removeItem('auth_token');
            }
      }, []);
      const isTokenExpired = (token: string): boolean => {
            try {
                  const payload = JSON.parse(atob(token.split('.')[1]));
                  console.log("payload", payload)
                  return payload.exp * 1000 < Date.now();
            } catch (e) {
                  return true; // If we can't decode the token, assume it's expired
            }
      };
      const checkAuth = useCallback(async () => {
            setIsLoading(true);
            try {
                  const token = localStorage.getItem('auth_token');

                  // Exit early if no token or token is expired
                  if (!token || isTokenExpired(token)) {
                        setAuthData(null, null);
                        return;
                  }

                  const userData = await AuthService.getCurrentUser();
                  setAuthData(userData, token);
            } catch (error: any) {
                  console.error('Auth check failed:', error);

                  // If unauthorized (401), clear auth data
                  if (error.response?.status === 401) {
                        setAuthData(null, null);
                  }
            } finally {
                  setIsLoading(false);
                  setInitialCheckDone(true);
            }
      }, [setAuthData]);
      // Initial auth check - runs only once on mount
      useEffect(() => {
            if (!initialCheckDone) {
                  checkAuth();
            }
      }, [checkAuth, initialCheckDone]);

      const logout = useCallback(() => {
            setAuthData(null, null);
            window.location.href = '/login';
            toast.success('Successfully logged out!');
      }, [setAuthData]);

      // Handle login success
      useEffect(() => {
            if (login.isSuccess && login.data) {
                  setAuthData(login.data.user, login.data.token);
                  toast.success('Successfully logged in!');
            }
      }, [login.isSuccess, login.data, setAuthData]);

      // Handle register success
      useEffect(() => {
            if (register.isSuccess && register.data) {
                  setAuthData(register.data.user, register.data.token);
                  toast.success('Successfully registered!');
            }
      }, [register.isSuccess, register.data, setAuthData]);

      return (
            <AuthContext.Provider value={{
                  login,
                  register,
                  socialAuth,
                  logout,
                  user,
                  isLoading: isLoading,
                  isAuthenticated
            }}>
                  {children}
            </AuthContext.Provider>
      );
};

export const useAuth = (): AuthContextType => {
      const context = useContext(AuthContext);
      if (!context) {
            throw new Error('useAuth must be used within an AuthProvider');
      }
      return context;
};