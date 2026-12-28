import api from './api';

export const fetchCategories = async () => {
  const { data } = await api.get('/categories');
  return data;
};

export const fetchSkills = async (params = {}) => {
  const { data } = await api.get('/skills', { params });
  return data;
};

export const createCustomSkill = async (payload) => {
  const { data } = await api.post('/skills', payload);
  return data;
};
