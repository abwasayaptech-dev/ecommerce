import api from './api';

export const getAdminSettings = async () => {
  const { data } = await api.get('/admin/settings');
  return data;
};

export const updateAdminSettings = async (payload) => {
  const { data } = await api.patch('/admin/settings', payload);
  return data;
};
