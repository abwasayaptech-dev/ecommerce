import api from './api';

export const getPublicCategories = async () => {
  const { data } = await api.get('/categories');
  return data;
};

export const getPublicProducts = async (params = {}) => {
  const { data } = await api.get('/products', { params });
  return data;
};

export const getPublicProductById = async (id) => {
  const { data } = await api.get(`/products/${id}`);
  return data;
};

export const getPublicSettings = async () => {
  const { data } = await api.get('/settings');
  return data;
};

export const getPublicHeroSlides = async () => {
  const { data } = await api.get('/hero-slides');
  return data;
};

export const createPublicOrder = async (payload) => {
  const { data } = await api.post('/orders', payload);
  return data;
};

export const trackPublicOrders = async (query) => {
  const { data } = await api.get('/orders/track', { params: { query } });
  return data;
};
