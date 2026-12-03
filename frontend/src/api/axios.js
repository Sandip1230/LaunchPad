import axios from 'axios';

export const TOKEN_KEY = 'launchpad_token';
export const ACTIVE_PROJECT_KEY = 'launchpad_active_project';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const projectId = localStorage.getItem(ACTIVE_PROJECT_KEY);
  if (projectId) {
    config.headers['X-Project-Id'] = projectId;
  }
  return config;
});

// If a protected request comes back 401 (expired or invalid token), log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.includes('/auth/')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

export default api;