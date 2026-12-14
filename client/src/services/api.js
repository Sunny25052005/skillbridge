import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'skillbridge-token';

// Central Axios instance configured to use Vite's /api proxy in development
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 5000,
});

// Automatically attach Bearer JWT token when present in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Calls GET /api/health to verify that the Express backend is reachable.
 */
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

/**
 * Registers a new student account via POST /api/auth/register.
 */
export const registerStudent = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data;
};

/**
 * Authenticates a student via POST /api/auth/login and returns { token, user }.
 */
export const loginStudent = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

/**
 * Fetches the authenticated student's profile via GET /api/profile/me.
 */
export const getMyProfile = async () => {
  const response = await api.get('/profile/me');
  return response.data;
};

/**
 * Updates the authenticated student's profile via PUT /api/profile/me.
 */
export const updateMyProfile = async (profileData) => {
  const response = await api.put('/profile/me', profileData);
  return response.data;
};

/**
 * Fetches student developers with optional search, filters, sorting, and pagination.
 */
export const fetchDevelopers = async (params = {}, signal) => {
  const cleanParams = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleanParams[key] = String(value).trim();
    }
  }

  const response = await api.get('/developers', {
    params: cleanParams,
    signal,
  });
  return response.data;
};

export default api;
