import api from './api';

export const getAdminBlacklist = async () => {
  const { data } = await api.get('/admin/blacklist');
  return data;
};

export const addAdminBlacklist = async (payload) => {
  const { data } = await api.post('/admin/blacklist', payload);
  return data;
};

export const removeAdminBlacklist = async (id) => {
  const { data } = await api.delete(`/admin/blacklist/${id}`);
  return data;
};
