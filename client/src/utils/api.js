import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
};

// Targets API
export const targetsAPI = {
  getAll: () => api.get('/targets'),
  create: (target) => api.post('/targets', target),
  update: (id, target) => api.put(`/targets/${id}`, target),
  delete: (id) => api.delete(`/targets/${id}`),
};

// Programs API
export const programsAPI = {
  getAll: () => api.get('/programs'),
  create: (program) => api.post('/programs', program),
  delete: (id) => api.delete(`/programs/${id}`),
};

// Procedures API
export const proceduresAPI = {
  getAll: () => api.get('/procedures'),
  create: (procedure) => api.post('/procedures', procedure),
  delete: (id) => api.delete(`/procedures/${id}`),
};

// Years API
export const yearsAPI = {
  getAll: () => api.get('/years'),
  create: (year) => api.post('/years', year),
  delete: (id) => api.delete(`/years/${id}`),
};

// Import API
export const importAPI = {
  downloadTemplate: () => api.get('/import/template', { responseType: 'blob' }),
  validateFile: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/import/validate', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  executeImport: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/import/execute', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

// Audit API
export const auditAPI = {
  getLog: (params = {}) => api.get('/audit', { params }),
};

export default api;
