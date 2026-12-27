import api from './api';

export const getAdminHeroSlides = async () => {
  const { data } = await api.get('/admin/hero-slides');
  return data;
};

export const createHeroSlide = async (payload) => {
  const { data } = await api.post('/admin/hero-slides', payload);
  return data;
};

export const updateHeroSlide = async (slideId, payload) => {
  const { data } = await api.put(`/admin/hero-slides/${slideId}`, payload);
  return data;
};

export const deleteHeroSlide = async (slideId) => {
  const { data } = await api.delete(`/admin/hero-slides/${slideId}`);
  return data;
};

export const reorderHeroSlides = async (slideIds) => {
  const { data } = await api.patch('/admin/hero-slides/reorder', { slideIds });
  return data;
};
