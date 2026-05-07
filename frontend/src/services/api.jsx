import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('team');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
};

// Contest API
export const contestAPI = {
  getActive: () => api.get('/api/contest/active'),
  getProgress: () => api.get('/api/contest/progress'),
  getLeaderboard: () => api.get('/api/contest/leaderboard'),
};

// Problems API
export const problemsAPI = {
  getByLevel: (level) => api.get(`/api/problems/level/${level}`),
  getAll: () => api.get('/api/problems'),
};

// Submissions API
export const submissionsAPI = {
  submit: (data) => api.post('/api/submissions', data),
  getHistory: () => api.get('/api/submissions'),
};

// Admin API
export const adminAPI = {
  getPendingTeams: () => api.get('/api/admin/pending-teams'),
  approveTeam: (id) => api.post(`/api/admin/approve/${id}`),
  rejectTeam: (id) => api.post(`/api/admin/reject/${id}`),
  getContests: () => api.get('/api/admin/contests'),
  createContest: (data) => api.post('/api/admin/contests', data),
  activateContest: (id) => api.post(`/api/admin/contests/${id}/activate`),
  addProblem: (data) => api.post('/api/admin/problems', data),
  getProblems: () => api.get('/api/admin/problems'),
  deleteProblem: (id) => api.delete(`/api/admin/problems/${id}`),
};

export default api;
