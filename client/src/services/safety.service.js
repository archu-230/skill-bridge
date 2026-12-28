import api from './api';

export const fetchBlockedUsers = async () => {
  const { data } = await api.get('/safety/blocked');
  return data;
};

export const blockUser = async (userId) => {
  const { data } = await api.post(`/safety/block/${userId}`);
  return data;
};

export const unblockUser = async (userId) => {
  const { data } = await api.delete(`/safety/block/${userId}`);
  return data;
};

export const reportUser = async (payload) => {
  const { data } = await api.post('/safety/reports', payload);
  return data;
};
