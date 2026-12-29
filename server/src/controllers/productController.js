const Product = require('../models/Product');
const Category = require('../models/Category');
const {
  deleteFromCloudinary,
  extractPublicIdFromUrl,
} = require('../config/cloudinary');

/**
 * @desc    Get active products (Public)
 * @route   GET /api/products
 * @access  Public
 */
const getPublicProducts = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.category) {
      const catParam = String(req.query.category).trim();
      if (/^[a-fA-F0-9]{24}$/.test(catParam)) {
        filter.category = catParam;
      } else {
        const matchedCat = await Category.findOne({ slug: catParam.toLowerCase() }).select('_id');
        if (!matchedCat) {
          return res.json([]);
        }
        filter.category = matchedCat._id;
      }
    }
    if (req.query.featured === 'true') filter.isFeatured = true;
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: 'i' };
    }

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single active product by ID (Public)
 * @route   GET /api/products/:id
 * @access  Public
 */
const getPublicProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate(
      'category',
      'name slug'
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all products (Admin)
 * @route   GET /api/admin/products
 * @access  Private/Admin
 */
const getAllProducts = async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a product
 * @route   POST /api/admin/products
 * @access  Private/Admin
 */
const createProduct = async (req, res, next) => {
  try {
    const categoryExists = await Category.findById(req.body.category);
    if (!categoryExists) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const product = await Product.create(req.body);
    const populated = await product.populate('category', 'name slug');
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a product
 * @route   PUT /api/admin/products/:id
 * @access  Private/Admin
 */
const updateProduct = async (req, res, next) => {
  try {
    if (req.body.category) {
      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return res.status(404).json({ message: 'Category not found' });
      }
    }

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product and remove its media from Cloudinary
 * @route   DELETE /api/admin/products/:id
 * @access  Private/Admin
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Delete all product images from Cloudinary
    if (Array.isArray(product.images) && product.images.length > 0) {
      await Promise.all(
        product.images.map((img) => {
          const publicId = img.publicId || extractPublicIdFromUrl(img.url);
          return deleteFromCloudinary(publicId, 'image');
        })
      );
    }

    // Delete product video from Cloudinary if present
    if (product.video && (product.video.publicId || product.video.url)) {
      const videoPublicId =
        product.video.publicId || extractPublicIdFromUrl(product.video.url);
      await deleteFromCloudinary(videoPublicId, 'video');
    }

    // Delete size chart image from Cloudinary if present
    if (
      product.sizeChart &&
      product.sizeChart.type === 'image' &&
      product.sizeChart.content
    ) {
      const sizeChartPublicId = extractPublicIdFromUrl(product.sizeChart.content);
      if (sizeChartPublicId) {
        await deleteFromCloudinary(sizeChartPublicId, 'image');
      }
    }

    await product.deleteOne();
    res.json({ message: 'Product and associated media deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicProducts,
  getPublicProductById,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
