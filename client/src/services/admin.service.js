import api from './api';

export const fetchAdminStats = async () => (await api.get('/admin/stats')).data;
export const fetchAdminUsers = async (params = {}) => (await api.get('/admin/users', { params })).data;
export const updateAdminUserStatus = async (id, payload) => (await api.patch(`/admin/users/${id}/status`, payload)).data;
export const fetchAdminCategories = async () => (await api.get('/admin/categories')).data;
export const createAdminCategory = async (payload) => (await api.post('/admin/categories', payload)).data;
export const toggleAdminCategory = async (id) => (await api.patch(`/admin/categories/${id}/toggle`)).data;
export const fetchAdminSkills = async () => (await api.get('/admin/skills')).data;
export const toggleAdminSkill = async (id) => (await api.patch(`/admin/skills/${id}/toggle`)).data;
export const fetchAdminExchanges = async () => (await api.get('/admin/exchanges')).data;
export const overrideAdminExchange = async (id, payload) => (await api.patch(`/exchanges/${id}/admin-override`, payload)).data;
export const fetchAdminReports = async () => (await api.get('/admin/reports')).data;
export const updateAdminReport = async (id, payload) => (await api.patch(`/admin/reports/${id}`, payload)).data;
export const fetchAdminCommerce = async () => (await api.get('/admin/commerce')).data;
export const toggleAdminService = async (id) => (await api.patch(`/admin/services/${id}/toggle`)).data;
export const updateAdminPayout = async (id, payload) => (await api.patch(`/admin/payouts/${id}`, payload)).data;
