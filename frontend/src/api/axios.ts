import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api', // Proxied through Vite to FastAPI backend
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Handle 401 Unauthorized
    if (error.response && error.response.status === 401) {
      const token = localStorage.getItem('token');

      // Only clear token and redirect if token exists (was a valid session)
      if (token) {
        localStorage.removeItem('token');

        // Only redirect to login if the user is trying to access a protected route
        const publicPaths = ['/', '/login', '/signup'];
        const currentPath = window.location.pathname;

        if (!publicPaths.includes(currentPath) && !currentPath.startsWith('/chat')) {
          // Preserve the attempted URL for redirect after login
          const returnUrl = encodeURIComponent(currentPath);
          window.location.href = `/login?return=${returnUrl}`;
        }
      }
    }

    // Handle 403 Forbidden
    if (error.response && error.response.status === 403) {
      console.error('Access forbidden:', error.response.data);
      // Optional: Redirect to a "forbidden" page or show a toast notification
    }

    // Handle 500+ Server errors
    if (error.response && error.response.status >= 500) {
      console.error('Server error:', error.response.data);
      // Optional: Show a user-friendly error message
    }

    // Handle network errors (no response)
    if (error.code === 'ECONNABORTED' || !error.response) {
      console.error('Network error or timeout:', error.message);
      // Optional: Show offline/connection error message
    }

    return Promise.reject(error);
  }
);

export default apiClient;