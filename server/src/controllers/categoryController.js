const Category = require('../models/Category');
const {
  deleteFromCloudinary,
  extractPublicIdFromUrl,
} = require('../config/cloudinary');

/**
 * @desc    Get active categories (Public)
 * @route   GET /api/categories
 * @access  Public
 */
const getPublicCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, createdAt: -1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all categories (Admin)
 * @route   GET /api/admin/categories
 * @access  Private/Admin
 */
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ order: 1, createdAt: -1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a category
 * @route   POST /api/admin/categories
 * @access  Private/Admin
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, image, imagePublicId, isActive, order } = req.body;
    const normalizedImage = image || '';
    const resolvedPublicId =
      normalizedImage
        ? imagePublicId || extractPublicIdFromUrl(normalizedImage)
        : '';

    const category = await Category.create({
      name,
      image: normalizedImage,
      imagePublicId: resolvedPublicId,
      isActive,
      order,
    });
    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a category (cleans up old Cloudinary image when replaced or removed)
 * @route   PUT /api/admin/categories/:id
 * @access  Private/Admin
 */
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const { name, image, imagePublicId, isActive, order } = req.body;

    if (image !== undefined) {
      const normalizedImage = image === null ? '' : image;
      const oldImage = category.image || '';
      const oldPublicId = category.imagePublicId || extractPublicIdFromUrl(oldImage);

      let nextPublicId = '';
      if (normalizedImage) {
        if (imagePublicId !== undefined) {
          nextPublicId = imagePublicId || extractPublicIdFromUrl(normalizedImage);
        } else if (normalizedImage !== oldImage) {
          nextPublicId = extractPublicIdFromUrl(normalizedImage);
        } else {
          nextPublicId = oldPublicId;
        }
      }

      const imageRemoved = !normalizedImage && Boolean(oldPublicId);
      const imageReplaced =
        Boolean(normalizedImage) &&
        (normalizedImage !== oldImage ||
          (Boolean(nextPublicId) && nextPublicId !== oldPublicId));

      if ((imageRemoved || imageReplaced) && oldPublicId && oldPublicId !== nextPublicId) {
        await deleteFromCloudinary(oldPublicId, 'image');
      }

      category.image = normalizedImage;
      category.imagePublicId = nextPublicId;
    } else if (imagePublicId !== undefined && imagePublicId !== category.imagePublicId) {
      const oldPublicId =
        category.imagePublicId || extractPublicIdFromUrl(category.image);
      const nextPublicId = imagePublicId === null ? '' : imagePublicId;
      if (oldPublicId && oldPublicId !== nextPublicId) {
        await deleteFromCloudinary(oldPublicId, 'image');
      }
      category.imagePublicId = nextPublicId;
    }

    if (name !== undefined) category.name = name;
    if (isActive !== undefined) category.isActive = isActive;
    if (order !== undefined) category.order = order;

    const updated = await category.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a category and its image from Cloudinary
 * @route   DELETE /api/admin/categories/:id
 * @access  Private/Admin
 */
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const oldPublicId =
      category.imagePublicId || extractPublicIdFromUrl(category.image);
    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId, 'image');
    }

    await category.deleteOne();
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
