import api from './api';

export const fetchMyProfile = async () => {
  const { data } = await api.get('/users/me');
  return data;
};

export const fetchUserProfile = async (userId) => {
  const { data } = await api.get(`/users/${userId}`);
  return data;
};

export const updateMyProfile = async (payload) => {
  const { data } = await api.patch('/users/me', payload);
  return data;
};

export const updateMySkills = async (payload) => {
  const { data } = await api.put('/users/me/skills', payload);
  return data;
};

export const uploadMyAvatar = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const { data } = await api.post('/users/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const uploadMyCertificate = async ({ title, issuer, file }) => {
  const formData = new FormData();
  formData.append('title', title);
  if (issuer) formData.append('issuer', issuer);
  formData.append('certificate', file);
  const { data } = await api.post('/users/me/certificates', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const deleteMyCertificate = async (certificateId) => {
  const { data } = await api.delete(`/users/me/certificates/${certificateId}`);
  return data;
};
