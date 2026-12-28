import api from './api';

export const registerRequest = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginRequest = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const adminLoginRequest = async (payload) => {
  const { data } = await api.post('/auth/admin/login', payload);
  return data;
};

export const logoutRequest = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};

export const fetchMeRequest = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const verifyEmailRequest = async (token) => {
  const { data } = await api.post('/auth/verify-email', { token });
  return data;
};

export const resendVerificationRequest = async (email) => {
  const { data } = await api.post('/auth/resend-verification', email ? { email } : {});
  return data;
};

export const forgotPasswordRequest = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetPasswordRequest = async (payload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

export const firebaseGoogleLoginRequest = async (payload) => {
  const { data } = await api.post('/auth/firebase/google', payload);
  return data;
};

export const firebasePhoneLoginRequest = async (payload) => {
  const { data } = await api.post('/auth/firebase/phone', payload);
  return data;
};
