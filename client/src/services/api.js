import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'skillbridge-token';

// Central Axios instance configured to use Vite's /api proxy in development
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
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
export const getMyProfile = async (signal) => {
  const response = await api.get('/profile/me', { signal });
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
 * Fetches all teams via GET /api/teams with optional search and excludeOwn query params.
 * Supports fetchTeams(signal) for backwards compatibility as well as fetchTeams(params, signal).
 */
export const fetchTeams = async (paramsOrSignal, maybeSignal) => {
  const isAbortSignal =
    paramsOrSignal &&
    typeof paramsOrSignal === 'object' &&
    'aborted' in paramsOrSignal;
  const params = isAbortSignal ? undefined : paramsOrSignal;
  const signal = isAbortSignal ? paramsOrSignal : maybeSignal;

  const response = await api.get('/teams', { params, signal });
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

/**
 * Sends a join request to a team via POST /api/teams/:teamId/join-requests.
 */
export const sendTeamJoinRequest = async (teamId, message = '') => {
  const response = await api.post(`/teams/${teamId}/join-requests`, { message });
  return response.data;
};

/**
 * Fetches join requests sent by the logged-in student via GET /api/join-requests/my.
 */
export const fetchMySentRequests = async (signal) => {
  const response = await api.get('/join-requests/my', { signal });
  return response.data;
};

/**
 * Fetches pending incoming join requests for a team via GET /api/teams/:teamId/join-requests.
 */
export const fetchIncomingRequests = async (teamId, signal) => {
  const response = await api.get(`/teams/${teamId}/join-requests`, { signal });
  return response.data;
};

/**
 * Cancels a pending sent join request via DELETE /api/join-requests/:requestId.
 */
export const cancelJoinRequest = async (requestId) => {
  const response = await api.delete(`/join-requests/${requestId}`);
  return response.data;
};

/**
 * Accepts a pending incoming join request via PATCH /api/join-requests/:requestId/accept.
 */
export const acceptJoinRequest = async (requestId) => {
  const response = await api.patch(`/join-requests/${requestId}/accept`);
  return response.data;
};

/**
 * Rejects a pending incoming join request via PATCH /api/join-requests/:requestId/reject.
 */
export const rejectJoinRequest = async (requestId) => {
  const response = await api.patch(`/join-requests/${requestId}/reject`);
  return response.data;
};

/**
 * Fetches full team info and safe member profiles via GET /api/teams/:teamId/members.
 */
export const fetchTeamMembers = async (teamId, signal) => {
  const response = await api.get(`/teams/${teamId}/members`, { signal });
  return response.data;
};

/**
 * Removes a member from a team (leader only) via DELETE /api/teams/:teamId/members/:userId.
 */
export const removeTeamMember = async (teamId, userId) => {
  const response = await api.delete(`/teams/${teamId}/members/${userId}`);
  return response.data;
};

/**
 * Leaves a team as an ordinary member via DELETE /api/teams/:teamId/leave.
 */
export const leaveTeam = async (teamId) => {
  const response = await api.delete(`/teams/${teamId}/leave`);
  return response.data;
};

/**
 * Updates team name, description, or maxMembers (leader only) via PUT /api/teams/:teamId.
 */
export const updateTeamInfo = async (teamId, payload) => {
  const response = await api.put(`/teams/${teamId}`, payload);
  return response.data;
};

/**
 * Sends a team-to-team collaboration request via POST /api/collaborations.
 */
export const sendCollaborationRequest = async (payload) => {
  const response = await api.post('/collaborations', payload);
  return response.data;
};

/**
 * Fetches sent collaboration requests via GET /api/collaborations/sent.
 */
export const fetchSentCollaborations = async (signal, teamId) => {
  const response = await api.get('/collaborations/sent', {
    params: teamId ? { teamId } : undefined,
    signal,
  });
  return response.data;
};

/**
 * Fetches received collaboration requests via GET /api/collaborations/received.
 */
export const fetchReceivedCollaborations = async (signal, teamId) => {
  const response = await api.get('/collaborations/received', {
    params: teamId ? { teamId } : undefined,
    signal,
  });
  return response.data;
};

/**
 * Accepts a pending collaboration request via PATCH /api/collaborations/:requestId/accept.
 */
export const acceptCollaborationRequest = async (requestId) => {
  const response = await api.patch(`/collaborations/${requestId}/accept`);
  return response.data;
};

/**
 * Rejects a pending collaboration request via PATCH /api/collaborations/:requestId/reject.
 */
export const rejectCollaborationRequest = async (requestId) => {
  const response = await api.patch(`/collaborations/${requestId}/reject`);
  return response.data;
};

/**
 * Cancels a pending sent collaboration request via DELETE /api/collaborations/:requestId.
 */
export const cancelCollaborationRequest = async (requestId) => {
  const response = await api.delete(`/collaborations/${requestId}`);
  return response.data;
};

export default api;
