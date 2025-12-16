import api from './api';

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
export const getInvitationsReceived = async () => {
  try {
    console.log('[TrainerService] 🚀 Calling API: GET /api/trainers/invitations/received');
    const response = await api.get('/trainers/invitations/received');
    console.log('[TrainerService] ✅ API Response received:', response);
    console.log('[TrainerService] 📊 Status:', response.status);
    console.log('[TrainerService] 📦 Data:', response.data);
    return response.data;
  } catch (error) {
    console.error('[TrainerService] ❌ API Call FAILED');
    console.error('[TrainerService] Error:', error);
    console.error('[TrainerService] Response:', error.response);
    console.error('[TrainerService] Status:', error.response?.status);
    console.error('[TrainerService] Data:', error.response?.data);
    throw error;
  }
};
export const respondInvitation = (id, status, message) => api.put(`/trainers/invitations/${id}/respond`, { status, message }).then(r => r.data);
export const getInvitationsSent = () => api.get('/trainers/invitations/sent').then(r => r.data);

// Profile Views
export const getProfileViews = () => api.get('/trainers/profile/views').then(r => r.data);
export const getProfileViewCompanies = () => api.get('/trainers/profile/views/companies').then(r => r.data);

// CV Downloads
export const recordCVDownload = (trainerId, cvType) => {
    console.log(`[trainerService] Recording CV download for trainer ${trainerId}, type: ${cvType}`);
    // New endpoint: /history/trainers/download
    return api.post(`/trainers/${trainerId}/cv-download`, { cv_type: cvType }).then(r => {
        console.log('[trainerService] Download recorded success:', r.data);
        return r.data;
    });
};
export const getCVDownloads = (trainerId) => api.get(`/trainers/${trainerId}/cv-downloads`).then(r => r.data);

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
  getProfileViewCompanies,
  submitDomainSuggestion,
  getDomainSuggestions
};
