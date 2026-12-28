import api from './api';

export const fetchMyRewards = async () => {
  const { data } = await api.get('/rewards/me');
  return data;
};

export const recordTeachingActivity = async (payload) => {
  const { data } = await api.post('/rewards/teaching-activity', payload);
  return data;
};
