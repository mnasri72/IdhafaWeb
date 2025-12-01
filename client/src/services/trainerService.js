import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true
});

// Visibility Settings
export const getVisibilitySettings = () => api.get('/trainers/settings/visibility').then(r => r.data);
export const updateVisibilitySettings = (payload) => api.put('/trainers/settings/visibility', payload).then(r => r.data);

// Privacy Settings
export const getPrivacySettings = () => api.get('/trainers/settings/privacy').then(r => r.data);
export const updatePrivacySettings = (payload) => api.put('/trainers/settings/privacy', payload).then(r => r.data);

// Profile Information
export const getTrainerProfile = () => api.get('/trainers-profile/profile').then(r => r.data);
export const updateTrainerProfile = (payload) => api.put('/trainers-profile/profile', payload).then(r => r.data);

// Profile Photo
export const updateTrainerPhoto = (photo) => api.put('/trainers-profile/profile/photo', { photo }).then(r => r.data);

// Extended Profile Fields
export const updateProfileInfo = (payload) => api.put('/trainers-profile/profile/info', payload).then(r => r.data);

// Invitations
export const getInvitationsReceived = () => api.get('/trainers/invitations/received').then(r => r.data);
export const respondInvitation = (id, status) => api.put(`/trainers/invitations/${id}/respond`, { status }).then(r => r.data);
export const getInvitationsSent = () => api.get('/trainers/invitations/sent').then(r => r.data);

// Profile Views
export const getProfileViews = () => api.get('/trainers-profile/profile/views').then(r => r.data);

// Domain Suggestions
export const submitDomainSuggestion = (domains) => api.post('/trainers/domain-suggestions', { domains }).then(r => r.data);
export const getDomainSuggestions = () => api.get('/trainers/domain-suggestions').then(r => r.data);

export default {
  getVisibilitySettings,
  updateVisibilitySettings,
  getPrivacySettings,
  updatePrivacySettings,
  getTrainerProfile,
  updateTrainerProfile,
  updateTrainerPhoto,
  updateProfileInfo,
  getInvitationsSent,
  getInvitationsReceived,
  respondInvitation,
  getProfileViews,
  submitDomainSuggestion,
  getDomainSuggestions
};
