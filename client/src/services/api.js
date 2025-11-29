import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Trainings API
export const trainingsAPI = {
  getAll: (params) => api.get('/trainings', { params }),
  getById: (id) => api.get(`/trainings/${id}`),
  getCategories: () => api.get('/trainings/categories/all'),
  create: (data) => api.post('/trainings', data),
  update: (id, data) => api.put(`/trainings/${id}`, data),
  delete: (id) => api.delete(`/trainings/${id}`),
  addReview: (id, rating, comment) => api.post(`/trainings/${id}/review`, { rating, comment })
};

// Tenders API
export const tendersAPI = {
  getAll: (params) => api.get('/tenders', { params }),
  getById: (id) => api.get(`/tenders/${id}`),
  getCategories: () => api.get('/tenders/categories/all'),
  create: (data) => api.post('/tenders', data),
  update: (id, data) => api.put(`/tenders/${id}`, data),
  delete: (id) => api.delete(`/tenders/${id}`)
};

// Trainers API
export const trainersAPI = {
  getAll: (params) => api.get('/trainers', { params }),
  getById: (id) => api.get(`/trainers/${id}`),
  invite: (id, message) => api.post(`/trainers/${id}/invite`, { message }),
  getInvitations: () => api.get('/trainers/invitations/received'),
  respondToInvitation: (id, status) => api.put(`/trainers/invitations/${id}/respond`, { status }),
  addReview: (id, rating, comment) => api.post(`/trainers/${id}/review`, { rating, comment })
};

// Admin API
export const adminAPI = {
  listUsers: (params) => api.get('/admin/users', { params }),
  approveUser: (id) => api.put(`/admin/users/${id}/approve`),
  rejectUser: (id) => api.put(`/admin/users/${id}/reject`),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data), // e.g. { role: 'trainer' }
  deleteUser: (id) => api.delete(`/admin/users/${id}`)
};

// Admin orders API
adminAPI.listOrders = (params) => api.get('/admin/orders', { params });
adminAPI.activateOrder = (id) => api.put(`/admin/orders/${id}/activate`);
adminAPI.updateTrainerPermissions = (id, permissions) => api.put(`/admin/trainers/${id}/permissions`, permissions);

// Abonnement API (after api is initialized)
export const abonnementAPI = {
  finalizeOffline: () => api.post('/companies/abonnement/finaliser')
};
abonnementAPI.getInfo = () => api.get('/companies/abonnement/info');

export default api;