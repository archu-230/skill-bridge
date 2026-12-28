import api from './api';

export const fetchConversations = async () => {
  const { data } = await api.get('/chat/conversations');
  return data;
};

export const openConversationForExchange = async (exchangeId) => {
  const { data } = await api.post(`/chat/conversations/for-exchange/${exchangeId}`);
  return data;
};

export const fetchMessages = async (conversationId, params = {}) => {
  const { data } = await api.get(`/chat/conversations/${conversationId}/messages`, { params });
  return data;
};

export const sendTextMessage = async (conversationId, text) => {
  const { data } = await api.post(`/chat/conversations/${conversationId}/messages`, { text });
  return data;
};

export const sendImageMessage = async (conversationId, file, caption = '') => {
  const fd = new FormData();
  fd.append('image', file);
  if (caption) fd.append('caption', caption);
  const { data } = await api.post(`/chat/conversations/${conversationId}/messages/image`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const sendVoiceMessage = async (conversationId, blob, durationSeconds = 0) => {
  const fd = new FormData();
  fd.append('audio', blob, `voice-${Date.now()}.webm`);
  fd.append('durationSeconds', String(Math.round(durationSeconds)));
  const { data } = await api.post(`/chat/conversations/${conversationId}/messages/voice`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};
