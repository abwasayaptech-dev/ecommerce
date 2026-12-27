const cloudinary = require('cloudinary').v2;

/**
 * Configure Cloudinary SDK using credentials from environment variables.
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Extract the Cloudinary public_id (including folder prefix) from a secure URL.
 * Used as a fallback for legacy records saved before imagePublicId was stored.
 * @param {string} url - Full Cloudinary URL
 * @returns {string} public_id or empty string
 */
const extractPublicIdFromUrl = (url) => {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com/')) {
    return '';
  }

  const uploadMarker = '/upload/';
  const uploadIdx = url.indexOf(uploadMarker);
  if (uploadIdx === -1) return '';

  let path = url.slice(uploadIdx + uploadMarker.length).split(/[?#]/)[0];
  path = decodeURIComponent(path);

  // Strip optional transformation segments and version prefix (e.g. v1700000000/)
  const versionMatch = path.match(/(?:^|\/)v\d+\/(.+)$/);
  if (versionMatch) {
    path = versionMatch[1];
  }

  // Remove file extension (e.g. .jpg, .png, .webp, .mp4)
  return path.replace(/\.[^/.]+$/, '').replace(/^\/+/, '');
};

/**
 * Delete a media asset (image or video) from Cloudinary by its publicId.
 * @param {string} publicId - Cloudinary public_id (including folder prefix)
 * @param {'image'|'video'} resourceType - Asset type in Cloudinary
 */
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
  } catch (error) {
    console.error(`Cloudinary delete error (${publicId}):`, error.message);
    return null;
  }
};

module.exports = { cloudinary, deleteFromCloudinary, extractPublicIdFromUrl };
