import api from './api';

export const getAdminOrders = async (status = '') => {
  const params = status ? { status } : {};
  const { data } = await api.get('/admin/orders', { params });
  return data;
};

export const updateAdminOrder = async (id, payload) => {
  const { data } = await api.patch(`/admin/orders/${id}`, payload);
  return data;
};
