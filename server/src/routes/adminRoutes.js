const express = require('express');
const { body, param } = require('express-validator');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { uploadMedia, deleteMedia } = require('../controllers/uploadController');
const {
  getSettings,
  updateSettings,
  getHeroSlides,
  addHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
} = require('../controllers/settingsController');
const { getAllOrders, updateOrderStatus } = require('../controllers/orderController');
const {
  getBlacklist,
  addToBlacklist,
  removeFromBlacklist,
} = require('../controllers/blacklistController');

const router = express.Router();

// Protect all /api/admin/* routes
router.use(protect, adminOnly);

// --- Categories ---
router.get('/categories', getAllCategories);
router.post(
  '/categories',
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('image').optional({ nullable: true }).isString(),
    body('imagePublicId').optional({ nullable: true }).isString(),
    body('isActive').optional().isBoolean(),
    body('order').optional().isNumeric(),
  ],
  validateRequest,
  createCategory
);
router.put(
  '/categories/:id',
  [
    param('id').isMongoId().withMessage('Invalid category ID'),
    body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty'),
    body('image').optional({ nullable: true }).isString(),
    body('imagePublicId').optional({ nullable: true }).isString(),
    body('isActive').optional().isBoolean(),
    body('order').optional().isNumeric(),
  ],
  validateRequest,
  updateCategory
);
router.delete(
  '/categories/:id',
  [param('id').isMongoId().withMessage('Invalid category ID')],
  validateRequest,
  deleteCategory
);

// --- Products ---
router.get('/products', getAllProducts);
router.post(
  '/products',
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
    body('salePrice')
      .optional({ nullable: true })
      .isFloat({ min: 0 })
      .withMessage('Sale price must be a positive number'),
    body('category').isMongoId().withMessage('Valid category ID is required'),
    body('sizes').optional().isArray(),
    body('colors').optional().isArray(),
    body('colors.*.name').optional().trim().notEmpty().withMessage('Color name is required'),
    body('colors.*.hex')
      .optional()
      .trim()
      .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
      .withMessage('Color hex must be a valid hex code (e.g. #ff69b4)'),
    body('images').optional().isArray(),
    body('isActive').optional().isBoolean(),
    body('isFeatured').optional().isBoolean(),
    body('tags').optional().isArray(),
  ],
  validateRequest,
  createProduct
);
router.put(
  '/products/:id',
  [
    param('id').isMongoId().withMessage('Invalid product ID'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
    body('salePrice')
      .optional({ nullable: true })
      .isFloat({ min: 0 })
      .withMessage('Sale price must be positive'),
    body('category').optional().isMongoId().withMessage('Invalid category ID'),
    body('colors').optional().isArray(),
    body('colors.*.name').optional().trim().notEmpty().withMessage('Color name is required'),
    body('colors.*.hex')
      .optional()
      .trim()
      .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
      .withMessage('Color hex must be a valid hex code (e.g. #ff69b4)'),
  ],
  validateRequest,
  updateProduct
);
router.delete(
  '/products/:id',
  [param('id').isMongoId().withMessage('Invalid product ID')],
  validateRequest,
  deleteProduct
);

// --- Cloudinary Media Upload ---
router.post(
  '/upload',
  upload.fields([
    { name: 'images', maxCount: 8 },
    { name: 'video', maxCount: 1 },
  ]),
  uploadMedia
);
router.delete(
  '/upload',
  [
    body('publicId').notEmpty().withMessage('publicId is required'),
    body('resourceType').optional().isIn(['image', 'video']),
  ],
  validateRequest,
  deleteMedia
);

// --- Settings ---
router.get('/settings', getSettings);
router.patch(
  '/settings',
  [
    body('deliveryCharges')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Delivery charges must be a non-negative number'),
  ],
  validateRequest,
  updateSettings
);

// --- Hero Slides ---
router.get('/hero-slides', getHeroSlides);
router.post(
  '/hero-slides',
  [
    body('image').trim().notEmpty().withMessage('Slide image is required'),
    body('publicId').optional().isString(),
    body('title').optional().isString(),
    body('subtitle').optional().isString(),
    body('buttonText').optional().isString(),
    body('buttonLink').optional().isString(),
    body('order').optional().isNumeric(),
    body('isActive').optional().isBoolean(),
  ],
  validateRequest,
  addHeroSlide
);
router.patch(
  '/hero-slides/reorder',
  [body('slideIds').isArray().withMessage('slideIds array is required')],
  validateRequest,
  reorderHeroSlides
);
router.put(
  '/hero-slides/:slideId',
  [
    param('slideId').isMongoId().withMessage('Invalid slide ID'),
    body('image').optional().trim().notEmpty().withMessage('Slide image cannot be empty'),
    body('publicId').optional().isString(),
    body('title').optional().isString(),
    body('subtitle').optional().isString(),
    body('buttonText').optional().isString(),
    body('buttonLink').optional().isString(),
    body('order').optional().isNumeric(),
    body('isActive').optional().isBoolean(),
  ],
  validateRequest,
  updateHeroSlide
);
router.delete(
  '/hero-slides/:slideId',
  [param('slideId').isMongoId().withMessage('Invalid slide ID')],
  validateRequest,
  deleteHeroSlide
);

// --- Orders ---
router.get('/orders', getAllOrders);
router.patch(
  '/orders/:id',
  [
    param('id').isMongoId().withMessage('Invalid order ID'),
    body('orderStatus')
      .optional()
      .isIn(['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Returned'])
      .withMessage('Invalid order status'),
    body('paymentStatus')
      .optional()
      .isIn(['Pending', 'Paid'])
      .withMessage('Invalid payment status'),
  ],
  validateRequest,
  updateOrderStatus
);

// --- Blacklist ---
router.get('/blacklist', getBlacklist);
router.post(
  '/blacklist',
  [
    body('phone')
      .matches(/^\d{11}$/)
      .withMessage('Phone number must be 11 digits'),
    body('reason').optional().isString(),
  ],
  validateRequest,
  addToBlacklist
);
router.delete(
  '/blacklist/:id',
  [param('id').isMongoId().withMessage('Invalid blacklist entry ID')],
  validateRequest,
  removeFromBlacklist
);

module.exports = router;
