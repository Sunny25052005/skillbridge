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

/**
 * Fetches all projects via GET /api/projects.
 */
export const fetchProjects = async (signal) => {
  const response = await api.get('/projects', { signal });
  return response.data;
};

/**
 * Fetches projects created by the logged-in student via GET /api/projects/my.
 */
export const fetchMyProjects = async (signal) => {
  const response = await api.get('/projects/my', { signal });
  return response.data;
};

/**
 * Fetches single project details via GET /api/projects/:id.
 */
export const fetchProjectById = async (projectId, signal) => {
  const response = await api.get(`/projects/${projectId}`, { signal });
  return response.data;
};

/**
 * Creates a new project via POST /api/projects.
 */
export const createProject = async (projectData) => {
  const response = await api.post('/projects', projectData);
  return response.data;
};

/**
 * Updates an owned project via PUT /api/projects/:id.
 */
export const updateProject = async (projectId, projectData) => {
  const response = await api.put(`/projects/${projectId}`, projectData);
  return response.data;
};

/**
 * Deletes an owned project via DELETE /api/projects/:id.
 */
export const deleteProject = async (projectId) => {
  const response = await api.delete(`/projects/${projectId}`);
  return response.data;
};

/**
 * Fetches all teams via GET /api/teams.
 */
export const fetchTeams = async (signal) => {
  const response = await api.get('/teams', { signal });
  return response.data;
};

/**
 * Fetches teams where the logged-in student is leader or member via GET /api/teams/my.
 */
export const fetchMyTeams = async (signal) => {
  const response = await api.get('/teams/my', { signal });
  return response.data;
};

/**
 * Creates a collaboration team via POST /api/teams.
 */
export const createTeam = async (teamData) => {
  const response = await api.post('/teams', teamData);
  return response.data;
};

export default api;
