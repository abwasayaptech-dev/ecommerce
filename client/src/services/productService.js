import api from './api';

export const getAdminProducts = async () => {
  const { data } = await api.get('/admin/products');
  return data;
};

export const createProduct = async (payload) => {
  const { data } = await api.post('/admin/products', payload);
  return data;
};

export const updateProduct = async (id, payload) => {
  const { data } = await api.put(`/admin/products/${id}`, payload);
  return data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/admin/products/${id}`);
  return data;
};
