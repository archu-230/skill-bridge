import api from './api';

export const submitReview = async (payload) => {
  const { data } = await api.post('/reviews', payload);
  return data;
};

export const fetchUserReviews = async (userId) => {
  const { data } = await api.get(`/reviews/user/${userId}`);
  return data;
};

export const fetchMyReviews = async () => {
  const { data } = await api.get('/reviews/my');
  return data;
};
