import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';  // Use relative URL with the proxy

const apiClient = axios.create({
      baseURL: API_BASE_URL,
      headers: {
            'Content-Type': 'application/json',
      },
      withCredentials: true, // Important for auth cookies
});

// Add a request interceptor for authentication
apiClient.interceptors.request.use(
      (config) => {
            const token = localStorage.getItem('auth_token');
            if (token) {
                  config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
      },
      (error) => Promise.reject(error)
);

// Add a response interceptor for error handling
apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
            if (error.response?.status === 401) {
                  // Handle authentication errors
                  localStorage.removeItem('token');
                  window.location.href = '/login';
            }
            return Promise.reject(error);
      }
);

export default apiClient; 