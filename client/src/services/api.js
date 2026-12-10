import axios from 'axios';

// Central Axios instance configured to use Vite's /api proxy in development
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 5000,
});

/**
 * Calls GET /api/health to verify that the Express backend is reachable.
 * @returns {Promise<{ success: boolean, message: string, project: string }>}
 */
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
