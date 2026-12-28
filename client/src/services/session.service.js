import api from './api';

export const fetchUpcomingSessions = async () => {
  const { data } = await api.get('/sessions');
  return data;
};

export const scheduleSession = async (payload) => {
  const { data } = await api.post('/sessions', payload);
  return data;
};

export const updateSession = async (sessionId, payload) => {
  const { data } = await api.patch(`/sessions/${sessionId}`, payload);
  return data;
};

export const sendSessionReminder = async (sessionId) => {
  const { data } = await api.post(`/sessions/${sessionId}/remind`);
  return data;
};
