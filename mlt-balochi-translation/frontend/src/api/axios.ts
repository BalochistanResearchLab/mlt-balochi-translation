import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api', // Proxied through Vite to FastAPI backend
  // Removed default 'Content-Type': 'application/json'
  // Axios will now automatically set Content-Type based on the request data
});

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Auth system disabled: stop sending Authorization headers
    /*
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    */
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
    // Auth system disabled: stop automatic redirects to login
    if (error.response && error.response.status === 401) {
      console.warn('Unauthorized access attempt ignored (Auth disabled)');
      // localStorage.removeItem('token');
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