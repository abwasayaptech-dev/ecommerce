import api from './api';

/**
 * Upload images and/or a video to Cloudinary via /api/admin/upload
 * @param {{ images?: File[], video?: File | null }} files
 * @returns {Promise<{ images: Array<{url: string, publicId: string}>, video: {url: string, publicId: string} | null }>}
 */
export const uploadMedia = async ({ images = [], video = null }) => {
  const formData = new FormData();

  images.forEach((file) => {
    formData.append('images', file);
  });

  if (video) {
    formData.append('video', video);
  }

  const { data } = await api.post('/admin/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data;
};

export const deleteMedia = async (publicId, resourceType = 'image') => {
  const { data } = await api.delete('/admin/upload', {
    data: { publicId, resourceType },
  });
  return data;
};
