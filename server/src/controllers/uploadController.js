const { deleteFromCloudinary } = require('../config/cloudinary');

/**
 * @desc    Upload product images and/or video to Cloudinary
 * @route   POST /api/admin/upload
 * @access  Private/Admin
 */
const uploadMedia = async (req, res, next) => {
  try {
    const files = req.files || {};
    const imageFiles = files.images || [];
    const videoFiles = files.video || [];

    if (imageFiles.length === 0 && videoFiles.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const images = imageFiles.map((file) => ({
      url: file.path,
      publicId: file.filename,
    }));

    const video =
      videoFiles.length > 0
        ? {
            url: videoFiles[0].path,
            publicId: videoFiles[0].filename,
          }
        : null;

    res.status(201).json({
      message: 'Media uploaded successfully',
      images,
      video,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a single media asset from Cloudinary
 * @route   DELETE /api/admin/upload
 * @access  Private/Admin
 */
const deleteMedia = async (req, res, next) => {
  try {
    const { publicId, resourceType = 'image' } = req.body;
    if (!publicId) {
      return res.status(400).json({ message: 'publicId is required' });
    }

    const result = await deleteFromCloudinary(publicId, resourceType);
    res.json({ message: 'Media deleted', result });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadMedia, deleteMedia };
