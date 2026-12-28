import api from './api';

export const fetchMatches = async () => {
  const { data } = await api.get('/discovery/matches');
  return data;
};

export const searchUsers = async (params = {}) => {
  const { data } = await api.get('/discovery/search', { params });
  return data;
};
