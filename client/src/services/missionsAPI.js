import axios from 'axios';

import { BASE_URL } from './api';
const API_URL = `${BASE_URL}/api/missions`;

export const missionsAPI = {
  // Get all missions (for trainers)
  getAll: async (params = {}) => {
    return axios.get(API_URL, { params });
  },

  // Get single mission details
  getById: async (id) => {
    return axios.get(`${API_URL}/${id}`);
  },

  // Create a new mission (for companies)
  create: async (missionData) => {
    return axios.post(API_URL, missionData);
  },

  // Update a mission
  update: async (id, missionData) => {
    return axios.put(`${API_URL}/${id}`, missionData);
  },

  // Delete a mission
  delete: async (id) => {
    return axios.delete(`${API_URL}/${id}`);
  },

  // Get company's own missions
  getMyMissions: async () => {
    return axios.get(`${API_URL}/company/my-missions`);
  }
};

export default missionsAPI;
