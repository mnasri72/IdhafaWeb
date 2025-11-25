import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true
});

export const getVisibilitySettings = () => api.get('/trainers/settings/visibility').then(r => r.data);
export const updateVisibilitySettings = (payload) => api.put('/trainers/settings/visibility', payload).then(r => r.data);

export const getInvitationsReceived = () => api.get('/trainers/invitations/received').then(r => r.data);
export const respondInvitation = (id, status) => api.put(`/trainers/invitations/${id}/respond`, { status }).then(r => r.data);

export const getProfileViews = () => api.get('/trainers/profile/views').then(r => r.data);

export default {
  getVisibilitySettings,
  updateVisibilitySettings,
  getInvitationsReceived,
  respondInvitation,
  getProfileViews
};
