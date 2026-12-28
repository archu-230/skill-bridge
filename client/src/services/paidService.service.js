import api from './api';

export const fetchPaidServices = async (params = {}) => {
  const { data } = await api.get('/services', { params });
  return data;
};

export const fetchPaidServiceById = async (id) => {
  const { data } = await api.get(`/services/${id}`);
  return data;
};

export const createPaidService = async (payload) => {
  const { data } = await api.post('/services', payload);
  return data;
};

export const updatePaidService = async (id, payload) => {
  const { data } = await api.patch(`/services/${id}`, payload);
  return data;
};

export const createBooking = async (payload) => {
  const { data } = await api.post('/bookings', payload);
  return data;
};

export const fetchBookings = async (params = {}) => {
  const { data } = await api.get('/bookings', { params });
  return data;
};

export const respondToBooking = async (bookingId, payload) => {
  const { data } = await api.patch(`/bookings/${bookingId}/respond`, payload);
  return data;
};

export const createPaymentOrder = async (bookingId) => {
  const { data } = await api.post('/payments/create-order', { bookingId });
  return data;
};

export const verifyRazorpayPayment = async (payload) => {
  const { data } = await api.post('/payments/verify', payload);
  return data;
};

export const recordPaymentFailure = async (payload) => {
  const { data } = await api.post('/payments/failure', payload);
  return data;
};

export const fetchMyPaymentHistory = async () => {
  const { data } = await api.get('/payments/my');
  return data;
};
