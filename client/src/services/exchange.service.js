import api from './api';

export const createExchangeRequest = async (payload) => {
  const { data } = await api.post('/exchanges', payload);
  return data;
};

export const fetchExchanges = async (params = {}) => {
  const { data } = await api.get('/exchanges', { params });
  return data;
};

export const fetchExchangeWithUser = async (otherUserId) => {
  const { data } = await api.get(`/exchanges/with/${otherUserId}`);
  return data;
};

export const acceptExchangeRequest = async (exchangeId) => {
  const { data } = await api.patch(`/exchanges/${exchangeId}/accept`);
  return data;
};

export const rejectExchangeRequest = async (exchangeId, reason = '') => {
  const { data } = await api.patch(`/exchanges/${exchangeId}/reject`, { reason });
  return data;
};
