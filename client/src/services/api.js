import axios from 'axios';

export const BASE_URL = import.meta.env.VITE_API_URL || window.location.origin;
const API_URL = BASE_URL.includes('/api') ? BASE_URL : `${BASE_URL}/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Auth API
export const authAPI = {
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  verifyResetCode: (email, code) => api.post('/auth/verify-reset-code', { email, code }),
  resetPassword: (email, token, newPassword) => api.post('/auth/reset-password', { email, token, newPassword }),
  sendVerificationCode: (email) => api.post('/auth/send-verification-code', { email }),
  verifyCode: (email, code) => api.post('/auth/verify-code', { email, code })
};

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    // console.log('[API] Attaching token to request:', config.url);
  } else {
    console.warn('[API] No token found in localStorage for request:', config.url);
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't redirect if it's a login or register attempt
      const isAuthPath = error.config.url.includes('/auth/login') || error.config.url.includes('/auth/register');

      localStorage.removeItem('token');

      if (!isAuthPath) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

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
  getPublic: (params) => api.get('/tenders/public/list', { params }),
  getById: (id) => api.get(`/tenders/${id}`),
  getCategories: () => api.get('/tenders/categories/all'),
  create: (data, files) => {
    const formData = new FormData();
    formData.append('title', data.title || '');
    formData.append('description', data.description || '');
    formData.append('category_id', data.category_id || '');
    formData.append('location', data.location || '');
    formData.append('deadline', data.deadline || '');
    if (data.company_id) formData.append('company_id', data.company_id);
    if (files && files.length > 0) {
      files.forEach(file => formData.append('attachments', file));
    }
    return api.post('/tenders', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  update: (id, data) => api.put(`/tenders/${id}`, data),
  delete: (id) => api.delete(`/tenders/${id}`)
};

// Trainers API
export const trainersAPI = {
  getCities: () => api.get('/trainers/cities'),
  getAll: (params) => api.get('/trainers', { params }),
  getById: (id) => api.get(`/trainers/${id}`),
  invite: (id, message) => api.post(`/trainers/${id}/invite`, { message }),
  getInvitations: () => api.get('/trainers/invitations/received'),
  getSentInvitations: (params) => api.get('/trainers/invitations/sent', { params }),
  respondToInvitation: (id, status) => api.put(`/trainers/invitations/${id}/respond`, { status }),
  addReview: (id, rating, comment) => api.post(`/trainers/${id}/review`, { rating, comment }),
  recordDownload: (trainerId, cvType) => api.post(`/trainers/${trainerId}/cv-download`, { cv_type: cvType }),
  toggleFeatured: (id) => api.put(`/trainers/${id}/toggle-featured`)
};

// Admin API
export const adminAPI = {
  listUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  approveUser: (id) => api.put(`/admin/users/${id}/approve`),
  rejectUser: (id) => api.put(`/admin/users/${id}/reject`),
  blockUser: (id) => api.put(`/admin/users/${id}/block`),
  unblockUser: (id) => api.put(`/admin/users/${id}/unblock`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  listOrders: (params) => api.get('/admin/orders', { params }),
  activateOrder: (id) => api.put(`/admin/orders/${id}/activate`),
  updateTrainerPermissions: (id, permissions) => api.put(`/admin/trainers/${id}/permissions`, permissions),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (key, value) => api.put('/admin/settings', { key, value }),

  // Quotations
  listQuotationRequests: (params) => api.get('/admin/quotation-requests', { params }),
  getQuotationStats: () => api.get('/admin/quotation-requests/stats'),
  updateQuotationStatus: (id, status) => api.put(`/admin/quotation-requests/${id}/status`, { status }),
  getAllMessages: (params) => api.get('/admin/messages', { params }),
  listPayments: (params) => api.get('/admin/payments', { params }),
  listCompanyMatricules: () => api.get('/admin/companies/matricules'),
  listStudents: (params) => api.get('/admin/students', { params }),

  // Formation Orders
  listFormationOrders: (params) => api.get('/admin/formation-orders', { params }),
  getFormationOrderStats: () => api.get('/admin/formation-orders/stats'),
  activateFormationOrder: (id) => api.put(`/admin/formation-orders/${id}/activate`),
  cancelFormationOrder: (id) => api.put(`/admin/formation-orders/${id}/cancel`),

  // Categories
  createTrainingCategory: (data) => api.post('/admin/categories/training', data),
  updateTrainingCategory: (id, data) => api.put(`/admin/categories/training/${id}`, data),
  deleteTrainingCategory: (id) => api.delete(`/admin/categories/training/${id}`),
  createTenderCategory: (data) => api.post('/admin/categories/tender', data),
  updateTenderCategory: (id, data) => api.put(`/admin/categories/tender/${id}`, data),
  deleteTenderCategory: (id) => api.delete(`/admin/categories/tender/${id}`),

  // Email & Notification Tracking
  getEmailLogs: (params) => api.get('/admin/email-logs', { params }),
  getNotificationLogs: (params) => api.get('/admin/notification-logs', { params }),
  getEmailSchedule: () => api.get('/admin/email-schedule')
};

// Formation Orders API (User-facing)
export const formationOrdersAPI = {
  create: (data) => api.post('/formation-orders', data),
  getMyOrders: (params) => api.get('/formation-orders/my-orders', { params })
};

// Collaboration API
export const collaborationAPI = {
  // Collaboration Requests
  sendRequest: (data) => api.post('/collaboration/requests', data),
  getReceivedRequests: () => api.get('/collaboration/requests/received'),
  getSentRequests: () => api.get('/collaboration/requests/sent'),
  updateRequestStatus: (id, status, visibility, message, createConversation) => api.patch(`/collaboration/requests/${id}/status`, { status, visibility, message, createConversation }),

  // Trainer Documents
  uploadDocument: (formData) => api.post('/collaboration/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getOwnDocuments: () => api.get('/collaboration/documents'),
  getTrainerDocuments: (trainerId) => api.get(`/collaboration/documents/trainer/${trainerId}`),
  deleteDocument: (id) => api.delete(`/collaboration/documents/${id}`),

  // Trainer Availability
  addAvailability: (data) => api.post('/collaboration/availability', data),
  getOwnAvailability: () => api.get('/collaboration/availability'),
  getTrainerAvailability: (trainerId) => api.get(`/collaboration/availability/trainer/${trainerId}`),
  deleteAvailability: (id) => api.delete(`/collaboration/availability/${id}`)
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/mark-all-read'),
  delete: (id) => api.delete(`/notifications/${id}`),
  checkProfile: () => api.post('/notifications/check-profile')
};

// Content API
export const contentAPI = {
  getLandingPage: () => api.get('/content/landing-page'),
  getStats: () => api.get('/content/stats'),
  getNewestTrainers: () => api.get('/content/newest-trainers'),
  updateSection: (key, data) => api.put(`/content/landing-page/${key}`, data),
  uploadImage: (image) => api.post('/content/upload-image', { image }),
  uploadVideo: (video) => api.post('/content/upload-video', { video }),
  getSocialLinks: () => api.get('/content/social-links'),
  updateSocialLinks: (links) => api.put('/content/social-links', { links })
};

// Hero Banners API
export const heroBannersAPI = {
  getActive: () => api.get('/content/hero-banners'),
  getAllAdmin: () => api.get('/content/hero-banners/all'),
  create: (data) => api.post('/content/hero-banners', data),
  update: (id, data) => api.put(`/content/hero-banners/${id}`, data),
  delete: (id) => api.delete(`/content/hero-banners/${id}`)
};

// Homepage Events API
export const eventsAPI = {
  getActive: () => api.get('/content/events'),
  getAllAdmin: () => api.get('/content/events/all'),
  create: (data) => api.post('/content/events', data),
  update: (id, data) => api.put(`/content/events/${id}`, data),
  delete: (id) => api.delete(`/content/events/${id}`)
};


// Credits API
export const creditsAPI = {
  getInfo: () => api.get('/companies/credits/info'),
  buy: (data) => api.post('/companies/credits/buy', data),
  getPlanInfo: () => api.get('/companies/credits/plan-info')
};

// Chat API
export const chatAPI = {
  // Initialize conversation: pass either trainerId or companyId based on who you are
  initConversation: (data) => api.post('/chat/conversations', data),
  getConversations: () => api.get('/chat/conversations'),
  getMessages: (id) => api.get(`/chat/conversations/${id}/messages`),
  sendMessage: (id, content) => api.post(`/chat/conversations/${id}/messages`, { content }),
  uploadFile: (formData) => api.post('/chat/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

// Opportunities API
export const opportunitiesAPI = {
  getAll: (params) => api.get('/opportunities', { params }),
  getById: (id) => api.get(`/opportunities/${id}`),
  create: (data) => api.post('/opportunities', data),
  unlock: (id) => api.post(`/opportunities/${id}/unlock`),
  update: (id, data) => api.put(`/opportunities/${id}`, data),
  delete: (id) => api.delete(`/opportunities/${id}`)
};

// Missions API
export const missionsAPI = {
  getAll: (params) => api.get('/missions', { params }),
  getById: (id) => api.get(`/missions/${id}`),
  create: (data) => api.post('/missions', data),
  update: (id, data) => api.put(`/missions/${id}`, data),
  delete: (id) => api.delete(`/missions/${id}`),
  getMyMissions: () => api.get('/missions/company/my-missions')
};

// Favorites API
export const favoritesAPI = {
  getTrainings: () => api.get('/favorites/trainings'),
  addTraining: (id) => api.post(`/favorites/trainings/${id}`),
  removeTraining: (id) => api.delete(`/favorites/trainings/${id}`),
  getTrainers: () => api.get('/favorites/trainers'),
  addTrainer: (id) => api.post(`/favorites/trainers/${id}`),
  removeTrainer: (id) => api.delete(`/favorites/trainers/${id}`)
};

export default api;
